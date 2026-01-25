import { atom, map } from 'nanostores';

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

export interface Context {
    activeTab: typeof activeTab;
    files: typeof filesStore;
    isProcessing: typeof isProcessing;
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

// Context API - Pure State Management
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

    clearFiles: (mode: UploaderMode) => filesStore.setKey(mode, [])
};
