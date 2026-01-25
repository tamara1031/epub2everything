import React, { useState, useCallback, useEffect } from 'react';
import { EpubParser } from '../lib/epub-parser';
import { MarkdownConverter } from '../lib/markdown-converter';
import { DocxConverter } from '../lib/docx-converter';

export default function FileUploader() {
    const [status, setStatus] = useState<'idle' | 'ready' | 'parsing' | 'converting' | 'complete' | 'error'>('idle');
    const [progress, setProgress] = useState<string>('');
    const [result, setResult] = useState<string | Blob>('');
    const [resultFormat, setResultFormat] = useState<'markdown' | 'docx' | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [fileName, setFileName] = useState<string>('');
    const [errorMsg, setErrorMsg] = useState<string>('');
    const [options, setOptions] = useState({ removeImages: false, skipLinks: true });
    const [outputFormat, setOutputFormat] = useState<'markdown' | 'docx'>('markdown');

    // Reset result when format changes
    useEffect(() => {
        if (status === 'complete' && resultFormat !== outputFormat) {
            setStatus('ready');
            setResult('');
            setResultFormat(null);
        }
    }, [outputFormat, status, resultFormat]);

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            loadFile(e.dataTransfer.files[0]);
        }
    }, []);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            loadFile(e.target.files[0]);
        }
    };

    const loadFile = (f: File) => {
        setFile(f);
        setFileName(f.name.replace(/\.epub$/i, ''));
        setStatus('ready');
        setErrorMsg('');
        setResult('');
    };

    const startConversion = async () => {
        if (!file) return;

        try {
            setStatus('parsing');
            setProgress('Initializing parser...');
            setErrorMsg('');

            const parser = new EpubParser();
            await parser.load(file);
            const structure = parser.getStructure();

            setStatus('converting');
            const totalChapters = structure.spine.length;

            if (outputFormat === 'markdown') {
                const converter = new MarkdownConverter();
                const chunks: string[] = [];

                // Add Metadata
                let metaStr = '# Metadata\n\n';
                if (structure.metadata.title) metaStr += `- **Title**: ${structure.metadata.title}\n`;
                if (structure.metadata.creator) metaStr += `- **Author**: ${structure.metadata.creator}\n`;
                if (structure.metadata.language) metaStr += `- **Language**: ${structure.metadata.language}\n`;
                chunks.push(metaStr);

                for (let i = 0; i < totalChapters; i++) {
                    const item = structure.spine[i];
                    setProgress(`Converting chapter ${i + 1} of ${totalChapters}...`);

                    try {
                        const html = await parser.getChapterContent(item.idref);
                        const markdown = converter.convert(html, options);
                        if (markdown.trim()) {
                            chunks.push(`\n\n---\n\n${markdown}`);
                        }
                    } catch (err) {
                        console.warn(`Failed to convert chapter ${item.idref}`, err);
                        chunks.push(`\n\n<!-- Error converting chapter ${item.idref} -->\n\n`);
                    }
                    await new Promise(resolve => setTimeout(resolve, 0));
                }
                setResult(chunks.join('\n'));

            } else {
                // DOCX Conversion
                const converter = new DocxConverter();
                let fullHtml = '';

                // Add Metadata
                fullHtml += `<h1>${structure.metadata.title || 'Untitled'}</h1>`;
                if (structure.metadata.creator) fullHtml += `<p><strong>Author:</strong> ${structure.metadata.creator}</p>`;
                fullHtml += '<hr/>';

                for (let i = 0; i < totalChapters; i++) {
                    const item = structure.spine[i];
                    setProgress(`Processing chapter ${i + 1} of ${totalChapters}...`);

                    try {
                        let html = await parser.getChapterContent(item.idref);

                        // If we are effectively embedding images, we need to replace srcs with base64
                        if (!options.removeImages) {
                            const doc = new DOMParser().parseFromString(html, 'text/html');
                            const images = doc.querySelectorAll('img');

                            // Since ChapterContent needs to be updated with base64 images, 
                            // we need to know the chapter's path to resolve relative URLs.
                            const manifestItem = structure.manifest[item.idref];

                            if (manifestItem) {
                                for (const img of images) {
                                    const src = img.getAttribute('src');
                                    if (src && !src.startsWith('http') && !src.startsWith('data:')) {
                                        try {
                                            const fullPath = parser.resolveChapterResourcePath(manifestItem.href, src);
                                            const base64 = await parser.getResource(fullPath);
                                            if (base64) {
                                                img.setAttribute('src', base64);
                                            }
                                        } catch (e) {
                                            console.warn(`Failed to resolve image ${src}`, e);
                                        }
                                    }
                                }
                                html = doc.body.innerHTML;
                            }
                        }

                        fullHtml += html;
                        fullHtml += '<br style="page-break-after: always;" />'; // Page break between chapters
                    } catch (err) {
                        console.warn(`Failed to process chapter ${item.idref}`, err);
                    }
                    await new Promise(resolve => setTimeout(resolve, 0));
                }

                setProgress('Generating DOCX file (this may take a moment)...');
                await new Promise(resolve => setTimeout(resolve, 50)); // UI update

                const blob = await converter.convert(fullHtml, options);
                setResult(blob);
            }

            setResultFormat(outputFormat);
            setStatus('complete');
            setProgress('Finished!');

        } catch (e: any) {
            console.error(e);
            setStatus('error');
            setErrorMsg(e.message || 'Unknown error occurred');
        }
    };

    const downloadResult = () => {
        let blob: Blob;
        let ext: string;

        if (resultFormat === 'markdown') {
            blob = new Blob([result as string], { type: 'text/markdown' });
            ext = 'md';
        } else if (resultFormat === 'docx') {
            blob = result as Blob;
            ext = 'docx';
        } else {
            return;
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const copyToClipboard = () => {
        if (resultFormat === 'docx') {
            alert('Copy to clipboard is not supported for DOCX.');
            return;
        }
        navigator.clipboard.writeText(result as string);
        alert('Copied to clipboard!');
    };

    return (
        <div className="max-w-3xl mx-auto p-6 bg-white rounded-xl shadow-md space-y-6">
            <div
                className={`border-4 border-dashed rounded-lg p-10 text-center transition-colors cursor-pointer relative
            ${status === 'parsing' || status === 'converting' ? 'bg-gray-50 border-blue-400' : 'hover:bg-gray-50 border-gray-300'}
            ${file && status === 'ready' ? 'border-green-400 bg-green-50' : ''}`}
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); }}
            >
                <input
                    type="file"
                    accept=".epub"
                    className="hidden"
                    id="fileInput"
                    onChange={handleFileChange}
                    disabled={status === 'parsing' || status === 'converting'}
                />
                <label htmlFor="fileInput" className="cursor-pointer block">
                    <div className="text-gray-500">
                        {file ? (
                            <div className="text-green-700">
                                <svg className="w-12 h-12 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <p className="text-xl font-medium">{file.name}</p>
                                <p className="text-sm mt-2">Click to replace file</p>
                            </div>
                        ) : (
                            <>
                                <svg className="w-12 h-12 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                                <p className="text-xl font-medium">Drag & Drop EPUB here</p>
                                <p className="text-sm mt-2">or click to browse</p>
                            </>
                        )}
                    </div>
                </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-gray-700">Options</span>
                    <div className="flex gap-4 text-sm text-gray-600">
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={options.removeImages}
                                onChange={e => setOptions({ ...options, removeImages: e.target.checked })}
                            />
                            Remove Images
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={options.skipLinks}
                                onChange={e => setOptions({ ...options, skipLinks: e.target.checked })}
                            />
                            Remove Links
                        </label>
                    </div>
                </div>

                <div className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-gray-700">Output Format</span>
                    <div className="flex gap-4">
                        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                            <input
                                type="radio"
                                name="format"
                                checked={outputFormat === 'markdown'}
                                onChange={() => setOutputFormat('markdown')}
                                disabled={status === 'parsing' || status === 'converting'}
                            />
                            Markdown
                        </label>
                        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                            <input
                                type="radio"
                                name="format"
                                checked={outputFormat === 'docx'}
                                onChange={() => setOutputFormat('docx')}
                                disabled={status === 'parsing' || status === 'converting'}
                            />
                            DOCX (Word)
                        </label>
                    </div>
                </div>
            </div>

            {/* Convert Button */}
            {status === 'ready' && file && (
                <button
                    onClick={startConversion}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-bold text-lg shadow transition transform hover:scale-[1.01]"
                >
                    Convert to {outputFormat.toUpperCase()}
                </button>
            )}

            {(status === 'parsing' || status === 'converting') && (
                <div className="space-y-2">
                    <div className="flex justify-between text-sm font-medium text-gray-700">
                        <span>Status: {status.toUpperCase()}</span>
                        <span>{progress}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div className="bg-blue-600 h-2.5 rounded-full animate-pulse" style={{ width: '100%' }}></div>
                    </div>
                </div>
            )}

            {status === 'error' && (
                <div className="p-4 bg-red-100 text-red-700 rounded-md">
                    Error: {errorMsg}
                </div>
            )}

            {status === 'complete' && resultFormat === outputFormat && (
                <div className="space-y-4 animate-fade-in bg-gray-50 p-4 rounded-lg border">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-green-700 font-semibold">Conversion Complete!</span>
                    </div>

                    <div className="flex gap-4">
                        <button
                            onClick={downloadResult}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-medium transition shadow"
                        >
                            Download {outputFormat.toUpperCase()}
                        </button>
                        {outputFormat === 'markdown' && (
                            <button
                                onClick={copyToClipboard}
                                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium transition"
                            >
                                Copy to Clipboard
                            </button>
                        )}
                    </div>

                    {outputFormat === 'markdown' && (
                        <div className="mt-4">
                            <h3 className="font-semibold mb-2">Preview (First 500 chars):</h3>
                            <pre className="bg-white p-4 rounded-lg overflow-auto text-sm max-h-60 whitespace-pre-wrap border shadow-inner">
                                {(result as string).slice(0, 500)}...
                            </pre>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
