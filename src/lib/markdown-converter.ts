import TurndownService from 'turndown';
import DOMPurify from 'dompurify';
import type { ConversionOptions } from './epub-types';

export class MarkdownConverter {
    private turndownService: TurndownService;

    constructor() {
        this.turndownService = new TurndownService({
            headingStyle: 'atx',
            hr: '---',
            bulletListMarker: '-',
            codeBlockStyle: 'fenced',
        });

        // Custom rule to handle images based on options? 
        // We clean DOM before conversion usually, but we can also use rules.
    }

    convert(html: string, options: ConversionOptions): string {
        // 1. Sanitize and Clean HTML
        const dirtyDoc = new DOMParser().parseFromString(html, 'text/html');

        // Remove unwanted elements
        const elementsToRemove = ['nav', 'script', 'style', 'head', 'meta', 'link'];
        elementsToRemove.forEach(tag => {
            dirtyDoc.querySelectorAll(tag).forEach(el => el.remove());
        });

        // Handle Images
        if (options.removeImages) {
            dirtyDoc.querySelectorAll('img').forEach(img => {
                const alt = img.getAttribute('alt') || '';
                const textNode = dirtyDoc.createTextNode(`[Image: ${alt}]`);
                img.parentNode?.replaceChild(textNode, img);
            });
            // Remove SVG images too if aggressive cleaning is needed?
            dirtyDoc.querySelectorAll('svg').forEach(svg => svg.remove());
        }

        // Handle Links
        if (options.skipLinks) {
            dirtyDoc.querySelectorAll('a').forEach(a => {
                const text = a.textContent || '';
                const textNode = dirtyDoc.createTextNode(text);
                a.parentNode?.replaceChild(textNode, a);
            });
        }

        // Serialize back to string for sanitization (or pass node to dompurify if running in browser)
        // using DOMPurify on the body content
        const bodyContent = dirtyDoc.body.innerHTML;
        const cleanHtml = DOMPurify.sanitize(bodyContent);

        // 2. Convert to Markdown
        return this.turndownService.turndown(cleanHtml);
    }
}
