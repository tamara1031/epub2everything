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
export const filesStore = atom<FileItem[]>([]);
export const isProcessing = atom(false);

// Context API - Pure State Management
export const ConversionContext = {
    // Subscriptions (for UI re-renders)
    subscribe: (callback: (files: readonly FileItem[], processing: boolean) => void) => {
        const unsubs = [
            filesStore.subscribe((files) => callback(files, isProcessing.get())),
            isProcessing.subscribe((processing) => callback(filesStore.get(), processing))
        ];
        return () => unsubs.forEach(u => u());
    },

    // Actions
    setActiveTab: (mode: UploaderMode) => {
        if (activeTab.get() !== mode) {
            activeTab.set(mode);
            filesStore.set([]);
            isProcessing.set(false);
        }
    },

    addFiles: (newFiles: File[]) => {
        const currentFiles = filesStore.get();
        const newItems: FileItem[] = newFiles.map(f => ({
            id: Math.random().toString(36).substr(2, 9),
            file: f,
            status: "idle",
            progress: 0,
            progressText: "Waiting..."
        }));
        filesStore.set([...currentFiles, ...newItems]);
    },

    removeFile: (id: string) => {
        const currentFiles = filesStore.get();
        filesStore.set(currentFiles.filter(f => f.id !== id));
    },

    clearFiles: () => filesStore.set([])
};
