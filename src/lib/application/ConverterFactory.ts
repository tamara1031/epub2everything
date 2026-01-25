import type { EpubParser } from '../domain/epub/parser';
import type { EpubStructure, ConversionOptions } from '../domain/epub/models';
import { MarkdownConverter } from '../domain/converter/markdown';
import { DocxConverter } from '../domain/converter/docx';
import { PdfConverter } from '../domain/converter/pdf';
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

// Gallery wrapper to match interface (since it returns data slightly differently currently)
// or ideally refactor gallery.ts too. For now let's wrap it to keep it simple or align it.
// Actually gallery.ts is simple enough to refactor properly but let's just make a simple adapter
// inside the factory or just use a wrapper class ONLY for gallery if needed.
// Wait, the plan said "Remove wrappers". Let's check gallery.ts again.
// It returns { data: {name, data}[], tokens: 0 }. 
// We can just wrap it here inline or in the switch.

class GalleryAdapter implements EpubConverter {
    private service = new GalleryExtractorService();
    async convert(parser: EpubParser, structure: EpubStructure, options: ConversionOptions, updateProgress: any): Promise<ConversionResult> {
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
            case 'gallery': return new GalleryAdapter();
            default: throw new Error(`Unknown mode: ${mode}`);
        }
    }
}
