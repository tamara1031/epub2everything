import type { EpubStructure } from '../epub/models';
import { EpubParser } from '../epub/parser';

export class GalleryExtractorService {
    async extract(
        parser: EpubParser,
        structure: EpubStructure,
        updateProgress: (val: number, text: string) => void
    ): Promise<{ data: { name: string; data: string }[]; tokens: number }> {
        const images: { name: string; data: string }[] = [];
        const imageItems = Object.values(structure.manifest).filter(item =>
            item.mediaType.startsWith('image/')
        );
        const total = imageItems.length;

        for (let i = 0; i < total; i++) {
            const item = imageItems[i];
            const progressVal = 10 + Math.floor((i / total) * 85);
            updateProgress(progressVal, `Extracting image ${i + 1}/${total}`);

            try {
                const fullPath = parser.resolveRelativePath(item.href);
                const base64Data = await parser.getFileAsBase64(fullPath);
                if (base64Data) {
                    let filename = item.href.split('/').pop() || `image_${i}.png`;
                    images.push({ name: filename, data: base64Data });
                }
            } catch (e) {
                console.warn(`Failed to extract image ${item.href}`, e);
            }
            if (i % 5 === 0) await new Promise(r => setTimeout(r, 0));
        }

        updateProgress(100, 'Gallery ready');
        return { data: images, tokens: 0 };
    }
}
