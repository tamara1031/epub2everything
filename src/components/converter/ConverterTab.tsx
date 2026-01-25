import { type FunctionalComponent, type ComponentChildren } from 'preact';
import { useState, useEffect, useMemo } from 'preact/hooks';
import { ConversionContext, filesStore, isProcessing, activeTab, type UploaderMode, type FileItem } from '../../lib/stores/store';
import { DropZone } from './DropZone';
import { OptionCard } from './OptionCard';
import { FileList } from './FileList';
import type { ConversionOptions, EpubStructure, ConversionResult } from '../../lib/epub/models';
import { EpubParser } from '../../lib/epub/parser';
import { useStore } from '../../lib/stores/useStore';

// Import strategies directly - they will be bundled client-side
import { MarkdownConverter } from '../../lib/strategies/markdown';
import { DocxConverter } from '../../lib/strategies/docx';
import { PdfConverter } from '../../lib/strategies/pdf';
import { GalleryExtractorService } from '../../lib/strategies/gallery';

export interface OptionConfig {
    id: string;
    label: string;
    description: string;
    defaultValue?: boolean;
}

interface Props {
    mode: UploaderMode;
    color: string;
    title: string;
    subtitle: string;
    options?: OptionConfig[];
    children?: ComponentChildren;
}

// Get the appropriate converter based on mode
function getConverter(mode: UploaderMode) {
    switch (mode) {
        case 'md':
            return new MarkdownConverter();
        case 'docx':
            return new DocxConverter();
        case 'pdf':
            return new PdfConverter();
        case 'gallery':
            return new GalleryExtractorService();
        default:
            throw new Error(`Unknown mode: ${mode}`);
    }
}

export const ConverterTab: FunctionalComponent<Props> = ({
    mode,
    color,
    title,
    subtitle,
    options = [],
    children
}) => {
    const processing = useStore(isProcessing);
    const filesMap = useStore(filesStore);
    const files = filesMap[mode] || [];

    // Memoize converter instance
    const converter = useMemo(() => getConverter(mode), [mode]);

    // Initialize options state
    const [optionValues, setOptionValues] = useState<Record<string, boolean>>(() => {
        const initial: Record<string, boolean> = {};
        options.forEach(opt => {
            initial[opt.id] = opt.defaultValue ?? false;
        });
        return initial;
    });

    useEffect(() => {
        const handleGlobalDrop = (e: any) => {
            const currentActive = activeTab.get();
            if (currentActive === mode && e.detail && e.detail.files) {
                ConversionContext.addFiles(mode, e.detail.files);
            }
        };

        window.addEventListener('epub2everything:files-dropped', handleGlobalDrop);
        return () => window.removeEventListener('epub2everything:files-dropped', handleGlobalDrop);
    }, [mode]);

    const handleFilesDropped = (newFiles: File[]) => {
        ConversionContext.addFiles(mode, newFiles);
    };

    const handleClear = () => {
        ConversionContext.clearFiles(mode);
    };

    const handleProcess = async () => {
        if (processing) return;
        isProcessing.set(true);

        const conversionOptions: ConversionOptions = {
            removeImages: optionValues['removeImages'],
            skipLinks: optionValues['skipLinks'],
            extractImages: optionValues['extractImages'],
            ...optionValues
        };

        const currentFiles = filesStore.get()[mode];

        for (const item of currentFiles) {
            if (item.status === 'complete') continue;

            const update = (updates: Partial<FileItem>) => {
                const current = filesStore.get()[mode];
                filesStore.setKey(mode, current.map(f => f.id === item.id ? { ...f, ...updates } : f));
            };

            try {
                update({ status: 'parsing', progress: 5, progressText: 'Analyzing EPUB...' });

                const parser = new EpubParser();
                await parser.load(item.file);
                const structure = parser.getStructure();
                const cover = await parser.getCoverImage();

                update({ cover: cover || undefined, status: 'converting', progress: 15 });

                // Use the converter based on mode
                let result: ConversionResult;
                if (mode === 'gallery') {
                    const galleryConverter = converter as GalleryExtractorService;
                    const res = await galleryConverter.extract(parser, structure, (val: number, text: string) => {
                        update({ progress: val, progressText: text });
                    });
                    result = { ...res, extension: 'zip' };
                } else {
                    const standardConverter = converter as { convert: (p: EpubParser, s: EpubStructure, o: ConversionOptions, u: (v: number, t: string) => void) => Promise<ConversionResult> };
                    result = await standardConverter.convert(parser, structure, conversionOptions, (val: number, text: string) => {
                        update({ progress: val, progressText: text });
                    });
                }

                update({
                    status: 'complete',
                    progress: 100,
                    progressText: 'Done',
                    result: result.data,
                    tokenCount: result.tokens,
                    extension: result.extension
                });

            } catch (e: any) {
                console.error("Conversion failed", e);
                update({
                    status: 'error',
                    progressText: 'Failed',
                    error: e.message || 'Unknown error'
                });
            }
        }

        isProcessing.set(false);
    };

    const isComplete = files.length > 0 && files.every(f => f.status === 'complete');

    return (
        <div className="block space-y-6 converter-box">
            <DropZone
                title={title}
                subtitle={subtitle}
                color={color}
                onFilesDropped={handleFilesDropped}
            >
                {children}
            </DropZone>

            {options.length > 0 && (
                <div className="glass rounded-3xl p-6 border border-zinc-200/50">
                    <h3 className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-4 px-1">
                        Options
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {options.map(opt => (
                            <OptionCard
                                key={opt.id}
                                id={opt.id}
                                label={opt.label}
                                description={opt.description}
                                color={color}
                                checked={optionValues[opt.id]}
                                onChange={(checked) => setOptionValues(prev => ({ ...prev, [opt.id]: checked }))}
                            />
                        ))}
                    </div>
                </div>
            )}

            {files.length > 0 && (
                <div className="glass rounded-3xl border border-zinc-200/50 overflow-hidden">
                    <div className="px-6 py-4 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/20">
                        <div className="flex items-center gap-3">
                            <span className="bg-zinc-900 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-sm">
                                {files.length}
                            </span>
                            <h2 className="text-sm font-black text-zinc-800 tracking-tight">
                                Files to Process
                            </h2>
                        </div>
                        <button
                            onClick={handleClear}
                            className="text-[10px] font-black uppercase tracking-wider text-zinc-400 hover:text-rose-500 transition-colors"
                        >
                            Clear All
                        </button>
                    </div>

                    <FileList mode={mode} color={color} />

                    <div className="p-4 bg-zinc-50/30 border-t border-zinc-100/50">
                        <button
                            onClick={handleProcess}
                            disabled={processing || isComplete}
                            className={`w-full bg-${color}-600 hover:bg-${color}-700 text-white py-4 rounded-2xl font-black text-sm shadow-${color}-200 shadow-xl transition-all active:scale-[0.98] flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                            {processing
                                ? "Processing..."
                                : `Process ${files.length} Files`}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
