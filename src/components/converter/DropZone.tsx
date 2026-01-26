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
            className="group relative block w-full rounded-[2rem] border-2 border-dashed border-zinc-200 bg-white/50 p-8 sm:p-12 text-center transition-all duration-500 hover:border-zinc-400 hover:bg-white hover:shadow-2xl hover:shadow-zinc-200/50 cursor-pointer overflow-hidden"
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

            {/* Background Decoration */}
            <div className="absolute inset-0 bg-gradient-to-br from-zinc-50/50 via-transparent to-zinc-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

            <div className="relative space-y-6 pointer-events-none">
                <div className="w-16 h-16 mx-auto relative">
                    <div className="absolute inset-0 bg-zinc-900/5 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-500" />
                    <div className="relative w-full h-full rounded-2xl bg-white border border-zinc-100 flex items-center justify-center shadow-sm transition-all duration-500 group-hover:scale-110 group-hover:-translate-y-1">
                        {children}
                    </div>
                </div>

                <div className="max-w-xs mx-auto space-y-2">
                    <p className="text-xl font-bold text-zinc-900 tracking-tight">
                        {title}
                    </p>
                    <p className="text-sm text-zinc-400 font-medium leading-relaxed">
                        Drag and drop your files here, or <span className="text-zinc-900 font-bold decoration-zinc-300 underline underline-offset-4 decoration-2">browse</span>
                    </p>
                </div>

                <div className="pt-2 px-4 py-1.5 bg-zinc-50 rounded-full inline-flex items-center gap-2 border border-zinc-100 group-hover:bg-zinc-900 group-hover:text-white group-hover:border-zinc-900 transition-all duration-300">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                    </svg>
                    <span className="text-[11px] font-bold uppercase tracking-wider">Add EPUB Files</span>
                </div>
            </div>
        </label>
    );
};
