import { h } from 'preact';
import { render } from 'preact-render-to-string';
import type { EpubStructure, ConversionOptions } from '../epub/models';
import type { EpubParser } from '../epub/parser';
import { estimateTokens } from '../epub/utils';
import { PdfDocument, type PdfChapter } from '../../../components/templates/PdfDocument';
import type { EpubConverter, ConversionResult } from '../../application/ConverterFactory';
import { inlineImages, sanitizeHtml } from './utils';

export class PdfConverter implements EpubConverter {
    async convert(
        parser: EpubParser,
        structure: EpubStructure,
        options: ConversionOptions,
        updateProgress: (val: number, text: string) => void
    ): Promise<ConversionResult> {
        const chapters: PdfChapter[] = [];
        const totalChapters = structure.spine.length;

        for (let i = 0; i < totalChapters; i++) {
            const progressVal = 10 + Math.floor((i / totalChapters) * 80);
            updateProgress(progressVal, `Preparing chapter ${i + 1}/${totalChapters}`);

            const itemRef = structure.spine[i];
            try {
                const rawHtml = await parser.getChapterContent(itemRef.idref);
                const cleanHtml = sanitizeHtml(rawHtml);

                // Parse for image processing
                const doc = new DOMParser().parseFromString(cleanHtml, 'text/html');

                if (!options.removeImages) {
                    await inlineImages(doc, parser, structure, itemRef.idref);
                } else {
                    doc.querySelectorAll('img').forEach(img => img.remove());
                }

                chapters.push({
                    id: itemRef.idref,
                    content: doc.body.innerHTML
                });

            } catch (err) {
                console.warn(err);
            }
            // Yield to main thread
            await new Promise(r => setTimeout(r, 0));
        }

        updateProgress(95, 'Rendering PDF Layout...');
        const element = h(PdfDocument, {
            title: structure.metadata.title || 'Untitled',
            author: structure.metadata.creator,
            chapters: chapters
        });

        const fullHtml = render(element);
        const textOnly = fullHtml.replace(/<[^>]*>/g, '');

        return {
            data: fullHtml,
            tokens: estimateTokens(textOnly),
            extension: 'html'
        };
    }
}
