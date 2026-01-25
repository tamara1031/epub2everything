import { EpubParser } from './epub-parser';
import { MarkdownConverter } from './markdown-converter';
import DOMPurify from 'dompurify';
import { DocxConverter } from './docx-converter';
import type { EpubStructure } from './epub-types';

export type OutputFormat = 'markdown' | 'docx';

export interface ConversionOptions {
    removeImages: boolean;
    skipLinks: boolean;
}

export const estimateTokens = (text: string): number => {
    return Math.ceil(text.length / 4);
};

export const processMarkdown = async (
    parser: EpubParser,
    structure: EpubStructure,
    options: ConversionOptions,
    updateProgress: (val: number, text: string) => void
): Promise<{ data: string; tokens: number }> => {
    const converter = new MarkdownConverter();
    const chunks: string[] = [];
    const totalChapters = structure.spine.length;

    let metaStr = '# Metadata\n\n';
    if (structure.metadata.title) metaStr += `- **Title**: ${structure.metadata.title}\n`;
    if (structure.metadata.creator) metaStr += `- **Author**: ${structure.metadata.creator}\n`;
    if (structure.metadata.language) metaStr += `- **Language**: ${structure.metadata.language}\n`;
    chunks.push(metaStr);

    for (let i = 0; i < totalChapters; i++) {
        const progressVal = 10 + Math.floor((i / totalChapters) * 80);
        updateProgress(progressVal, `Converting chapter ${i + 1}/${totalChapters}`);

        try {
            const html = await parser.getChapterContent(structure.spine[i].idref);
            const markdown = converter.convert(html, options);
            if (markdown.trim()) {
                chunks.push(`\n\n---\n\n${markdown}`);
            }
        } catch (err) {
            console.warn(`Failed chapter ${i}`, err);
        }
        await new Promise(r => setTimeout(r, 0));
    }

    const fullText = chunks.join('\n');
    return { data: fullText, tokens: estimateTokens(fullText) };
};

export const processDocx = async (
    parser: EpubParser,
    structure: EpubStructure,
    options: ConversionOptions,
    updateProgress: (val: number, text: string) => void
): Promise<{ data: Blob; tokens: number }> => {
    const converter = new DocxConverter();
    const totalChapters = structure.spine.length;
    let fullHtml = '';

    // メタデータ部分
    fullHtml += `<h1>${structure.metadata.title || 'Untitled'}</h1>`;
    if (structure.metadata.creator) fullHtml += `<p><strong>Author:</strong> ${structure.metadata.creator}</p>`;
    fullHtml += '<hr/>';

    for (let i = 0; i < totalChapters; i++) {
        const progressVal = 10 + Math.floor((i / totalChapters) * 80);
        updateProgress(progressVal, `Processing chapter ${i + 1}/${totalChapters}`);

        const itemRef = structure.spine[i];
        try {
            // HTML取得
            const rawHtml = await parser.getChapterContent(itemRef.idref);

            // ★サニタイズ (DOMPurifyを通す)
            // 画像処理のために一旦DOMにするが、その前に危険なタグを消しておく
            const cleanHtml = DOMPurify.sanitize(rawHtml, {
                // 画像タグやスタイルは残したいので許可リストを調整しても良いが
                // デフォルトでもscript等は消えるので一旦このまま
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
                                // 1. チャプターファイル基準でパスを解決（ZIPルートからのパスにする）
                                const fullPath = parser.resolveChapterResourcePath(manifestItem.href, src);
                                // 2. そのパスを使ってバイナリを取得（パス解決なしで直接取得）
                                const base64 = await parser.getFileAsBase64(fullPath);

                                if (base64) {
                                    img.setAttribute('src', base64);
                                } else {
                                    // 画像が見つからない場合はalt表示などを検討してもよい
                                    console.warn(`Image not found: ${fullPath}`);
                                }
                            } catch (e) {
                                console.warn(`Failed to process image ${src}`, e);
                            }
                        }
                    }
                }
            } else {
                // 画像削除オプション有効時
                doc.querySelectorAll('img').forEach(img => {
                    const alt = img.getAttribute('alt') || 'image';
                    const span = document.createElement('span');
                    span.textContent = `[Image: ${alt}]`;
                    span.style.color = '#888';
                    img.replaceWith(span);
                });
            }

            // bodyの中身だけを取り出す
            fullHtml += doc.body.innerHTML;
            fullHtml += '<br style="page-break-after: always;" />';

        } catch (err) {
            console.error(`Error processing chapter ${i}`, err);
        }
        await new Promise(r => setTimeout(r, 0));
    }

    updateProgress(95, 'Generating DOCX...');
    await new Promise(r => setTimeout(r, 50));

    const blob = await converter.convert(fullHtml, options);
    // Estimate tokens from text content of HTML
    const textContent = fullHtml.replace(/<[^>]*>/g, ' ');
    return { data: blob, tokens: estimateTokens(textContent) };
};
