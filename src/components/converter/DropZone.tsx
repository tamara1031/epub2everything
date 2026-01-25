import { type FunctionalComponent, type ComponentChildren } from 'preact';

interface Props {
    title: string;
    subtitle: string;
    accept?: string;
    multiple?: boolean;
    color: string;
    children?: ComponentChildren;
    onFilesDropped: (files: File[]) => void;
}

export const DropZone: FunctionalComponent<Props> = ({
    title,
    subtitle,
    accept = ".epub",
    multiple = true,
    color,
    children,
    onFilesDropped
}) => {
    const handleDrop = (e: DragEvent) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).classList.remove("border-zinc-900", "bg-zinc-50");
        if (e.dataTransfer?.files) {
            onFilesDropped(Array.from(e.dataTransfer.files));
        }
    };

    const handleDragOver = (e: DragEvent) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).classList.add("border-zinc-900", "bg-zinc-50");
    };

    const handleDragLeave = (e: DragEvent) => {
        (e.currentTarget as HTMLElement).classList.remove("border-zinc-900", "bg-zinc-50");
    };

    const handleChange = (e: Event) => {
        const input = e.target as HTMLInputElement;
        if (input.files) {
            onFilesDropped(Array.from(input.files));
            input.value = "";
        }
    };

    return (
        <label
            className="border-2 border-dashed border-zinc-100 rounded-3xl p-8 sm:p-14 text-center transition-all duration-300 cursor-pointer relative group bg-white hover:border-zinc-300 hover:bg-zinc-50/50 block"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <input
                type="file"
                accept={accept}
                multiple={multiple}
                className="hidden"
                onChange={handleChange}
            />
            <div className="space-y-4 pointer-events-none">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-zinc-50 flex items-center justify-center transition-all group-hover:scale-110 group-hover:rotate-2 group-hover:bg-white group-hover:shadow-sm">
                    {children}
                </div>
                <div className="max-w-xs mx-auto">
                    <p className="text-xl font-semibold text-zinc-900 tracking-tight">
                        {title}
                    </p>
                    <p className="text-sm text-zinc-400 mt-2 font-medium leading-relaxed">
                        {subtitle}
                    </p>
                </div>
            </div>
        </label>
    );
};
