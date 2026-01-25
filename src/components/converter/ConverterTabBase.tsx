import { type FunctionalComponent, type ComponentChildren } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { ConversionContext, filesStore, isProcessing, activeTab, type UploaderMode, type FileItem } from '../../lib/stores/store';
import { DropZone } from './DropZone';
import { OptionCard } from './OptionCard';
import { FileList } from './FileList';
import type { ConversionOptions, EpubStructure, ConversionResult } from '../../lib/epub/models';
import { EpubParser } from '../../lib/epub/parser';
import { useStore } from '../../lib/stores/useStore';

export interface OptionConfig {
    id: string;
    label: string;
    description: string;
    defaultValue?: boolean;
}

export interface StandardConverter {
    convert: (parser: EpubParser, structure: EpubStructure, options: ConversionOptions, updateProgress: (val: number, text: string) => void) => Promise<ConversionResult>;
}

export interface GalleryConverter {
    extract: (parser: EpubParser, structure: EpubStructure, updateProgress: (val: number, text: string) => void) => Promise<{ data: { name: string; data: string }[]; tokens: number }>;
}

interface Props {
    mode: UploaderMode;
    color: string;
    title: string;
    subtitle: string;
    options?: OptionConfig[];
    children?: ComponentChildren;
    converter: StandardConverter | GalleryConverter;
    isGalleryMode?: boolean;
}

export const ConverterTabBase: FunctionalComponent<Props> = ({
    mode,
    color,
    title,
    subtitle,
    options = [],
    children,
    converter,
    isGalleryMode = false
}) => {
    const processing = useStore(isProcessing);
    const filesMap = useStore(filesStore);
    const files = filesMap[mode] || [];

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

                let result: ConversionResult;
                if (isGalleryMode) {
                    const galleryConverter = converter as GalleryConverter;
                    const res = await galleryConverter.extract(parser, structure, (val: number, text: string) => {
                        update({ progress: val, progressText: text });
                    });
                    result = { ...res, extension: 'zip' };
                } else {
                    const standardConverter = converter as StandardConverter;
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
        <div className="block space-y-4 sm:space-y-6 converter-box">
            <DropZone
                title={title}
                subtitle={subtitle}
                color={color}
                onFilesDropped={handleFilesDropped}
            >
                {children}
            </DropZone>

            {options.length > 0 && (
                <div className="bg-white border border-zinc-100 rounded-2xl p-5">
                    <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-4">
                        Settings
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
                <div className="bg-white border border-zinc-100 rounded-2xl overflow-hidden shadow-sm">
                    <div className="px-5 py-4 border-b border-zinc-50 flex justify-between items-center bg-zinc-50/10">
                        <div className="flex items-center gap-3">
                            <span className="bg-zinc-900 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                {files.length}
                            </span>
                            <h2 className="text-sm font-semibold text-zinc-800">
                                Files
                            </h2>
                        </div>
                        <button
                            onClick={handleClear}
                            className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 hover:text-zinc-900 transition-colors"
                        >
                            Clear
                        </button>
                    </div>

                    <FileList mode={mode} color={color} />

                    <div className="p-4 bg-zinc-50/20 border-t border-zinc-50">
                        <button
                            onClick={handleProcess}
                            disabled={processing || isComplete}
                            className="w-full bg-zinc-900 hover:bg-zinc-800 text-white py-4 rounded-xl font-bold text-sm transition-all active:scale-[0.99] flex justify-center items-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                            {processing
                                ? "Processing..."
                                : isComplete
                                    ? "Completed"
                                    : `Process ${files.length} ${files.length === 1 ? 'File' : 'Files'}`}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
