import TurndownService from 'turndown';
import JSZip from 'jszip';
import type { EpubStructure, ConversionOptions } from '../epub/models';
import type { EpubParser } from '../epub/parser';
import { estimateTokens } from '../epub/utils';
import type { EpubConverter, ConversionResult } from '../../application/ConverterFactory';
import { sanitizeHtml } from './utils';

export class MarkdownConverter implements EpubConverter {
    private turndown: TurndownService;

    constructor() {
        this.turndown = new TurndownService({
            headingStyle: 'atx',
            hr: '---',
            bulletListMarker: '-',
            codeBlockStyle: 'fenced'
        });

        this.turndown.addRule('strikethrough', {
            filter: ['del', 's', 'strike' as any],
            replacement: (content) => `~~${content}~~`
        });
    }

    async convert(
        parser: EpubParser,
        structure: EpubStructure,
        options: ConversionOptions,
        updateProgress: (val: number, text: string) => void
    ): Promise<ConversionResult> {
        const chunks: string[] = [];
        const totalChapters = structure.spine.length;
        const extractedImages = new Map<string, string>(); // Filename -> Base64
        const imageCounts = new Map<string, number>();

        let metaStr = '# Metadata\n\n';
        if (structure.metadata.title) metaStr += `- **Title**: ${structure.metadata.title}\n`;
        if (structure.metadata.creator) metaStr += `- **Author**: ${structure.metadata.creator}\n`;
        if (structure.metadata.language) metaStr += `- **Language**: ${structure.metadata.language}\n`;
        chunks.push(metaStr);

        for (let i = 0; i < totalChapters; i++) {
            const progressVal = 10 + Math.floor((i / totalChapters) * 80);
            updateProgress(progressVal, `Converting chapter ${i + 1}/${totalChapters}`);

            try {
                const itemRef = structure.spine[i];
                const rawHtml = await parser.getChapterContent(itemRef.idref);
                const cleanHtml = sanitizeHtml(rawHtml);
                const doc = new DOMParser().parseFromString(cleanHtml, 'text/html');

                if (!options.removeImages && options.extractImages) {
                    const images = doc.querySelectorAll('img');
                    const manifestItem = structure.manifest[itemRef.idref];

                    if (manifestItem) {
                        for (const img of images) {
                            const src = img.getAttribute('src');
                            if (src && !src.startsWith('http') && !src.startsWith('data:')) {
                                try {
                                    const fullPath = parser.resolveChapterResourcePath(manifestItem.href, src);
                                    let filename = fullPath.split('/').pop() || 'image.png';
                                    filename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');

                                    // Handle duplicate filenames
                                    if (imageCounts.has(filename)) {
                                        const count = imageCounts.get(filename)! + 1;
                                        imageCounts.set(filename, count);
                                        const parts = filename.split('.');
                                        const ext = parts.pop();
                                        filename = `${parts.join('.')}_${count}.${ext}`;
                                    } else {
                                        imageCounts.set(filename, 1);
                                    }

                                    const base64 = await parser.getFileAsBase64(fullPath);
                                    if (base64) {
                                        extractedImages.set(filename, base64);
                                        img.setAttribute('src', `images/${filename}`);
                                        img.setAttribute('alt', img.getAttribute('alt') || filename);
                                    }
                                } catch (e) {
                                    console.warn(e);
                                }
                            }
                        }
                    }
                }

                const markdown = this.turndown.turndown(doc.body.innerHTML);
                if (markdown.trim()) {
                    chunks.push(`\n\n---\n\n${markdown}`);
                }
            } catch (err) {
                console.warn(`Failed chapter ${i}`, err);
            }
            await new Promise(r => setTimeout(r, 0));
        }

        const fullText = chunks.join('\n');
        const tokenCount = estimateTokens(fullText);

        if (options.extractImages && extractedImages.size > 0) {
            updateProgress(95, 'Creating ZIP archive...');
            const zip = new JSZip();
            zip.file("content.md", fullText);
            const imgFolder = zip.folder("images");
            extractedImages.forEach((base64, filename) => {
                const data = base64.split(',')[1];
                if (imgFolder && data) imgFolder.file(filename, data, { base64: true });
            });
            const blob = await zip.generateAsync({ type: "blob" });
            return { data: blob, tokens: tokenCount, extension: 'zip' };
        }

        return { data: fullText, tokens: tokenCount, extension: 'md' };
    }
}
