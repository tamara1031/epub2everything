import DOMPurify from 'dompurify';
import type { EpubStructure } from '../epub/models';
import type { EpubParser } from '../epub/parser';

/**
 * Standard sanitization config for all converters
 */
export function sanitizeHtml(rawHtml: string): string {
    return DOMPurify.sanitize(rawHtml, {
        ADD_TAGS: ['link', 'style'],
        ADD_ATTR: ['href', 'src']
    });
}

/**
 * Common logic to find <img> tags in a document and replace sources with Base64 data
 */
export async function inlineImages(
    doc: Document,
    parser: EpubParser,
    structure: EpubStructure,
    itemId: string
): Promise<void> {
    const images = doc.querySelectorAll('img');
    const manifestItem = structure.manifest[itemId];

    if (!manifestItem) return;

    for (const img of images) {
        const src = img.getAttribute('src');
        if (src && !src.startsWith('http') && !src.startsWith('data:')) {
            try {
                const fullPath = parser.resolveChapterResourcePath(manifestItem.href, src);
                const base64 = await parser.getFileAsBase64(fullPath);
                if (base64) {
                    img.setAttribute('src', base64);
                }
            } catch (e) {
                console.warn(`Failed to process image ${src}`, e);
            }
        }
    }
}
