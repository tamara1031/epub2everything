import { type FunctionalComponent } from 'preact';

interface Props {
    id: string;
    label: string;
    description: string;
    checked?: boolean;
    color: string;
    onChange: (checked: boolean) => void;
}

export const OptionCard: FunctionalComponent<Props> = ({ id, label, description, checked, color, onChange }) => {
    return (
        <label className="flex items-start gap-3 p-4 rounded-2xl border border-zinc-100 bg-white hover:border-zinc-200 cursor-pointer transition-all group select-none">
            <div className={`relative flex items-center justify-center w-5 h-5 mt-0.5 rounded-md border-2 transition-all duration-200 ${checked ? `bg-${color}-500 border-${color}-500` : `border-zinc-300 group-hover:border-${color}-400`}`}>
                <input
                    type="checkbox"
                    id={id}
                    className="absolute opacity-0 w-full h-full cursor-pointer"
                    checked={checked}
                    onChange={(e) => onChange(e.currentTarget.checked)}
                />
                <svg className={`w-3.5 h-3.5 text-white transition-transform duration-200 ${checked ? 'scale-100' : 'scale-0'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                </svg>
            </div>
            <div className="flex-1">
                <div className="font-bold text-sm text-zinc-900 leading-tight mb-1">{label}</div>
                <div className="text-xs text-zinc-400 leading-relaxed font-medium">{description}</div>
            </div>
        </label>
    );
};
