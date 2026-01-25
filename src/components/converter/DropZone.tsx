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
    const colorClasses = {
        indigo: "hover:border-indigo-400 bg-white hover:bg-indigo-50/30 text-indigo-600 bg-indigo-50",
        blue: "hover:border-blue-400 bg-white hover:bg-blue-50/30 text-blue-600 bg-blue-50",
        emerald: "hover:border-emerald-400 bg-white hover:bg-emerald-50/30 text-emerald-600 bg-emerald-50",
        amber: "hover:border-amber-400 bg-white hover:bg-amber-50/30 text-amber-600 bg-amber-50",
    } as Record<string, string>;

    const c = (colorClasses[color] || colorClasses.indigo).split(" ");

    const handleDrop = (e: DragEvent) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).classList.remove("border-indigo-400", "bg-indigo-50/50"); // Simplification: generic active state
        if (e.dataTransfer?.files) {
            onFilesDropped(Array.from(e.dataTransfer.files));
        }
    };

    const handleDragOver = (e: DragEvent) => {
        e.preventDefault();
        // Add active class logic if needed, strictly we need state or ref manipulation for classList
        // reusing the logic from Astro component which added specific classes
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
            className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center transition-all duration-300 cursor-pointer relative group border-zinc-200 block ${c[0]} ${c[1]} ${c[2]}`}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
        >
            <input
                type="file"
                accept={accept}
                multiple={multiple}
                className="hidden"
                onChange={handleChange}
            />
            <div className="space-y-3 pointer-events-none">
                <div className={`w-12 h-12 mx-auto rounded-xl flex items-center justify-center transition-all ${c[4]} group-hover:bg-opacity-100 group-hover:rotate-3 shadow-sm`}>
                    {children}
                </div>
                <div>
                    <p className="text-lg font-black text-zinc-900 tracking-tight">
                        {title}
                    </p>
                    <p className="text-sm text-zinc-400 mt-1 font-medium">
                        {subtitle}
                    </p>
                </div>
            </div>
        </label>
    );
};
