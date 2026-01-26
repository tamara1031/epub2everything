import { type FunctionalComponent } from 'preact';

interface Props {
    id: string;
    label: string;
    description: string;
    checked?: boolean;
    color: string;
    onChange: (checked: boolean) => void;
}

export const OptionCard: FunctionalComponent<Props> = ({ id, label, description, checked, onChange }) => {
    return (
        <label className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-zinc-100 bg-white hover:border-zinc-300 cursor-pointer transition-all group select-none flex-1 min-w-0">
            <div className={`relative flex items-center justify-center w-5 h-5 mt-0.5 rounded border transition-all duration-200 flex-shrink-0 ${checked ? 'bg-zinc-900 border-zinc-900' : 'border-zinc-200 group-hover:border-zinc-400'}`}>
                <input
                    type="checkbox"
                    id={id}
                    className="absolute opacity-0 w-full h-full cursor-pointer z-10"
                    checked={checked}
                    onChange={(e) => onChange(e.currentTarget.checked)}
                />
                {checked && (
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" />
                    </svg>
                )}
            </div>
            <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-zinc-900 leading-tight mb-1">{label}</div>
                <div className="text-xs text-zinc-400 leading-normal font-normal line-clamp-2">{description}</div>
            </div>
        </label>
    );
};
