import { type FunctionalComponent } from 'preact';
import { useMemo } from 'preact/hooks';
import { ConverterTabBase, type OptionConfig } from './ConverterTabBase';
import { DocxConverter as DocxConverterStrategy } from '../../lib/strategies/docx';

const options: OptionConfig[] = [
    {
        id: "removeImages",
        label: "Remove Images",
        description: "Reduce file size by excluding all images",
    },
    {
        id: "skipLinks",
        label: "Remove Links",
        description: "Simplify the text by removing all hyperlinks",
        defaultValue: true,
    },
];

const DocxIcon = () => (
    <svg
        className="w-8 h-8 text-blue-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
    >
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
    </svg>
);

export const DocxConverter: FunctionalComponent = () => {
    const converter = useMemo(() => new DocxConverterStrategy(), []);

    return (
        <ConverterTabBase
            mode="docx"
            color="blue"
            title="Word Document (DOCX)"
            subtitle="Convert EPUB to editable Word files"
            options={options}
            converter={converter}
        >
            <DocxIcon />
        </ConverterTabBase>
    );
};
