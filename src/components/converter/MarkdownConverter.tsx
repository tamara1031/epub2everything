import { type FunctionalComponent } from 'preact';
import { useMemo } from 'preact/hooks';
import { ConverterTabBase, type OptionConfig } from './ConverterTabBase';
import { MarkdownConverter as MarkdownConverterStrategy } from '../../lib/strategies/markdown';

const options: OptionConfig[] = [
    {
        id: "extractImages",
        label: "Extract Images",
        description: "Images will be exported as separate files in a ZIP archive",
    },
    {
        id: "skipLinks",
        label: "Remove Links",
        description: "Simplify the text by removing all hyperlinks",
        defaultValue: true,
    },
];

const MarkdownIcon = () => (
    <svg
        className="w-8 h-8 text-indigo-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
    >
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10l4 4v12a2 2 0 01-2 2z"
        />
        <path
            d="M14 3v5h5"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

export const MarkdownConverter: FunctionalComponent = () => {
    const converter = useMemo(() => new MarkdownConverterStrategy(), []);

    return (
        <ConverterTabBase
            mode="md"
            color="indigo"
            title="Markdown Converter"
            subtitle="Convert EPUB to LLM-ready Markdown"
            options={options}
            converter={converter}
        >
            <MarkdownIcon />
        </ConverterTabBase>
    );
};
