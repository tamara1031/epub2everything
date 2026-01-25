import { type FunctionalComponent } from 'preact';
import { useState } from 'preact/hooks';

interface ImageItem {
    name: string;
    data: string; // base64 data URL
}

interface Props {
    images: ImageItem[];
    color?: string;
}

export const ImageGallery: FunctionalComponent<Props> = ({ images, color = 'amber' }) => {
    const colorMap: Record<string, { text: string; bg: string; bgHover: string }> = {
        indigo: { text: 'text-indigo-600', bg: 'bg-indigo-500', bgHover: 'hover:bg-indigo-600' },
        blue: { text: 'text-blue-600', bg: 'bg-blue-500', bgHover: 'hover:bg-blue-600' },
        emerald: { text: 'text-emerald-600', bg: 'bg-emerald-500', bgHover: 'hover:bg-emerald-600' },
        amber: { text: 'text-amber-600', bg: 'bg-amber-500', bgHover: 'hover:bg-amber-600' },
    };
    const c = colorMap[color] || colorMap.amber;

    const [selectedImage, setSelectedImage] = useState<ImageItem | null>(null);

    const downloadImage = (img: ImageItem, e?: Event) => {
        e?.stopPropagation();
        const link = document.createElement('a');
        link.href = img.data;
        link.download = img.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const closeModal = () => setSelectedImage(null);

    return (
        <>
            {/* Image Grid */}
            <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-1.5 p-3 bg-zinc-50/50">
                {images.map((img, idx) => (
                    <div
                        key={idx}
                        className="group relative aspect-square rounded-lg overflow-hidden bg-white shadow-sm border border-zinc-100 cursor-pointer hover:shadow-md hover:border-amber-200 transition-all"
                        onClick={() => setSelectedImage(img)}
                    >
                        <img
                            src={img.data}
                            alt={img.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                        />
                        {/* Hover overlay */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <button
                                onClick={(e) => downloadImage(img, e)}
                                className="p-2 bg-white rounded-full shadow-lg hover:scale-110 transition-transform"
                                title={`Download ${img.name}`}
                            >
                                <svg className={`w-4 h-4 ${c.text}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>
                        </div>
                        {/* File name tooltip */}
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <p className="text-[9px] text-white truncate font-medium">{img.name}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Modal */}
            {selectedImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
                    onClick={closeModal}
                >
                    <div
                        className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-zinc-100">
                            <span className="text-sm font-bold text-zinc-700 truncate max-w-[200px]">
                                {selectedImage.name}
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => downloadImage(selectedImage)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 ${c.bg} ${c.bgHover} text-white text-xs font-bold rounded-lg transition-colors`}
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    Download
                                </button>
                                <button
                                    onClick={closeModal}
                                    className="p-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        {/* Image */}
                        <div className="p-4 flex items-center justify-center bg-zinc-50">
                            <img
                                src={selectedImage.data}
                                alt={selectedImage.name}
                                className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-lg"
                            />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
