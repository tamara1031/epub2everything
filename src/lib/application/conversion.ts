import { EpubParser } from '../domain/epub/parser';
import type { EpubStructure, ConversionOptions } from '../domain/epub/models';
import { MarkdownConverterService } from '../domain/converter/markdown';
import { DocxConverterService } from '../domain/converter/docx';
import { PdfConverterService } from '../domain/converter/pdf';
import { GalleryExtractorService } from '../domain/converter/gallery';

const markdownService = new MarkdownConverterService();
const docxService = new DocxConverterService();
const pdfService = new PdfConverterService();
const galleryService = new GalleryExtractorService();

export const processMarkdown = (
    parser: EpubParser,
    structure: EpubStructure,
    options: ConversionOptions,
    updateProgress: (val: number, text: string) => void
) => markdownService.convert(parser, structure, options, updateProgress);

export const processDocx = (
    parser: EpubParser,
    structure: EpubStructure,
    options: ConversionOptions,
    updateProgress: (val: number, text: string) => void
) => docxService.convert(parser, structure, options, updateProgress);

export const processPdf = (
    parser: EpubParser,
    structure: EpubStructure,
    options: ConversionOptions,
    updateProgress: (val: number, text: string) => void
) => pdfService.convert(parser, structure, options, updateProgress);

export const processGallery = (
    parser: EpubParser,
    structure: EpubStructure,
    updateProgress: (val: number, text: string) => void
) => galleryService.extract(parser, structure, updateProgress);

export { estimateTokens } from '../domain/epub/utils';
