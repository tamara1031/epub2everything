import { type FunctionalComponent } from 'preact';
import { ConversionContext, type FileItem, type UploaderMode, filesStore } from '../../lib/stores/store';
import JSZip from 'jszip';
import { ImageGallery } from './ImageGallery';

interface Props {
    item: FileItem;
    mode: UploaderMode;
    color: string;
}

export const FileRow: FunctionalComponent<Props> = ({ item, mode, color }) => {
    const progressColors: Record<string, string> = {
        indigo: 'bg-indigo-500',
        blue: 'bg-blue-500',
        emerald: 'bg-emerald-500',
        amber: 'bg-amber-500',
    };
    const progressColor = progressColors[color] || progressColors.indigo;

    const isComplete = item.status === 'complete';
    const isError = item.status === 'error';
    const isProcessing = item.status === 'converting' || item.status === 'parsing';

    const handleRemove = () => {
        ConversionContext.removeFile(mode, item.id);
    };

    const handleAction = async () => {
        if (!item.result) return;

        if (mode === 'pdf') {
            const win = window.open("", "_blank");
            if (win) {
                win.document.write(item.result);
                win.document.close();
                win.onload = () => win.print();
            }
            return;
        }

        if (mode === 'gallery' && Array.isArray(item.result)) {
            const zip = new JSZip();
            item.result.forEach((img: any) =>
                zip.file(img.name, img.data.split(",")[1], {
                    base64: true,
                }),
            );
            const blob = await zip.generateAsync({ type: "blob" });
            download(blob, `${item.file.name.replace(/\.epub$/i, "")}_gallery.zip`);
            return;
        }

        const blob = item.result instanceof Blob
            ? item.result
            : new Blob([item.result], { type: "text/markdown" });

        download(blob, `${item.file.name.replace(/\.epub$/i, "")}.${item.extension || "md"}`);
    };

    const download = (blob: Blob, name: string) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="p-3 flex flex-col gap-3 transition-all hover:bg-zinc-50/50">
            <div className="flex items-center gap-3">
                {/* Icon */}
                <div className="flex-shrink-0">
                    {item.cover ? (
                        <img src={item.cover} className="w-10 h-14 object-cover rounded shadow-sm" />
                    ) : (
                        <div className={`w-10 h-10 rounded-lg ${isComplete ? "bg-emerald-50 text-emerald-600" : "bg-zinc-100 text-zinc-400"} flex items-center justify-center`}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex justify-between mb-1">
                        <span className="text-sm font-semibold text-zinc-900 truncate pr-2">
                            {item.file.name}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400">
                            {item.tokenCount ? `~${Math.ceil(item.tokenCount / 1000)}k` : ""}
                        </span>
                    </div>
                    <div className="flex flex-col gap-1">
                        {isProcessing && (
                            <div className="w-full h-1 bg-zinc-100 rounded-full overflow-hidden">
                                <div
                                    className={`h-full ${progressColor} transition-all duration-300`}
                                    style={{ width: `${item.progress}%` }}
                                />
                            </div>
                        )}
                        <span className={`text-[10px] uppercase font-bold tracking-tight ${isError ? "text-rose-500" : isComplete ? "text-emerald-500" : "text-zinc-400"}`}>
                            {item.progressText}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {isComplete && (
                        <button
                            onClick={handleAction}
                            className={`p-2 rounded-lg transition-all ${mode === 'pdf' ? 'text-emerald-600' :
                                mode === 'gallery' ? 'text-amber-600' :
                                    'text-indigo-600'
                                } hover:bg-zinc-100`}
                            title="Download"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    )}
                    <button
                        onClick={handleRemove}
                        className="p-2 text-zinc-300 hover:text-rose-500 rounded-lg transition-all"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* TODO: Better way to handle this */}
            {/* Gallery Preview */}
            {mode === 'gallery' && isComplete && Array.isArray(item.result) && item.result.length > 0 && (
                <ImageGallery images={item.result} color={color} />
            )}
        </div>
    );
};
