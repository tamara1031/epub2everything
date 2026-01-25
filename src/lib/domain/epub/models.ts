export interface EpubManifestItem {
    id: string;
    href: string;
    mediaType: string;
}

export interface EpubSpineItem {
    idref: string;
    linear: string;
}

export interface EpubStructure {
    opfPath: string; // Path to content.opf relative to zip root
    metadata: Record<string, any>;
    manifest: Record<string, EpubManifestItem>; // Map id -> item
    spine: EpubSpineItem[]; // Ordered list of chapters
    basePath: string; // Directory containing the OPF file (no trailing slash)
}

export interface ConversionOptions {
    removeImages: boolean; // If true, replace img tags with alt text only
    skipLinks: boolean; // If true, remove <a> tags but keep text
    extractImages?: boolean; // If true, export as ZIP with separate images folder
}

export interface ChapterContent {
    id: string;
    markdown: string;
    html?: string; // Optional for debugging
}
