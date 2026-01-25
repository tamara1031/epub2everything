import { atom, map } from 'nanostores';
import { EpubParser } from '../domain/epub/parser';
import { ConverterFactory } from './ConverterFactory';
import type { ConversionOptions } from '../domain/epub/models';

export type UploaderMode = 'md' | 'docx' | 'pdf' | 'gallery';
export type ConverterStatus = 'idle' | 'parsing' | 'converting' | 'complete' | 'error';

export interface FileItem {
    id: string;
    file: File;
    status: ConverterStatus;
    progress: number;
    progressText: string;
    result?: any;
    tokenCount?: number;
    error?: string;
    cover?: string;
    extension?: string;
}

// Global Reactive State
export const activeTab = atom<UploaderMode>('md');
export const filesStore = map<Record<UploaderMode, FileItem[]>>({
    md: [],
    docx: [],
    pdf: [],
    gallery: []
});
export const isProcessing = atom(false);

// Context API
export const ConversionContext = {
    // Subscriptions (for UI re-renders)
    subscribe: (mode: UploaderMode, callback: (files: FileItem[], processing: boolean) => void) => {
        const unsubs = [
            filesStore.subscribe((filesMap) => callback(filesMap[mode], isProcessing.get())),
            isProcessing.subscribe((processing) => callback(filesStore.get()[mode], processing))
        ];
        return () => unsubs.forEach(u => u());
    },

    // Actions
    setActiveTab: (mode: UploaderMode) => activeTab.set(mode),

    addFiles: (mode: UploaderMode, newFiles: File[]) => {
        const currentFiles = filesStore.get()[mode];
        const newItems: FileItem[] = newFiles.map(f => ({
            id: Math.random().toString(36).substr(2, 9),
            file: f,
            status: "idle",
            progress: 0,
            progressText: "Waiting..."
        }));
        filesStore.setKey(mode, [...currentFiles, ...newItems]);
    },

    removeFile: (mode: UploaderMode, id: string) => {
        const currentFiles = filesStore.get()[mode];
        filesStore.setKey(mode, currentFiles.filter(f => f.id !== id));
    },

    clearFiles: (mode: UploaderMode) => filesStore.setKey(mode, []),

    // Core Business Logic
    runConversion: async (mode: UploaderMode, options: ConversionOptions) => {
        if (isProcessing.get()) return;
        isProcessing.set(true);

        const files = filesStore.get()[mode];
        const converter = ConverterFactory.getConverter(mode);

        for (let item of files) {
            if (item.status === 'complete') continue;

            try {
                // Update Local Progress Helper
                const update = (updates: Partial<FileItem>) => {
                    const current = filesStore.get()[mode];
                    filesStore.setKey(mode, current.map(f => f.id === item.id ? { ...f, ...updates } : f));
                };

                update({ status: 'parsing', progress: 5, progressText: 'Analyzing EPUB...' });

                const parser = new EpubParser();
                await parser.load(item.file);
                const structure = parser.getStructure();
                const cover = await parser.getCoverImage();

                update({ cover: cover || undefined, status: 'converting', progress: 15 });

                const result = await converter.convert(parser, structure, options, (val: number, text: string) => {
                    update({ progress: val, progressText: text });
                });

                update({
                    status: 'complete',
                    progress: 100,
                    progressText: 'Done',
                    result: result.data,
                    tokenCount: result.tokens,
                    extension: result.extension
                });
            } catch (e: any) {
                const current = filesStore.get()[mode];
                filesStore.setKey(mode, current.map(f => f.id === item.id ? {
                    ...f,
                    status: 'error',
                    progressText: 'Failed',
                    error: e.message
                } : f));
            }
        }

        isProcessing.set(false);
    }
};
