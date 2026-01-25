import { type FunctionalComponent } from 'preact';
import { useMemo } from 'preact/hooks';
import { ConverterTabBase, type OptionConfig } from './ConverterTabBase';
import { GalleryExtractorService } from '../../lib/strategies/gallery';

const options: OptionConfig[] = [
    {
        id: "extractImages",
        label: "High Quality Extraction",
        description: "Maintains original image resolution and metadata",
        defaultValue: true,
    },
];

const GalleryIcon = () => (
    <svg
        className="w-8 h-8 text-amber-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
    >
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h14a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
    </svg>
);

export const GalleryExtractor: FunctionalComponent = () => {
    const converter = useMemo(() => new GalleryExtractorService(), []);

    return (
        <ConverterTabBase
            mode="gallery"
            color="amber"
            title="Image Extractor (Gallery)"
            subtitle="Extract all images from EPUB as a ZIP"
            options={options}
            converter={converter}
            isGalleryMode={true}
        >
            <GalleryIcon />
        </ConverterTabBase>
    );
};
