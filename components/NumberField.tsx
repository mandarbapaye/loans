"use client";

interface Props {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
  prefix?: string;
  help?: string;
}

export function NumberField({
  label,
  value,
  onChange,
  step,
  min,
  max,
  suffix,
  prefix,
  help,
}: Props) {
  return (
    <div className="flex flex-col gap-1">
      <label className="label">{label}</label>
      <div className="flex items-center gap-2">
        {prefix && <span className="text-slate-500 text-sm">{prefix}</span>}
        <input
          type="number"
          className="input"
          value={
            Number.isFinite(value)
              ? // Round to mitigate float-multiplication artifacts (e.g. 6.95999999) without
                // losing precision: 6 decimal places is more than enough for currency or %.
                Number(value.toFixed(6))
              : 0
          }
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            onChange(Number.isFinite(n) ? n : 0);
          }}
          step={step}
          min={min}
          max={max}
        />
        {suffix && <span className="text-slate-500 text-sm">{suffix}</span>}
      </div>
      {help && <p className="text-xs text-slate-500">{help}</p>}
    </div>
  );
}
