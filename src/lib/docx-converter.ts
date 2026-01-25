import { asBlob } from 'html-docx-js-typescript';
import type { ConversionOptions } from './epub-types';


export class DocxConverter {

  async convert(htmlContent: string, options: ConversionOptions): Promise<Blob> {
    // 1. Sanitize
    const dirtyDoc = new DOMParser().parseFromString(htmlContent, 'text/html');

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

    const cleanHtml = dirtyDoc.body.innerHTML;

    // 2. Convert to DOCX Blob
    const fullHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
        </head>
        <body>
          ${cleanHtml}
        </body>
      </html>
    `;

    return await asBlob(fullHtml) as Blob;
  }
}
