import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';

/** Multi-select toggle: on = deep green / off-white, off = white with line-strong border. */
export function Chip({ on, onToggle, children, size = 'md' }: { on: boolean; onToggle: () => void; children: ReactNode; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      className={`min-h-[44px] rounded-full border font-semibold transition-colors ${
        size === 'sm' ? 'px-3 text-[13px]' : 'px-4 text-sm'
      } ${on ? 'border-ink bg-ink text-offwhite' : 'border-line-strong bg-surface text-ink hover:border-ink'}`}
    >
      {children}
    </button>
  );
}

export function ChipGroup({ label, options, value, onChange, size }: {
  label: string; options: readonly string[]; value: string[]; onChange: (v: string[]) => void; size?: 'sm' | 'md';
}) {
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2.5">
      <div className="text-sm font-semibold">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip key={o} on={value.includes(o)} onToggle={() => toggle(o)} size={size}>{o}</Chip>
        ))}
      </div>
    </div>
  );
}

/**
 * Chips from a list, plus an "Other" field to type a value that is not in it.
 * Typed values show as selected chips; clicking one removes it. suggestions feeds the field's autocomplete.
 */
export function ChipPicker({ label, options, value, onChange, otherLabel = 'Other', placeholder = 'Type it and press Enter', suggestions }: {
  label: string; options: readonly string[]; value: string[]; onChange: (v: string[]) => void;
  otherLabel?: string; placeholder?: string; suggestions?: readonly string[];
}) {
  const id = useId();
  const [text, setText] = useState('');
  const extra = value.filter((v) => !options.includes(v));
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  const add = () => {
    const t = text.trim().replace(/\s+/g, ' ').slice(0, 60);
    if (t.length < 2) return;
    // Reuse the list's spelling when the typed value matches an option or a suggestion.
    const known = [...options, ...(suggestions ?? [])].find((o) => o.toLowerCase() === t.toLowerCase()) ?? t;
    if (!value.some((v) => v.toLowerCase() === known.toLowerCase())) onChange([...value, known]);
    setText('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); add(); }
  };
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2.5">
      <div className="text-sm font-semibold">{label}</div>
      <div className="flex flex-wrap gap-2">
        {[...options, ...extra].map((o) => (
          <Chip key={o} on={value.includes(o)} onToggle={() => toggle(o)}>{o}</Chip>
        ))}
      </div>
      <div className="flex max-w-[420px] gap-2">
        <input id={`${id}-other`} aria-label={`${label}: ${otherLabel.toLowerCase()}`} className="field min-w-0 flex-1 text-[15px]"
          placeholder={`${otherLabel}: ${placeholder.charAt(0).toLowerCase()}${placeholder.slice(1)}`} maxLength={60}
          list={suggestions ? `${id}-list` : undefined} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} />
        <button type="button" className="btn-small" onClick={add} disabled={text.trim().length < 2}>Add</button>
        {suggestions && (
          <datalist id={`${id}-list`}>
            {suggestions.filter((s) => !value.includes(s)).map((s) => <option key={s} value={s} />)}
          </datalist>
        )}
      </div>
    </div>
  );
}
