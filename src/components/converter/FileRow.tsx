import { type FunctionalComponent } from 'preact';
import { ConversionContext, type FileItem, type UploaderMode } from '../../lib/stores/store';
import JSZip from 'jszip';
import { ImageGallery } from './ImageGallery';

interface Props {
    item: FileItem;
    mode: UploaderMode;
    color: string;
}

export const FileRow: FunctionalComponent<Props> = ({ item, mode }) => {
    const isComplete = item.status === 'complete';
    const isError = item.status === 'error';
    const isProcessing = item.status === 'converting' || item.status === 'parsing';

    const handleRemove = () => {
        ConversionContext.removeFile(item.id);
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
        <div className="p-3 sm:p-4 flex flex-col gap-3 sm:gap-4 transition-all hover:bg-zinc-50/30">
            <div className="flex items-center gap-3 sm:gap-4">
                {/* Icon */}
                <div className="flex-shrink-0">
                    {item.cover ? (
                        <img src={item.cover} className="w-10 h-14 object-cover rounded shadow-sm border border-zinc-100" />
                    ) : (
                        <div className={`w-10 h-10 rounded-xl ${isComplete ? "bg-zinc-50 text-zinc-900" : "bg-zinc-50 text-zinc-300"} flex items-center justify-center border border-zinc-100`}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-2">
                        <div className="flex flex-col min-w-0">
                            <span className="text-xs sm:text-sm font-semibold text-zinc-900 truncate">
                                {item.file.name}
                            </span>
                            <span className={`text-[10px] uppercase font-bold tracking-wider mt-1 ${isError ? "text-rose-500" : isComplete ? "text-zinc-400" : "text-zinc-400"}`}>
                                {item.progressText}
                            </span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-300 ml-2 flex-shrink-0">
                            {item.tokenCount ? `${Math.ceil(item.tokenCount / 1000)}k` : ""}
                        </span>
                    </div>

                    {isProcessing && (
                        <div className="w-full h-1 bg-zinc-50 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-zinc-900 transition-all duration-300"
                                style={{ width: `${item.progress}%` }}
                            />
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-1">
                    {isComplete && (
                        <button
                            onClick={handleAction}
                            className="p-2.5 rounded-xl text-zinc-900 hover:bg-zinc-100 transition-all"
                            title="Download"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    )}
                    <button
                        onClick={handleRemove}
                        className="p-2.5 text-zinc-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            </div>

            {mode === 'gallery' && isComplete && Array.isArray(item.result) && item.result.length > 0 && (
                <div className="pt-2 border-t border-zinc-50">
                    <ImageGallery images={item.result} color="zinc" />
                </div>
            )}
        </div>
    );
};
