import DOMPurify from 'dompurify';
import type { EpubStructure, ConversionOptions } from '../epub/models';
import { EpubParser } from '../epub/parser';
import { estimateTokens } from '../epub/utils';

export class PdfConverterService {
    async convert(
        parser: EpubParser,
        structure: EpubStructure,
        options: ConversionOptions,
        updateProgress: (val: number, text: string) => void
    ): Promise<{ data: string; tokens: number }> {
        let fullHtml = `
            <style>
                body { font-family: sans-serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 20px; }
                img { max-width: 100%; height: auto; display: block; margin: 20px auto; }
                h1, h2, h3 { color: #333; }
                .page-break { page-break-after: always; }
                @media print {
                    body { margin: 0; padding: 0; }
                    .no-print { display: none; }
                }
            </style>
        `;

        fullHtml += `<h1>${structure.metadata.title || 'Untitled'}</h1>`;
        if (structure.metadata.creator) fullHtml += `<p><strong>Author:</strong> ${structure.metadata.creator}</p>`;
        fullHtml += '<hr/>';

        const totalChapters = structure.spine.length;
        for (let i = 0; i < totalChapters; i++) {
            const progressVal = 10 + Math.floor((i / totalChapters) * 80);
            updateProgress(progressVal, `Preparing for PDF ${i + 1}/${totalChapters}`);

            const itemRef = structure.spine[i];
            try {
                const rawHtml = await parser.getChapterContent(itemRef.idref);
                const cleanHtml = DOMPurify.sanitize(rawHtml, {
                    ADD_TAGS: ['link', 'style'],
                    ADD_ATTR: ['href', 'src']
                });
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

                fullHtml += `<div class="chapter">${doc.body.innerHTML}</div>`;
                fullHtml += '<div class="page-break"></div>';
            } catch (err) {
                console.warn(err);
            }
            await new Promise(r => setTimeout(r, 0));
        }

        const textOnly = fullHtml.replace(/<[^>]*>/g, '');
        return { data: fullHtml, tokens: estimateTokens(textOnly) };
    }
}
