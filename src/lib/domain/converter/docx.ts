import { asBlob } from 'html-docx-js-typescript';
import DOMPurify from 'dompurify';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EpubStructure, ConversionOptions } from '../epub/models';
import { EpubParser } from '../epub/parser';
import { estimateTokens } from '../epub/utils';
import { DocxDocument, type DocxChapter } from '../../../components/templates/DocxDocument';

export class DocxConverterService {
  async convert(
    parser: EpubParser,
    structure: EpubStructure,
    options: ConversionOptions,
    updateProgress: (val: number, text: string) => void
  ): Promise<{ data: Blob; tokens: number }> {
    const totalChapters = structure.spine.length;
    const chapters: DocxChapter[] = [];

    for (let i = 0; i < totalChapters; i++) {
      const progressVal = 10 + Math.floor((i / totalChapters) * 80);
      updateProgress(progressVal, `Processing chapter ${i + 1}/${totalChapters}`);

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
                try {
                  const fullPath = parser.resolveChapterResourcePath(manifestItem.href, src);
                  const base64 = await parser.getFileAsBase64(fullPath);
                  if (base64) img.setAttribute('src', base64);
                } catch (e) {
                  console.warn(`Failed image ${src}`, e);
                }
              }
            }
          }
        } else {
          doc.querySelectorAll('img').forEach(img => {
            const alt = img.getAttribute('alt') || 'image';
            const span = document.createElement('span');
            span.textContent = `[Image: ${alt}]`;
            span.style.color = '#888';
            img.replaceWith(span);
          });
        }

        chapters.push({
          id: itemRef.idref,
          content: doc.body.innerHTML
        });

      } catch (err) {
        console.error(`Error processing chapter ${i}`, err);
      }
      await new Promise(r => setTimeout(r, 0));
    }

    updateProgress(95, 'Generating DOCX...');

    const element = React.createElement(DocxDocument, {
      title: structure.metadata.title || 'Untitled',
      author: structure.metadata.creator,
      chapters: chapters
    });

    const fullHtml = renderToStaticMarkup(element);
    const blob = await asBlob(fullHtml) as Blob;
    const textOnly = fullHtml.replace(/<[^>]*>/g, ' ');

    return { data: blob, tokens: estimateTokens(textOnly) };
  }
}
