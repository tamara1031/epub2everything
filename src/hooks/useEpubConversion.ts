import { useState, useCallback, useEffect } from 'react';
import { EpubParser } from '../lib/epub-parser';
import { MarkdownConverter } from '../lib/markdown-converter';
import { DocxConverter } from '../lib/docx-converter';
import { type EpubStructure } from '../lib/epub-types';

export type ConversionStatus = 'idle' | 'pending' | 'parsing' | 'converting' | 'complete' | 'error';
export type OutputFormat = 'markdown' | 'docx';

export interface ConversionOptions {
    removeImages: boolean;
    skipLinks: boolean;
}

export interface FileItem {
    id: string;
    file: File;
    status: ConversionStatus;
    progress: number; // 0-100
    progressText: string;
    result?: string | Blob;
    resultFormat?: OutputFormat;
    tokenCount?: number;
    error?: string;
}

const STORAGE_KEY = 'epub2everything_options';

// Helper to estimate tokens
const estimateTokens = (text: string): number => {
    return Math.ceil(text.length / 4);
};

export function useEpubConversion() {
    const [files, setFiles] = useState<FileItem[]>([]);
    const [options, setOptions] = useState<ConversionOptions>({ removeImages: false, skipLinks: true });
    const [outputFormat, setOutputFormat] = useState<OutputFormat>('markdown');
    const [globalStatus, setGlobalStatus] = useState<'idle' | 'processing' | 'complete'>('idle');

    // Persist options
    useEffect(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try { setOptions(JSON.parse(saved)); } catch (e) { console.error(e); }
        }
    }, []);

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
    }, [options]);

    const addFiles = useCallback((newFiles: File[]) => {
        const items: FileItem[] = newFiles.map(f => ({
            id: Math.random().toString(36).substr(2, 9),
            file: f,
            status: 'idle',
            progress: 0,
            progressText: 'Waiting...'
        }));
        setFiles(prev => [...prev, ...items]);
    }, []);

    const removeFile = useCallback((id: string) => {
        setFiles(prev => prev.filter(f => f.id !== id));
    }, []);

    const clearAll = useCallback(() => {
        setFiles([]);
        setGlobalStatus('idle');
    }, []);

    // --- Processing Logic ---

    const processMarkdown = async (
        parser: EpubParser,
        structure: EpubStructure,
        options: ConversionOptions,
        updateProgress: (val: number, text: string) => void
    ): Promise<{ data: string; tokens: number }> => {
        const converter = new MarkdownConverter();
        const chunks: string[] = [];
        const totalChapters = structure.spine.length;

        let metaStr = '# Metadata\n\n';
        if (structure.metadata.title) metaStr += `- **Title**: ${structure.metadata.title}\n`;
        if (structure.metadata.creator) metaStr += `- **Author**: ${structure.metadata.creator}\n`;
        if (structure.metadata.language) metaStr += `- **Language**: ${structure.metadata.language}\n`;
        chunks.push(metaStr);

        for (let i = 0; i < totalChapters; i++) {
            const progressVal = 10 + Math.floor((i / totalChapters) * 80);
            updateProgress(progressVal, `Converting chapter ${i + 1}/${totalChapters}`);

            try {
                const html = await parser.getChapterContent(structure.spine[i].idref);
                const markdown = converter.convert(html, options);
                if (markdown.trim()) {
                    chunks.push(`\n\n---\n\n${markdown}`);
                }
            } catch (err) {
                console.warn(`Failed chapter ${i}`, err);
            }
            await new Promise(r => setTimeout(r, 0));
        }

        const fullText = chunks.join('\n');
        return { data: fullText, tokens: estimateTokens(fullText) };
    };

    const processDocx = async (
        parser: EpubParser,
        structure: EpubStructure,
        options: ConversionOptions,
        updateProgress: (val: number, text: string) => void
    ): Promise<{ data: Blob; tokens: number }> => {
        const converter = new DocxConverter();
        const totalChapters = structure.spine.length;
        let fullHtml = '';

        fullHtml += `<h1>${structure.metadata.title || 'Untitled'}</h1>`;
        if (structure.metadata.creator) fullHtml += `<p><strong>Author:</strong> ${structure.metadata.creator}</p>`;
        fullHtml += '<hr/>';

        for (let i = 0; i < totalChapters; i++) {
            const progressVal = 10 + Math.floor((i / totalChapters) * 80);
            updateProgress(progressVal, `Processing chapter ${i + 1}/${totalChapters}`);

            const itemRef = structure.spine[i];
            try {
                let html = await parser.getChapterContent(itemRef.idref);

                if (!options.removeImages) {
                    const doc = new DOMParser().parseFromString(html, 'text/html');
                    const images = doc.querySelectorAll('img');
                    const manifestItem = structure.manifest[itemRef.idref];

                    if (manifestItem) {
                        for (const img of images) {
                            const src = img.getAttribute('src');
                            if (src && !src.startsWith('http') && !src.startsWith('data:')) {
                                try {
                                    const fullPath = parser.resolveChapterResourcePath(manifestItem.href, src);
                                    const base64 = await parser.getResource(fullPath);
                                    if (base64) img.setAttribute('src', base64);
                                } catch (e) { }
                            }
                        }
                        html = doc.body.innerHTML;
                    }
                }
                fullHtml += html;
                fullHtml += '<br style="page-break-after: always;" />';
            } catch (err) { }
            await new Promise(r => setTimeout(r, 0));
        }

        updateProgress(95, 'Generating DOCX...');
        await new Promise(r => setTimeout(r, 50));

        const blob = await converter.convert(fullHtml, options);
        // Estimate tokens from text content of HTML
        const textContent = fullHtml.replace(/<[^>]*>/g, ' ');
        return { data: blob, tokens: estimateTokens(textContent) };
    };

    const processFile = async (item: FileItem, currentOptions: ConversionOptions, format: OutputFormat) => {
        const updateItem = (updates: Partial<FileItem>) => {
            setFiles(prev => prev.map(f => f.id === item.id ? { ...f, ...updates } : f));
        };

        try {
            updateItem({ status: 'parsing', progress: 5, progressText: 'Parsing EPUB...' });

            const parser = new EpubParser();
            await parser.load(item.file);
            const structure = parser.getStructure();

            updateItem({ status: 'converting', progress: 10, progressText: 'Converting content...' });

            let resultData: string | Blob;
            let tokenCount = 0;

            const updateProgress = (val: number, text: string) => updateItem({ progress: val, progressText: text });

            if (format === 'markdown') {
                const res = await processMarkdown(parser, structure, currentOptions, updateProgress);
                resultData = res.data;
                tokenCount = res.tokens;
            } else {
                const res = await processDocx(parser, structure, currentOptions, updateProgress);
                resultData = res.data;
                tokenCount = res.tokens;
            }

            updateItem({
                status: 'complete',
                progress: 100,
                progressText: 'Done',
                result: resultData,
                resultFormat: format,
                tokenCount
            });

        } catch (e: any) {
            console.error(e);
            updateItem({ status: 'error', progress: 0, progressText: 'Error', error: e.message });
        }
    };

    const startConversion = async () => {
        setGlobalStatus('processing');
        for (const item of files) {
            if (item.status === 'complete') continue;
            await processFile(item, options, outputFormat);
        }
        setGlobalStatus('complete');
    };

    return {
        files,
        addFiles,
        removeFile,
        clearAll,
        options,
        setOptions,
        outputFormat,
        setOutputFormat,
        startConversion,
        globalStatus
    };
}
