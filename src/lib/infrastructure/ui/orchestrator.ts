import type { EpubStructure, ConversionOptions } from '../../domain/epub/models';
import { EpubParser } from '../../domain/epub/parser';
import JSZip from 'jszip';

export type UploaderMode = 'markdown' | 'docx' | 'pdf' | 'gallery';

export interface FileItem {
    id: string;
    file: File;
    status: "idle" | "parsing" | "converting" | "complete" | "error";
    progress: number;
    progressText: string;
    result?: any;
    tokenCount?: number;
    error?: string;
    cover?: string;
    extension?: string;
    mode: UploaderMode;
}

export function setupGenericUploader(
    container: HTMLElement,
    mode: UploaderMode,
    processFn: (
        parser: EpubParser,
        structure: EpubStructure,
        options: ConversionOptions,
        updateProgress: (val: number, text: string) => void
    ) => Promise<{ data: any, tokens: number, extension: string }>
) {
    let files: FileItem[] = [];
    let isProcessing = false;

    // Elements
    const dropZone = container.querySelector('#drop-zone') as HTMLElement;
    const fileInput = container.querySelector('#file-input') as HTMLInputElement;
    const fileListContainer = container.querySelector('#file-list-container') as HTMLElement;
    const fileListEl = container.querySelector('#file-list') as HTMLElement;
    const fileCountEl = container.querySelector('#file-count') as HTMLElement;
    const btnClearAll = container.querySelector('#btn-clear-all') as HTMLButtonElement;
    const btnProcessAll = container.querySelector('#btn-process-all') as HTMLButtonElement;

    // Options (Extract values from UI)
    const getOptions = (): ConversionOptions => {
        const removeImages = container.querySelector('#opt-remove-images') as HTMLInputElement;
        const skipLinks = container.querySelector('#opt-skip-links') as HTMLInputElement;
        const extractImages = container.querySelector('#opt-image-mode') as HTMLInputElement;

        return {
            removeImages: removeImages?.checked ?? false,
            skipLinks: skipLinks?.checked ?? true,
            extractImages: extractImages?.checked ?? false
        };
    };

    const render = () => {
        if (files.length === 0) {
            fileListContainer.classList.add('hidden');
            return;
        }
        fileListContainer.classList.remove('hidden');
        fileCountEl.textContent = files.length.toString();

        fileListEl.innerHTML = '';
        files.forEach(item => {
            const div = document.createElement('div');
            div.className = "p-4 flex flex-col gap-4 transition-all hover:bg-zinc-50/50";

            const isComplete = item.status === 'complete';
            const isError = item.status === 'error';
            const isProcessingItem = item.status === 'converting' || item.status === 'parsing';

            // Cover / Icon
            let iconHtml = '';
            if (item.cover) {
                iconHtml = `<img src="${item.cover}" class="w-10 h-14 object-cover rounded shadow-sm" />`;
            } else {
                const iconColor = isComplete ? 'bg-emerald-50 text-emerald-600' : 'bg-zinc-100 text-zinc-400';
                iconHtml = `<div class="w-10 h-10 rounded-lg ${iconColor} flex items-center justify-center">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                </div>`;
            }

            // Action Button
            let actionBtn = '';
            if (isComplete) {
                if (item.mode === 'pdf') {
                    actionBtn = `<button class="btn-action p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all" data-id="${item.id}" title="Print PDF"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg></button>`;
                } else if (item.mode === 'gallery') {
                    actionBtn = `<button class="btn-action p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-all" data-id="${item.id}" title="Download All as ZIP"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg></button>`;
                } else {
                    actionBtn = `<button class="btn-action p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all" data-id="${item.id}" title="Download"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg></button>`;
                }
            }

            // Gallery Preview Grid
            let galleryHtml = '';
            if (isComplete && item.mode === 'gallery' && Array.isArray(item.result)) {
                galleryHtml = `
                    <div class="mt-4 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                        ${item.result.map((img: any, idx: number) => `
                            <div class="group relative aspect-square rounded-lg bg-zinc-100 overflow-hidden border border-zinc-200">
                                <img src="${img.data}" class="w-full h-full object-cover" />
                                <button class="btn-download-img absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity" data-id="${item.id}" data-idx="${idx}">
                                    <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                `;
            }

            div.innerHTML = `
                <div class="flex items-center gap-4">
                    ${iconHtml}
                    <div class="flex-1 min-w-0">
                        <div class="flex justify-between mb-1">
                            <span class="text-sm font-semibold text-zinc-900 truncate pr-2">${item.file.name}</span>
                            ${item.tokenCount ? `<span class="text-[10px] font-mono text-zinc-400">~${Math.ceil(item.tokenCount / 1000)}k tokens</span>` : ''}
                        </div>
                        <div class="flex flex-col gap-1">
                            ${isProcessingItem ? `<div class="w-full h-1 bg-zinc-100 rounded-full overflow-hidden"><div class="h-full bg-indigo-500 transition-all duration-300" style="width: ${item.progress}%"></div></div>` : ''}
                            <span class="text-[10px] uppercase font-bold tracking-tight ${isError ? 'text-rose-500' : isComplete ? 'text-emerald-500' : 'text-zinc-400'}">${item.progressText}</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-2">
                        ${actionBtn}
                        <button class="btn-remove p-2 text-zinc-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all" data-id="${item.id}" ${isProcessing ? 'disabled' : ''}><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg></button>
                    </div>
                </div>
                ${galleryHtml}
            `;

            fileListEl.appendChild(div);
        });

        // Event Listeners for buttons
        fileListEl.querySelectorAll('.btn-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = (e.currentTarget as HTMLElement).dataset.id;
                files = files.filter(f => f.id !== id);
                render();
            });
        });

        fileListEl.querySelectorAll('.btn-action').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = (e.currentTarget as HTMLElement).dataset.id;
                const file = files.find(f => f.id === id);
                if (file) handleAction(file);
            });
        });

        fileListEl.querySelectorAll('.btn-download-img').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = (e.currentTarget as HTMLElement).dataset.id;
                const idx = parseInt((e.currentTarget as HTMLElement).dataset.idx || '0');
                const file = files.find(f => f.id === id);
                if (file && Array.isArray(file.result)) {
                    handleDownloadIndividual(file.result[idx]);
                }
            });
        });

        btnProcessAll.disabled = isProcessing || files.length === 0 || files.every(f => f.status === 'complete');
        btnProcessAll.textContent = isProcessing ? 'Processing...' : `Process ${files.length} Files`;
    };

    const handleDownloadIndividual = (img: { name: string, data: string }) => {
        const a = document.createElement('a');
        a.href = img.data;
        a.download = img.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const handleAction = async (item: FileItem) => {
        if (!item.result) return;

        if (item.mode === 'pdf') {
            const printWindow = window.open('', '_blank');
            if (printWindow) {
                printWindow.document.write(item.result as string);
                printWindow.document.close();
                printWindow.onload = () => {
                    printWindow.print();
                };
            }
            return;
        }

        if (item.mode === 'gallery' && Array.isArray(item.result)) {
            const zip = new JSZip();
            item.result.forEach(img => {
                const base64Data = img.data.split(',')[1];
                zip.file(img.name, base64Data, { base64: true });
            });
            const blob = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${item.file.name.replace(/\.epub$/i, '')}_gallery.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            return;
        }

        const blob = item.result instanceof Blob ? item.result : new Blob([item.result], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${item.file.name.replace(/\.epub$/i, '')}.${item.extension || 'md'}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const addFiles = (newFiles: File[]) => {
        const items: FileItem[] = newFiles.map(f => ({
            id: Math.random().toString(36).substr(2, 9),
            file: f,
            status: "idle",
            progress: 0,
            progressText: "Waiting...",
            mode: mode
        }));
        files = [...files, ...items];
        render();
    };

    const runConversion = async () => {
        if (isProcessing) return;
        isProcessing = true;
        render();

        const options = getOptions();

        for (let item of files) {
            if (item.status === 'complete') continue;

            const updateItem = (updates: Partial<FileItem>) => {
                Object.assign(item, updates);
                render();
            };

            try {
                updateItem({ status: 'parsing', progress: 5, progressText: 'Analyzing EPUB...' });
                const parser = new EpubParser();
                await parser.load(item.file);
                const structure = parser.getStructure();
                const cover = await parser.getCoverImage();
                updateItem({ cover: cover || undefined, status: 'converting', progress: 15 });

                const result = await processFn(parser, structure, options, (val, text) => {
                    updateItem({ progress: val, progressText: text });
                });

                updateItem({
                    status: 'complete',
                    progress: 100,
                    progressText: 'Done',
                    result: result.data,
                    tokenCount: result.tokens,
                    extension: result.extension
                });
            } catch (e: any) {
                updateItem({ status: 'error', progressText: 'Failed', error: e.message });
            }
        }

        isProcessing = false;
        render();
    };

    // Listeners
    dropZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
        if (fileInput.files) addFiles(Array.from(fileInput.files));
        fileInput.value = '';
    });

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('border-indigo-400', 'bg-indigo-50/50');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('border-indigo-400', 'bg-indigo-50/50');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('border-indigo-400', 'bg-indigo-50/50');
        if (e.dataTransfer?.files) addFiles(Array.from(e.dataTransfer.files));
    });

    btnClearAll.addEventListener('click', () => {
        files = [];
        render();
    });

    btnProcessAll.addEventListener('click', runConversion);

    // Global Drop Support
    window.addEventListener('epub2everything:files-dropped', (e: any) => {
        // Only process if the container is currently visible
        const isHidden = container.closest('.hidden');
        if (!isHidden && e.detail && e.detail.files) {
            addFiles(e.detail.files);
        }
    });
}

export function initTabs() {
    const btns = document.querySelectorAll(".tab-btn");
    const panels = document.querySelectorAll(".tab-panel");

    btns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const btnElem = btn as HTMLElement;
            const target = btnElem.dataset.tab!;
            const color = btnElem.dataset.color!;

            // Reset all buttons
            btns.forEach((b) => {
                const bElem = b as HTMLElement;
                const bColor = bElem.dataset.color!;

                bElem.classList.remove(
                    `border-${bColor}-600`,
                    `shadow-xl`,
                    `shadow-${bColor}-100`,
                    `-translate-y-0.5`,
                );
                bElem.classList.add(
                    "border-zinc-100",
                    "opacity-80",
                    "grayscale-[0.5]",
                );

                const dot = bElem.querySelector(".active-dot");
                if (dot) dot.classList.replace("opacity-100", "opacity-0");
            });

            // Activate clicked button
            btnElem.classList.add(
                `border-${color}-600`,
                "shadow-xl",
                `shadow-${color}-100`,
                "-translate-y-0.5",
            );
            btnElem.classList.remove(
                "border-zinc-100",
                "opacity-80",
                "grayscale-[0.5]",
            );

            const dot = btnElem.querySelector(".active-dot");
            if (dot) dot.classList.replace("opacity-0", "opacity-100");

            // Update panels
            panels.forEach((p) => {
                p.classList.add("hidden");
                const box = p.querySelector('.converter-box');
                if (box) box.classList.remove('reveal');
            });

            const activePanel = document.querySelector(
                `[data-panel="${target}"]`,
            ) as HTMLElement;

            if (activePanel) {
                activePanel.classList.remove("hidden");
                const box = activePanel.querySelector('.converter-box');
                if (box) {
                    // Force reflow to re-trigger animation
                    void (box as HTMLElement).offsetWidth;
                    box.classList.add('reveal');
                }
            }
        });
    });
}

export function initGlobalDragDrop() {
    const overlay = document.getElementById("global-drop-overlay");
    let dragCounter = 0;

    window.addEventListener("dragenter", (e) => {
        e.preventDefault();
        dragCounter++;
        if (dragCounter === 1) {
            overlay?.classList.add("dragging");
        }
    });

    window.addEventListener("dragover", (e) => {
        e.preventDefault();
    });

    window.addEventListener("dragleave", (e) => {
        e.preventDefault();
        dragCounter--;
        if (dragCounter === 0) {
            overlay?.classList.remove("dragging");
        }
    });

    window.addEventListener("drop", (e) => {
        e.preventDefault();
        dragCounter = 0;
        overlay?.classList.remove("dragging");

        if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
            const files = Array.from(e.dataTransfer.files);
            window.dispatchEvent(
                new CustomEvent("epub2everything:files-dropped", {
                    detail: { files },
                }),
            );
        }
    });
}

