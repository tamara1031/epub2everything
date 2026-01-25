import { type FunctionalComponent, type ComponentChildren } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import type { ReadableAtom, MapStore } from 'nanostores';
import { ConversionContext, filesStore, isProcessing, activeTab, type UploaderMode, type FileItem } from '../../lib/application/ConversionContext';
import { ConversionService } from '../../lib/application/ConversionService';
import { DropZone } from './DropZone';
import { OptionCard } from './OptionCard';
import { FileList } from './FileList';
import type { ConversionOptions } from '../../lib/domain/epub/models';
import { useStore } from '../../lib/hooks/useStore';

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

    const handleProcess = () => {
        const conversionOptions: ConversionOptions = {
            removeImages: optionValues['removeImages'],
            skipLinks: optionValues['skipLinks'],
            extractImages: optionValues['extractImages'],
        };

        ConversionService.runConversion(mode, conversionOptions);
    };

    const isComplete = files.length > 0 && files.every(f => f.status === 'complete');

    return (
        <div className="block space-y-6 reveal converter-box">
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
