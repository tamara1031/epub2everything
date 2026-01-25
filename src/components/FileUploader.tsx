import React, { useCallback, useRef } from 'react';
import { useEpubConversion, type FileItem } from '../hooks/useEpubConversion';

export default function FileUploader() {
    const {
        files,
        addFiles,
        removeFile,
        clearAll,
        options,
        setOptions,
        outputFormat,
        setOutputFormat,
        startConversion,
        globalStatus
    } = useEpubConversion();

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            addFiles(Array.from(e.dataTransfer.files));
        }
    }, [addFiles]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            addFiles(Array.from(e.target.files));
        }
        // Reset input so same file can be selected again if needed
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const downloadItem = (item: FileItem) => {
        if (!item.result) return;

        const ext = item.resultFormat === 'markdown' ? 'md' : 'docx';
        const blob = item.result instanceof Blob
            ? item.result
            : new Blob([item.result as string], { type: 'text/markdown' });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${item.file.name.replace(/\.epub$/i, '')}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const formatTokens = (n?: number) => {
        if (n === undefined) return '-';
        if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
        return n.toString();
    };

    const totalTypingTokens = files.reduce((acc, f) => acc + (f.tokenCount || 0), 0);

    return (
        <div className="max-w-4xl mx-auto p-6 bg-white rounded-xl shadow-md space-y-8">
            {/* Drop Zone */}
            <div
                className={`border-4 border-dashed rounded-lg p-10 text-center transition-colors cursor-pointer relative group
                ${globalStatus === 'processing' ? 'bg-gray-50 border-gray-300 cursor-not-allowed' : 'hover:bg-blue-50 border-gray-300 hover:border-blue-400'}`}
                onDrop={globalStatus === 'processing' ? undefined : handleDrop}
                onDragOver={(e) => { e.preventDefault(); }}
                onClick={() => globalStatus !== 'processing' && fileInputRef.current?.click()}
            >
                <input
                    type="file"
                    accept=".epub"
                    multiple
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    disabled={globalStatus === 'processing'}
                />
                <div className="space-y-2 pointer-events-none">
                    <svg className="w-12 h-12 mx-auto text-gray-400 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <p className="text-xl font-medium text-gray-600 group-hover:text-blue-600 transition-colors">
                        Drag & Drop EPUBs here
                    </p>
                    <p className="text-sm text-gray-500">or click to browse multiple files</p>
                </div>
            </div>

            {/* Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-4 rounded-lg border border-gray-100">
                <div className="space-y-3">
                    <span className="text-sm font-bold text-gray-700 uppercase tracking-wide">Processing Options</span>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                        <label className="flex items-center gap-2 cursor-pointer hover:text-gray-900">
                            <input
                                type="checkbox"
                                checked={options.removeImages}
                                onChange={e => setOptions({ ...options, removeImages: e.target.checked })}
                                className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            Remove Images
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer hover:text-gray-900">
                            <input
                                type="checkbox"
                                checked={options.skipLinks}
                                onChange={e => setOptions({ ...options, skipLinks: e.target.checked })}
                                className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            Remove Links
                        </label>
                    </div>
                </div>

                <div className="space-y-3">
                    <span className="text-sm font-bold text-gray-700 uppercase tracking-wide">Output Format</span>
                    <div className="flex flex-wrap gap-4">
                        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer hover:text-gray-900">
                            <input
                                type="radio"
                                name="format"
                                checked={outputFormat === 'markdown'}
                                onChange={() => setOutputFormat('markdown')}
                                disabled={globalStatus === 'processing'}
                                className="text-blue-600 focus:ring-blue-500"
                            />
                            Markdown
                        </label>
                        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer hover:text-gray-900">
                            <input
                                type="radio"
                                name="format"
                                checked={outputFormat === 'docx'}
                                onChange={() => setOutputFormat('docx')}
                                disabled={globalStatus === 'processing'}
                                className="text-blue-600 focus:ring-blue-500"
                            />
                            DOCX
                        </label>
                    </div>
                </div>
            </div>

            {/* File List */}
            {files.length > 0 && (
                <div className="space-y-4">
                    <div className="flex justify-between items-end border-b pb-2">
                        <div>
                            <h2 className="text-lg font-bold text-gray-800">Files ({files.length})</h2>
                            {totalTypingTokens > 0 && (
                                <p className="text-sm text-green-600 font-medium">
                                    Total Est. Tokens: {formatTokens(totalTypingTokens)}
                                </p>
                            )}
                        </div>
                        <button
                            onClick={clearAll}
                            className="text-sm text-red-500 hover:text-red-700 underline disabled:opacity-50"
                            disabled={globalStatus === 'processing'}
                        >
                            Clear All
                        </button>
                    </div>

                    <div className="space-y-3">
                        {files.map(item => (
                            <div key={item.id} className="bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                                {item.status === 'converting' || item.status === 'parsing' ? (
                                    <div
                                        className="absolute bottom-0 left-0 h-1 bg-blue-500 transition-all duration-300"
                                        style={{ width: `${item.progress}%` }}
                                    />
                                ) : null}

                                <div className="flex items-center justify-between">
                                    <div className="flex-1 min-w-0 pr-4">
                                        <h3 className="font-medium text-gray-900 truncate" title={item.file.name}>{item.file.name}</h3>
                                        <p className="text-xs text-gray-500 mt-1 flex gap-2">
                                            <span>{item.progressText}</span>
                                            {item.tokenCount && (
                                                <span className="bg-green-100 text-green-800 px-1.5 rounded-full font-mono">
                                                    ~{formatTokens(item.tokenCount)} tokens
                                                </span>
                                            )}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                        {item.status === 'complete' && (
                                            <button
                                                onClick={() => downloadItem(item)}
                                                className="text-blue-600 hover:text-blue-800 text-sm font-medium px-3 py-1 bg-blue-50 rounded-full hover:bg-blue-100 transition-colors"
                                            >
                                                Download
                                            </button>
                                        )}

                                        {item.status === 'error' && (
                                            <span className="text-red-500 text-sm font-medium" title={item.error}>Failed</span>
                                        )}

                                        <button
                                            onClick={() => removeFile(item.id)}
                                            disabled={item.status === 'converting' || item.status === 'parsing'}
                                            className="text-gray-400 hover:text-red-500 disabled:opacity-30 transition-colors"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <button
                        onClick={startConversion}
                        disabled={globalStatus === 'processing' || files.every(f => f.status === 'complete')}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-4 px-6 rounded-lg font-bold text-lg shadow-lg transition transform active:scale-95 flex justify-center items-center gap-2"
                    >
                        {globalStatus === 'processing' ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Processing...
                            </>
                        ) : (
                            'Convert All Files'
                        )}
                    </button>
                </div>
            )}

            {/* Footer / License */}
            <div className="mt-12 border-t pt-8 text-center text-sm text-gray-500">
                <p>epub2everything is a client-side tool. No data is sent to any server.</p>
                <p className="mt-2">
                    Released under the <a href="https://opensource.org/licenses/MIT" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">MIT License</a>.
                </p>
            </div>
        </div>
    );
}
