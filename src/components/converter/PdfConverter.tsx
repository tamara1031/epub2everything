import { type FunctionalComponent } from 'preact';
import { useMemo } from 'preact/hooks';
import { ConverterTabBase, type OptionConfig } from './ConverterTabBase';
import { PdfConverter as PdfConverterStrategy } from '../../lib/strategies/pdf';

const options: OptionConfig[] = [
    {
        id: "removeImages",
        label: "Remove Images",
        description: "Reduce file size and simplify layout by excluding all images",
    },
    {
        id: "skipLinks",
        label: "Remove Links",
        description: "Simplify the text by removing all hyperlinks",
        defaultValue: true,
    },
];

const PdfIcon = () => (
    <svg
        className="w-8 h-8 text-emerald-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
    >
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
    </svg>
);

export const PdfConverter: FunctionalComponent = () => {
    const converter = useMemo(() => new PdfConverterStrategy(), []);

    return (
        <ConverterTabBase
            mode="pdf"
            color="emerald"
            title="PDF Document"
            subtitle="Generate high-quality PDF for printing"
            options={options}
            converter={converter}
        >
            <PdfIcon />
        </ConverterTabBase>
    );
};
