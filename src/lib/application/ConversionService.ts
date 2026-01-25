import { EpubParser } from '../domain/epub/parser';
import { ConverterFactory } from './ConverterFactory';
import { filesStore, isProcessing } from './ConversionContext';
import type { UploaderMode, FileItem } from './ConversionContext';
import type { ConversionOptions } from '../domain/epub/models';

export const ConversionService = {
    runConversion: async (mode: UploaderMode, options: ConversionOptions) => {
        if (isProcessing.get()) return;
        isProcessing.set(true);

        const files = filesStore.get()[mode];
        const converter = ConverterFactory.getConverter(mode);

        for (let item of files) {
            if (item.status === 'complete') continue;

            // Helper to update state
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
                console.error("Conversion failed for file", item.file.name, e);
                update({
                    status: 'error',
                    progressText: 'Failed',
                    error: e.message || 'Unknown error occurred'
                });
            }
        }

        isProcessing.set(false);
    }
};
