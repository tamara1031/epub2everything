import JSZip from 'jszip';
import type { EpubStructure, EpubManifestItem, EpubSpineItem } from './epub-types';

export class EpubParser {
    private zip: JSZip;
    private structure: EpubStructure | null = null;
    private parser: DOMParser;

    constructor() {
        this.zip = new JSZip();
        this.parser = new DOMParser();
    }

    async load(file: File | ArrayBuffer): Promise<void> {
        this.zip = await JSZip.loadAsync(file);
        const opfPath = await this.locateOpf();
        const basePath = opfPath.substring(0, opfPath.lastIndexOf('/'));

        // Parse the OPF file
        const opfContent = await this.zip.file(opfPath)?.async('string');
        if (!opfContent) throw new Error(`OPF file not found at ${opfPath}`);

        const opfDoc = this.parser.parseFromString(opfContent, 'application/xml');

        this.structure = {
            opfPath,
            basePath,
            metadata: this.parseMetadata(opfDoc),
            manifest: this.parseManifest(opfDoc),
            spine: this.parseSpine(opfDoc),
        };
    }

    getStructure(): EpubStructure {
        if (!this.structure) throw new Error('EPUB not loaded');
        return this.structure;
    }

    private async locateOpf(): Promise<string> {
        const containerXml = await this.zip.file('META-INF/container.xml')?.async('string');
        if (!containerXml) throw new Error('META-INF/container.xml not found');

        const doc = this.parser.parseFromString(containerXml, 'application/xml');
        const rootfile = doc.querySelector('rootfile');
        const fullPath = rootfile?.getAttribute('full-path');

        if (!fullPath) throw new Error('Cannot find rootfile path in container.xml');
        return fullPath;
    }

    private parseMetadata(doc: Document): Record<string, any> {
        const metadata: Record<string, any> = {};
        // Basic implementation - can be expanded
        const title = doc.querySelector('metadata > title')?.textContent;
        const author = doc.querySelector('metadata > creator')?.textContent;
        const language = doc.querySelector('metadata > language')?.textContent;

        if (title) metadata.title = title;
        if (author) metadata.creator = author;
        if (language) metadata.language = language;

        return metadata;
    }

    private parseManifest(doc: Document): Record<string, EpubManifestItem> {
        const manifest: Record<string, EpubManifestItem> = {};
        const items = doc.querySelectorAll('manifest > item');

        items.forEach(item => {
            const id = item.getAttribute('id');
            const href = item.getAttribute('href');
            const mediaType = item.getAttribute('media-type');

            if (id && href && mediaType) {
                manifest[id] = { id, href, mediaType };
            }
        });

        return manifest;
    }

    private parseSpine(doc: Document): EpubSpineItem[] {
        const spine: EpubSpineItem[] = [];
        const itemrefs = doc.querySelectorAll('spine > itemref');

        itemrefs.forEach(item => {
            const idref = item.getAttribute('idref');
            const linear = item.getAttribute('linear') || 'yes';

            if (idref) {
                spine.push({ idref, linear });
            }
        });

        return spine;
    }

    async getChapterContent(idref: string): Promise<string> {
        if (!this.structure) throw new Error('EPUB not loaded');

        const item = this.structure.manifest[idref];
        if (!item) throw new Error(`Manifest item not found for idref: ${idref}`);

        // Resolve path relative to OPF directory
        const fullPath = this.structure.basePath
            ? `${this.structure.basePath}/${item.href}`
            : item.href;

        const content = await this.zip.file(fullPath)?.async('string');
        if (content === undefined) throw new Error(`File not found: ${fullPath}`);

        return content;
    }

    resolveRelativePath(href: string): string {
        if (!this.structure) throw new Error('EPUB not loaded');
        return this.structure.basePath
            ? `${this.structure.basePath}/${href}`
            : href;
    }
}
