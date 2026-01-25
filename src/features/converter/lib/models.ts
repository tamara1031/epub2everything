import type { EpubParser } from './parser';

export interface EpubStructure {
    opfPath: string;
    basePath: string;
    metadata: Record<string, any>;
    manifest: Record<string, EpubManifestItem>;
    spine: EpubSpineItem[];
}

export interface EpubManifestItem {
    id: string;
    href: string;
    mediaType: string;
}

export interface EpubSpineItem {
    idref: string;
    linear: string;
}

export interface ConversionOptions {
    removeImages?: boolean;
    skipLinks?: boolean;
    extractImages?: boolean;
    [key: string]: any;
}

export interface ConversionResult {
    data: any;
    tokens?: number;
    extension?: string;
}

export interface EpubConverter {
    convert(
        parser: EpubParser,
        structure: EpubStructure,
        options: ConversionOptions,
        updateProgress: (val: number, text: string) => void
    ): Promise<ConversionResult>;
}
