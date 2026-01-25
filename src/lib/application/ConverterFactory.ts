import { EpubParser } from '../domain/epub/parser';
import type { EpubStructure, ConversionOptions } from '../domain/epub/models';
import { MarkdownConverterService } from '../domain/converter/markdown';
import { DocxConverterService } from '../domain/converter/docx';
import { PdfConverterService } from '../domain/converter/pdf';
import { GalleryExtractorService } from '../domain/converter/gallery';

export interface ConversionResult {
    data: any;
    tokens: number;
    extension: string;
}

export interface EpubConverter {
    convert(
        parser: EpubParser,
        structure: EpubStructure,
        options: ConversionOptions,
        updateProgress: (val: number, text: string) => void
    ): Promise<ConversionResult>;
}

// Concrete Implementations
export class MarkdownConverter implements EpubConverter {
    private service = new MarkdownConverterService();
    async convert(parser: EpubParser, structure: EpubStructure, options: ConversionOptions, updateProgress: any) {
        const result = await this.service.convert(parser, structure, options, updateProgress);
        return { ...result, extension: result.data instanceof Blob ? "zip" : "md" };
    }
}

export class DocxConverter implements EpubConverter {
    private service = new DocxConverterService();
    async convert(parser: EpubParser, structure: EpubStructure, options: ConversionOptions, updateProgress: any) {
        const result = await this.service.convert(parser, structure, options, updateProgress);
        return { ...result, extension: "docx" };
    }
}

export class PdfConverter implements EpubConverter {
    private service = new PdfConverterService();
    async convert(parser: EpubParser, structure: EpubStructure, options: ConversionOptions, updateProgress: any) {
        const result = await this.service.convert(parser, structure, options, updateProgress);
        return { ...result, extension: "html" };
    }
}

export class GalleryConverter implements EpubConverter {
    private service = new GalleryExtractorService();
    async convert(parser: EpubParser, structure: EpubStructure, options: ConversionOptions, updateProgress: any) {
        const result = await this.service.extract(parser, structure, updateProgress);
        return { data: result.data, tokens: 0, extension: "zip" };
    }
}

// Factory
export class ConverterFactory {
    static getConverter(mode: string): EpubConverter {
        switch (mode) {
            case 'md': return new MarkdownConverter();
            case 'docx': return new DocxConverter();
            case 'pdf': return new PdfConverter();
            case 'gallery': return new GalleryConverter();
            default: throw new Error(`Unknown mode: ${mode}`);
        }
    }
}
