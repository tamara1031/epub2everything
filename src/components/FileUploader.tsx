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
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Drop Zone */}
            <div
                className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200 cursor-pointer relative group
                ${globalStatus === 'processing'
                        ? 'bg-zinc-50 border-zinc-200 cursor-not-allowed opacity-75'
                        : 'bg-white hover:bg-zinc-50 border-zinc-300 hover:border-indigo-400'}`}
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
                <div className="space-y-4 pointer-events-none">
                    <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center transition-colors ${globalStatus === 'processing' ? 'bg-zinc-100' : 'bg-indigo-50 group-hover:bg-indigo-100'}`}>
                        <svg className={`w-8 h-8 transition-colors ${globalStatus === 'processing' ? 'text-zinc-400' : 'text-indigo-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-lg font-semibold text-zinc-900">
                            Drop EPUB files here
                        </p>
                        <p className="text-sm text-zinc-500 mt-1">or click to browse from your computer</p>
                    </div>
                </div>
            </div>

            {/* Options Panel */}
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Processing Settings</h3>
                    <div className="flex flex-wrap gap-6">
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <div className="relative flex items-center">
                                <input
                                    type="checkbox"
                                    checked={options.removeImages}
                                    onChange={e => setOptions({ ...options, removeImages: e.target.checked })}
                                    className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-zinc-300 transition-all checked:border-indigo-600 checked:bg-indigo-600 hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                                <svg className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100 w-3.5 h-3.5" viewBox="0 0 14 14" fill="none">
                                    <path d="M11.6666 3.5L5.24992 9.91667L2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>
                            <span className="text-sm text-zinc-600 group-hover:text-zinc-900 transition-colors">Remove Images</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <div className="relative flex items-center">
                                <input
                                    type="checkbox"
                                    checked={options.skipLinks}
                                    onChange={e => setOptions({ ...options, skipLinks: e.target.checked })}
                                    className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-zinc-300 transition-all checked:border-indigo-600 checked:bg-indigo-600 hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                                <svg className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100 w-3.5 h-3.5" viewBox="0 0 14 14" fill="none">
                                    <path d="M11.6666 3.5L5.24992 9.91667L2.33325 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>
                            <span className="text-sm text-zinc-600 group-hover:text-zinc-900 transition-colors">Remove Links</span>
                        </label>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Output Format</h3>
                    <div className="flex gap-4">
                        {[
                            { value: 'markdown', label: 'Markdown', icon: 'M' },
                            { value: 'docx', label: 'DOCX', icon: 'W' }
                        ].map((fmt) => (
                            <label key={fmt.value} className={`
                                flex-1 relative flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-200
                                ${outputFormat === fmt.value
                                    ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                                    : 'bg-white border-zinc-200 hover:border-zinc-300'
                                }
                                ${globalStatus === 'processing' ? 'opacity-50 pointer-events-none' : ''}
                            `}>
                                <input
                                    type="radio"
                                    name="format"
                                    className="hidden"
                                    checked={outputFormat === fmt.value}
                                    onChange={() => setOutputFormat(fmt.value as any)}
                                />
                                <div className={`
                                    w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm
                                    ${outputFormat === fmt.value ? 'bg-indigo-600 text-white' : 'bg-zinc-100 text-zinc-500'}
                                `}>
                                    {fmt.icon}
                                </div>
                                <span className={`text-sm font-medium ${outputFormat === fmt.value ? 'text-indigo-900' : 'text-zinc-600'}`}>
                                    {fmt.label}
                                </span>
                                {outputFormat === fmt.value && (
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-indigo-500"></div>
                                )}
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            {/* File List */}
            {files.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 overflow-hidden">
                    <div className="px-6 py-4 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
                        <div className="flex items-center gap-2">
                            <div className="bg-zinc-900 text-white text-xs font-bold px-2 py-0.5 rounded-full">{files.length}</div>
                            <h2 className="text-sm font-semibold text-zinc-700">Selected Files</h2>
                        </div>
                        <div className="flex items-center gap-4">
                            {totalTypingTokens > 0 && (
                                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100">
                                    Total: ~{formatTokens(totalTypingTokens)} tokens
                                </span>
                            )}
                            <button
                                onClick={clearAll}
                                disabled={globalStatus === 'processing'}
                                className="text-xs font-medium text-zinc-400 hover:text-rose-500 transition-colors disabled:opacity-50"
                            >
                                Clear All
                            </button>
                        </div>
                    </div>

                    <div className="divide-y divide-zinc-100">
                        {files.map(item => (
                            <div key={item.id} className="p-4 hover:bg-zinc-50 transition-colors relative group">
                                <div className="flex items-center gap-4">
                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${item.status === 'complete' ? 'bg-emerald-100 text-emerald-600' : 'bg-zinc-100 text-zinc-500'}`}>
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                        </svg>
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start mb-1">
                                            <h3 className="text-sm font-medium text-zinc-900 truncate pr-4">{item.file.name}</h3>
                                            {item.tokenCount && (
                                                <span className="text-xs font-mono text-zinc-400 shrink-0">
                                                    ~{formatTokens(item.tokenCount)}
                                                </span>
                                            )}
                                        </div>

                                        {/* Status & Progress */}
                                        <div className="flex items-center gap-2">
                                            {item.status === 'converting' || item.status === 'parsing' ? (
                                                <div className="flex-1 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                                                    <div className="h-full bg-indigo-500 rounded-full transition-all duration-300" style={{ width: `${item.progress}%` }} />
                                                </div>
                                            ) : null}
                                            <span className={`text-xs ${item.status === 'error' ? 'text-rose-500' :
                                                    item.status === 'complete' ? 'text-emerald-600' :
                                                        'text-zinc-500'
                                                }`}>
                                                {item.status === 'error' ? 'Failed' : item.progressText}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 pl-2">
                                        {item.status === 'complete' && (
                                            <button
                                                onClick={() => downloadItem(item)}
                                                className="p-2 text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                                title="Download"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                            </button>
                                        )}

                                        <button
                                            onClick={() => removeFile(item.id)}
                                            disabled={item.status === 'converting' || item.status === 'parsing'}
                                            className="p-2 text-zinc-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all disabled:opacity-0"
                                            title="Remove"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                    </div>
                                </div>
                                {item.error && <p className="text-xs text-rose-500 mt-2 bg-rose-50 p-2 rounded">{item.error}</p>}
                            </div>
                        ))}
                    </div>

                    <div className="p-4 bg-zinc-50 border-t border-zinc-100">
                        <button
                            onClick={startConversion}
                            disabled={globalStatus === 'processing' || files.every(f => f.status === 'complete')}
                            className="w-full bg-black hover:bg-zinc-800 disabled:bg-zinc-300 disabled:cursor-not-allowed text-white py-3.5 px-6 rounded-xl font-medium text-sm shadow-sm hover:shadow transition-all transform active:scale-[0.99] flex justify-center items-center gap-2"
                        >
                            {globalStatus === 'processing' ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Processing Files...
                                </>
                            ) : (
                                `Convert ${files.length} File${files.length !== 1 ? 's' : ''}`
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
