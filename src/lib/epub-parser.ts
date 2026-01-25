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
        // This method assumes href is relative to the OPF file location (basePath)
        return this.resolvePath(this.structure.opfPath, href);
    }

    private resolvePath(base: string, relative: string): string {
        const stack = base.split('/');
        // Remove the filename from base to get directory
        stack.pop();

        const parts = relative.split('/');
        for (const part of parts) {
            if (part === '.') continue;
            if (part === '..') {
                if (stack.length > 0) stack.pop();
            } else {
                stack.push(part);
            }
        }
        return stack.join('/');
    }

    /**
     * Helper to resolve an image path relative to a specific chapter file
     */
    resolveChapterResourcePath(chapterHref: string, resourceUrl: string): string {
        if (!this.structure) throw new Error('EPUB not loaded');

        const opfDir = this.structure.basePath;
        const fullChapterPath = opfDir ? `${opfDir}/${chapterHref}` : chapterHref;

        return this.resolvePath(fullChapterPath, resourceUrl);
    }

    /**
     * Get file from ZIP as Base64, using the absolute path inside the ZIP.
     * This separates path resolution from file fetching to avoid double-resolution bugs.
     */
    async getFileAsBase64(fullPathInZip: string): Promise<string | null> {
        // Remove leading slash if present (JSZip uses relative paths)
        const normalizedPath = fullPathInZip.startsWith('/') ? fullPathInZip.slice(1) : fullPathInZip;

        const base64 = await this.zip.file(normalizedPath)?.async('base64');
        if (!base64) return null;

        // Simple MIME type guessing
        const ext = normalizedPath.split('.').pop()?.toLowerCase();
        const mimeType = ext === 'png' ? 'image/png' :
            ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' :
                ext === 'gif' ? 'image/gif' :
                    ext === 'svg' ? 'image/svg+xml' : 'application/octet-stream';

        return `data:${mimeType};base64,${base64}`;
    }

    // Kept for backward compatibility, but updated logic
    async getResource(href: string): Promise<string | null> {
        if (!this.structure) throw new Error('EPUB not loaded');
        // This is only used when resolving relative to the OPF file
        const fullPath = this.resolveRelativePath(href);
        return this.getFileAsBase64(fullPath);
    }

    async getCoverImage(): Promise<string | null> {
        if (!this.structure) throw new Error('EPUB not loaded');

        // 1. Try to find item with properties="cover-image" in Manifest (standard EPUB3)
        // We didn't parse properties in parseManifest, so we might need to look at raw OPF doc again or update parseManifest.
        // Updating parseManifest is better but requires reload.
        // Let's just re-parse OPF here or store the DOM? No, simpler to just assume we might not have 'properties' in our simple EpubManifestItem.
        // Let's read the OPF again or just search our manifest. Wait, we don't store properties in `EpubManifestItem`.

        // Let's parse OPF again quickly since we have the path.
        const opfContent = await this.zip.file(this.structure.opfPath)?.async('string');
        if (!opfContent) return null;
        const doc = this.parser.parseFromString(opfContent, 'text/xml'); // application/xml

        let coverHref: string | null = null;

        // Strategy A: properties="cover-image"
        const coverItem = doc.querySelector('manifest > item[properties~="cover-image"]');
        if (coverItem) {
            coverHref = coverItem.getAttribute('href');
        }

        // Strategy B: meta name="cover"
        if (!coverHref) {
            const metaCover = doc.querySelector('metadata > meta[name="cover"]');
            if (metaCover) {
                const coverId = metaCover.getAttribute('content');
                if (coverId) {
                    const item = doc.querySelector(`manifest > item[id="${coverId}"]`);
                    if (item) coverHref = item.getAttribute('href');
                }
            }
        }

        if (coverHref) {
            return this.getResource(coverHref);
        }

        return null;
    }
}
