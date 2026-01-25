import JSZip from 'jszip';
import { EpubParser } from './epub-parser';
import { MarkdownConverter } from './markdown-converter';
import DOMPurify from 'dompurify';
import { DocxConverter } from './docx-converter';
import type { EpubStructure, ConversionOptions } from './epub-types';

export type OutputFormat = 'markdown' | 'docx' | 'text' | 'pdf' | 'gallery';

export const estimateTokens = (text: string): number => {
    return Math.ceil(text.length / 4);
};

export const processGallery = async (
    parser: EpubParser,
    structure: EpubStructure,
    updateProgress: (val: number, text: string) => void
): Promise<{ data: Blob; tokens: number }> => {
    const zip = new JSZip();
    const imageItems = Object.values(structure.manifest).filter(item =>
        item.mediaType.startsWith('image/')
    );
    const total = imageItems.length;

    for (let i = 0; i < total; i++) {
        const item = imageItems[i];
        const progressVal = 10 + Math.floor((i / total) * 85);
        updateProgress(progressVal, `Extracting image ${i + 1}/${total}`);

        try {
            const fullPath = parser.resolveRelativePath(item.href);
            const base64Data = await parser.getFileAsBase64(fullPath);
            if (base64Data) {
                const data = base64Data.split(',')[1];
                let filename = item.href.split('/').pop() || `image_${i}.png`;
                zip.file(filename, data, { base64: true });
            }
        } catch (e) {
            console.warn(`Failed to extract image ${item.href}`, e);
        }
        if (i % 5 === 0) await new Promise(r => setTimeout(r, 0));
    }

    updateProgress(98, 'Creating ZIP archive...');
    const blob = await zip.generateAsync({ type: 'blob' });
    return { data: blob, tokens: 0 };
};

export const processPdf = async (
    parser: EpubParser,
    structure: EpubStructure,
    options: ConversionOptions,
    updateProgress: (val: number, text: string) => void
): Promise<{ data: string; tokens: number }> => {
    // PDF processing typically involves rendering to HTML then printing
    // We reuse the Docx HTML generation logic but return the string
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

    return { data: fullHtml, tokens: estimateTokens(fullHtml.replace(/<[^>]*>/g, '')) };
};

export const processText = async (
    parser: EpubParser,
    structure: EpubStructure,
    updateProgress: (val: number, text: string) => void
): Promise<{ data: string; tokens: number }> => {
    const chunks: string[] = [];
    const totalChapters = structure.spine.length;

    let metaStr = 'Metadata\n\n';
    if (structure.metadata.title) metaStr += `Title: ${structure.metadata.title}\n`;
    if (structure.metadata.creator) metaStr += `Author: ${structure.metadata.creator}\n`;
    chunks.push(metaStr);

    for (let i = 0; i < totalChapters; i++) {
        const progressVal = 10 + Math.floor((i / totalChapters) * 80);
        updateProgress(progressVal, `Processing chapter ${i + 1}/${totalChapters}`);

        try {
            const rawHtml = await parser.getChapterContent(structure.spine[i].idref);
            const cleanHtml = DOMPurify.sanitize(rawHtml, { ALLOWED_TAGS: [] }); // Strip all tags? Or keep structure?
            // DOMPurify with empty allowed tags might strip everything. 
            // Better to parse to DOM and get textContent.

            const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
            // Remove scripts/styles
            const toRemove = ['script', 'style', 'nav', 'head', 'meta'];
            toRemove.forEach(tag => doc.querySelectorAll(tag).forEach(el => el.remove()));

            const text = doc.body.textContent || '';
            const trimmed = text.replace(/\n\s+\n/g, '\n\n').trim();

            if (trimmed) {
                chunks.push(`\n\n----------------\nChapter ${i + 1}\n----------------\n\n${trimmed}`);
            }
        } catch (err) {
            console.warn(`Failed chapter ${i}`, err);
        }
        await new Promise(r => setTimeout(r, 0));
    }

    const fullText = chunks.join('\n');
    return { data: fullText, tokens: estimateTokens(fullText) };
};
export const processMarkdown = async (
    parser: EpubParser,
    structure: EpubStructure,
    options: ConversionOptions,
    updateProgress: (val: number, text: string) => void
): Promise<{ data: string | Blob; tokens: number }> => {
    const converter = new MarkdownConverter();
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
            const rawHtml = await parser.getChapterContent(structure.spine[i].idref);

            // Basic sanitization similar to docx
            const cleanHtml = DOMPurify.sanitize(rawHtml, {
                ADD_TAGS: ['link', 'style'],
                ADD_ATTR: ['href', 'src']
            });
            const doc = new DOMParser().parseFromString(cleanHtml, 'text/html');

            // Handle images
            if (!options.removeImages && options.extractImages) {
                const images = doc.querySelectorAll('img');
                const manifestItem = structure.manifest[structure.spine[i].idref];
                if (manifestItem) {
                    for (const img of images) {
                        const src = img.getAttribute('src');
                        if (src && !src.startsWith('http') && !src.startsWith('data:')) {
                            try {
                                const fullPath = parser.resolveChapterResourcePath(manifestItem.href, src);
                                // Get filename from path
                                let filename = fullPath.split('/').pop() || 'image.png';

                                // Clean filename
                                filename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');

                                // Handle dupes
                                if (imageCounts.has(filename)) {
                                    const count = imageCounts.get(filename)! + 1;
                                    imageCounts.set(filename, count);
                                    const ext = filename.split('.').pop();
                                    const name = filename.replace(`.${ext}`, '');
                                    filename = `${name}_${count}.${ext}`;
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

            // Convert modified DOM back to HTML string for Turndown
            const processedHtml = doc.body.innerHTML;
            const markdown = converter.convert(processedHtml, options);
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
            // Remove data URL prefix for zip
            const data = base64.split(',')[1];
            if (imgFolder && data) {
                imgFolder.file(filename, data, { base64: true });
            }
        });

        const blob = await zip.generateAsync({ type: "blob" });
        return { data: blob, tokens: tokenCount };
    }

    return { data: fullText, tokens: tokenCount };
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

    // Metadata section
    fullHtml += `<h1>${structure.metadata.title || 'Untitled'}</h1>`;
    if (structure.metadata.creator) fullHtml += `<p><strong>Author:</strong> ${structure.metadata.creator}</p>`;
    fullHtml += '<hr/>';

    for (let i = 0; i < totalChapters; i++) {
        const progressVal = 10 + Math.floor((i / totalChapters) * 80);
        updateProgress(progressVal, `Processing chapter ${i + 1}/${totalChapters}`);

        const itemRef = structure.spine[i];
        try {
            // Fetch HTML
            const rawHtml = await parser.getChapterContent(itemRef.idref);

            // Sanitize (using DOMPurify)
            // We parse into DOM for image processing, but clean dangerous tags first.
            const cleanHtml = DOMPurify.sanitize(rawHtml, {
                // We want to keep image tags and styles,
                // DOMPurify removes scripts by default.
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
                            try {
                                // 1. Resolve path based on chapter file to get path from ZIP root
                                const fullPath = parser.resolveChapterResourcePath(manifestItem.href, src);
                                // 2. Fetch binary using that path (without re-resolving)
                                const base64 = await parser.getFileAsBase64(fullPath);

                                if (base64) {
                                    img.setAttribute('src', base64);
                                } else {
                                    // Consider showing alt text if image not found
                                    console.warn(`Image not found: ${fullPath}`);
                                }
                            } catch (e) {
                                console.warn(`Failed to process image ${src}`, e);
                            }
                        }
                    }
                }
            } else {
                // Option to remove images enabled
                doc.querySelectorAll('img').forEach(img => {
                    const alt = img.getAttribute('alt') || 'image';
                    const span = document.createElement('span');
                    span.textContent = `[Image: ${alt}]`;
                    span.style.color = '#888';
                    img.replaceWith(span);
                });
            }

            // Extract body content only
            fullHtml += doc.body.innerHTML;
            fullHtml += '<br style="page-break-after: always;" />';

        } catch (err) {
            console.error(`Error processing chapter ${i}`, err);
        }
        await new Promise(r => setTimeout(r, 0));
    }

    updateProgress(95, 'Generating DOCX...');
    await new Promise(r => setTimeout(r, 50));

    const blob = await converter.convert(fullHtml, options);
    // Estimate tokens from text content of HTML
    const textContent = fullHtml.replace(/<[^>]*>/g, ' ');
    return { data: blob, tokens: estimateTokens(textContent) };
};
