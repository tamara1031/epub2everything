import React, { useState, useCallback } from 'react';
import { EpubParser } from '../lib/epub-parser';
import { MarkdownConverter } from '../lib/markdown-converter';


export default function FileUploader() {
    const [status, setStatus] = useState<'idle' | 'parsing' | 'converting' | 'complete' | 'error'>('idle');
    const [progress, setProgress] = useState<string>('');
    const [result, setResult] = useState<string>('');
    const [fileName, setFileName] = useState<string>('');
    const [errorMsg, setErrorMsg] = useState<string>('');
    const [options, setOptions] = useState({ removeImages: true, skipLinks: true });

    const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            processFile(e.dataTransfer.files[0]);
        }
    }, [options]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            processFile(e.target.files[0]);
        }
    };

    const processFile = async (file: File) => {
        try {
            setStatus('parsing');
            setProgress('Initializing parser...');
            setFileName(file.name.replace(/\.epub$/i, ''));
            setErrorMsg('');

            const parser = new EpubParser();
            await parser.load(file);
            const structure = parser.getStructure();

            setStatus('converting');
            const converter = new MarkdownConverter();
            const chunks: string[] = [];

            // Add Metadata
            let metaStr = '# Metadata\n\n';
            if (structure.metadata.title) metaStr += `- **Title**: ${structure.metadata.title}\n`;
            if (structure.metadata.creator) metaStr += `- **Author**: ${structure.metadata.creator}\n`;
            if (structure.metadata.language) metaStr += `- **Language**: ${structure.metadata.language}\n`;
            chunks.push(metaStr);

            const totalChapters = structure.spine.length;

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
                    // Continue despite error
                    chunks.push(`\n\n<!-- Error converting chapter ${item.idref} -->\n\n`);
                }

                // Yield to UI thread to allow progress update
                await new Promise(resolve => setTimeout(resolve, 0));
            }

            setResult(chunks.join('\n'));
            setStatus('complete');
            setProgress('Finished!');

        } catch (e: any) {
            console.error(e);
            setStatus('error');
            setErrorMsg(e.message || 'Unknown error occurred');
        }
    };

    const downloadMarkdown = () => {
        const blob = new Blob([result], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(result);
        alert('Copied to clipboard!');
    };

    return (
        <div className="max-w-3xl mx-auto p-6 bg-white rounded-xl shadow-md space-y-6">
            <div
                className={`border-4 border-dashed rounded-lg p-10 text-center transition-colors cursor-pointer
            ${status === 'parsing' || status === 'converting' ? 'bg-gray-50 border-blue-400' : 'hover:bg-gray-50 border-gray-300'}`}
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
                        <svg className="w-12 h-12 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <p className="text-xl font-medium">Drag & Drop EPUB here</p>
                        <p className="text-sm mt-2">or click to browse</p>
                    </div>
                </label>
            </div>

            <div className="flex gap-4 justify-center text-sm text-gray-600">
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

            {status !== 'idle' && (
                <div className="space-y-2">
                    <div className="flex justify-between text-sm font-medium text-gray-700">
                        <span>Status: {status.toUpperCase()}</span>
                        <span>{progress}</span>
                    </div>
                    {status === 'converting' && (
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div className="bg-blue-600 h-2.5 rounded-full animate-pulse" style={{ width: '100%' }}></div>
                        </div>
                    )}
                </div>
            )}

            {status === 'error' && (
                <div className="p-4 bg-red-100 text-red-700 rounded-md">
                    Error: {errorMsg}
                </div>
            )}

            {status === 'complete' && (
                <div className="space-y-4 animate-fade-in">
                    <div className="flex gap-4">
                        <button
                            onClick={downloadMarkdown}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition"
                        >
                            Download Markdown
                        </button>
                        <button
                            onClick={copyToClipboard}
                            className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium transition"
                        >
                            Copy to Clipboard
                        </button>
                    </div>

                    <div className="mt-4">
                        <h3 className="font-semibold mb-2">Preview (First 500 chars):</h3>
                        <pre className="bg-gray-100 p-4 rounded-lg overflow-auto text-sm max-h-60 whitespace-pre-wrap border">
                            {result.slice(0, 500)}...
                        </pre>
                    </div>
                </div>
            )}
        </div>
    );
}
