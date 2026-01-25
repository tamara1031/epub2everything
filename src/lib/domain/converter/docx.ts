import { asBlob } from 'html-docx-js-typescript';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import type { EpubStructure, ConversionOptions } from '../epub/models';
import type { EpubParser } from '../epub/parser';
import { estimateTokens } from '../epub/utils';
import { DocxDocument, type DocxChapter } from '../../../components/templates/DocxDocument';
import type { EpubConverter, ConversionResult } from '../../application/ConverterFactory';
import { inlineImages, sanitizeHtml } from './utils';

export class DocxConverter implements EpubConverter {
  async convert(
    parser: EpubParser,
    structure: EpubStructure,
    options: ConversionOptions,
    updateProgress: (val: number, text: string) => void
  ): Promise<ConversionResult> {
    const totalChapters = structure.spine.length;
    const chapters: DocxChapter[] = [];

    for (let i = 0; i < totalChapters; i++) {
      const progressVal = 10 + Math.floor((i / totalChapters) * 80);
      updateProgress(progressVal, `Processing chapter ${i + 1}/${totalChapters}`);

      const itemRef = structure.spine[i];
      try {
        const rawHtml = await parser.getChapterContent(itemRef.idref);
        const cleanHtml = sanitizeHtml(rawHtml);
        const doc = new DOMParser().parseFromString(cleanHtml, 'text/html');

        if (!options.removeImages) {
          await inlineImages(doc, parser, structure, itemRef.idref);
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

    const element = h(DocxDocument, {
      title: structure.metadata.title || 'Untitled',
      author: structure.metadata.creator,
      chapters: chapters
    });

    const fullHtml = render(element);
    const blob = await asBlob(fullHtml) as Blob;
    const textOnly = fullHtml.replace(/<[^>]*>/g, ' ');

    return { data: blob, tokens: estimateTokens(textOnly), extension: 'docx' };
  }
}
