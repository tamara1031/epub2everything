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

export const ImageGallery: FunctionalComponent<Props> = ({ images }) => {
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
            <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-1.5 p-3 bg-zinc-50/30">
                {images.map((img, idx) => (
                    <div
                        key={idx}
                        className="group relative aspect-square rounded-lg overflow-hidden bg-white shadow-sm border border-zinc-100 cursor-pointer hover:border-zinc-300 transition-all"
                        onClick={() => setSelectedImage(img)}
                    >
                        <img
                            src={img.data}
                            alt={img.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                        />
                        {/* Hover overlay */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-zinc-900/40 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                            <button
                                onClick={(e) => downloadImage(img, e)}
                                className="p-2 bg-white rounded-xl shadow-lg hover:scale-110 transition-transform"
                                title={`Download ${img.name}`}
                            >
                                <svg className="w-4 h-4 text-zinc-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Modal */}
            {selectedImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/90 backdrop-blur-sm p-4"
                    onClick={closeModal}
                >
                    <div
                        className="relative max-w-4xl max-h-[90vh] bg-white rounded-3xl overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-3 sm:p-5 border-b border-zinc-50">
                            <span className="text-xs sm:text-sm font-semibold text-zinc-900 truncate pr-4 sm:pr-10">
                                {selectedImage.name}
                            </span>
                            <div className="flex items-center gap-1.5 sm:gap-2">
                                <button
                                    onClick={() => downloadImage(selectedImage)}
                                    className="flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-zinc-900 text-white text-[10px] sm:text-xs font-bold rounded-xl transition-all hover:bg-zinc-800"
                                >
                                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    <span className="hidden sm:inline">Download</span>
                                </button>
                                <button
                                    onClick={closeModal}
                                    className="p-2 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition-all"
                                >
                                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        {/* Image */}
                        <div className="p-2 flex items-center justify-center bg-zinc-50/50">
                            <img
                                src={selectedImage.data}
                                alt={selectedImage.name}
                                className="max-w-full max-h-[70vh] object-contain rounded-2xl shadow-sm"
                            />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
