import { EpubParser } from './epub-parser';
import { MarkdownConverter } from './markdown-converter';
import { DocxConverter } from './docx-converter';
import type { EpubStructure } from './epub-types';

export type OutputFormat = 'markdown' | 'docx';

export interface ConversionOptions {
    removeImages: boolean;
    skipLinks: boolean;
}

export const estimateTokens = (text: string): number => {
    return Math.ceil(text.length / 4);
};

export const processMarkdown = async (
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

export const processDocx = async (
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
