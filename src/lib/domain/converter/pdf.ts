import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import DOMPurify from 'dompurify';
import type { EpubStructure, ConversionOptions } from '../epub/models';
import { EpubParser } from '../epub/parser';
import { estimateTokens } from '../epub/utils';
import { PdfDocument, type PdfChapter } from '../../../components/templates/PdfDocument';

export class PdfConverterService {
    async convert(
        parser: EpubParser,
        structure: EpubStructure,
        options: ConversionOptions,
        updateProgress: (val: number, text: string) => void
    ): Promise<{ data: string; tokens: number }> {
        const chapters: PdfChapter[] = [];
        const totalChapters = structure.spine.length;

        for (let i = 0; i < totalChapters; i++) {
            const progressVal = 10 + Math.floor((i / totalChapters) * 80);
            updateProgress(progressVal, `Preparing chapter ${i + 1}/${totalChapters}`);

            const itemRef = structure.spine[i];
            try {
                const rawHtml = await parser.getChapterContent(itemRef.idref);
                const cleanHtml = DOMPurify.sanitize(rawHtml, {
                    ADD_TAGS: ['link', 'style'],
                    ADD_ATTR: ['href', 'src']
                });

                // Parse for image processing (Data Processing, not UI)
                const doc = new DOMParser().parseFromString(cleanHtml, 'text/html');

                if (!options.removeImages) {
                    const images = doc.querySelectorAll('img');
                    const manifestItem = structure.manifest[itemRef.idref];
                    if (manifestItem) {
                        for (const img of images) {
                            const src = img.getAttribute('src');
                            if (src && !src.startsWith('http') && !src.startsWith('data:')) {
                                const fullPath = parser.resolveChapterResourcePath(manifestItem.href, src);
                                const base64 = await parser.getFileAsBase64(fullPath);
                                if (base64) img.setAttribute('src', base64);
                            }
                        }
                    }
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
        const element = React.createElement(PdfDocument, {
            title: structure.metadata.title || 'Untitled',
            author: structure.metadata.creator,
            chapters: chapters
        });

        const fullHtml = renderToStaticMarkup(element);
        const textOnly = fullHtml.replace(/<[^>]*>/g, '');

        return { data: fullHtml, tokens: estimateTokens(textOnly) };
    }
}
