import { type FunctionalComponent } from 'preact';

interface Props {
    id: string;
    label: string;
    description: string;
    checked?: boolean;
    color: string;
    onChange: (checked: boolean) => void;
}

const colorClasses: Record<string, { checked: string; hover: string }> = {
    indigo: { checked: 'bg-indigo-500 border-indigo-500', hover: 'group-hover:border-indigo-400' },
    blue: { checked: 'bg-blue-500 border-blue-500', hover: 'group-hover:border-blue-400' },
    emerald: { checked: 'bg-emerald-500 border-emerald-500', hover: 'group-hover:border-emerald-400' },
    amber: { checked: 'bg-amber-500 border-amber-500', hover: 'group-hover:border-amber-400' },
};

export const OptionCard: FunctionalComponent<Props> = ({ id, label, description, checked, color, onChange }) => {
    const colors = colorClasses[color] || colorClasses.indigo;

    return (
        <label className="flex items-start gap-3 p-3 rounded-xl border border-zinc-100 bg-white hover:border-zinc-200 cursor-pointer transition-all group select-none flex-1 min-w-[140px]">
            <div className={`relative flex items-center justify-center w-5 h-5 mt-0.5 rounded-md border-2 transition-all duration-200 flex-shrink-0 ${checked ? colors.checked : `border-zinc-300 ${colors.hover}`}`}>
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
                <div className="font-bold text-[13px] text-zinc-900 leading-tight mb-0.5">{label}</div>
                <div className="text-[11px] text-zinc-400 leading-tight font-medium line-clamp-2">{description}</div>
            </div>
        </label>
    );
};
