import { useId, useState, type KeyboardEvent } from 'react';
import { Close } from './icons';

const OTHER = '__other__';

/**
 * Multi-select as a dropdown: pick a value to add it, remove it with ×. The last option, "Other", opens a field
 * to type a value that is not in the list. common: shown first, in its own group (e.g. the most used languages).
 */
export function DropdownPicker({ label, options, common, value, onChange, addLabel }: {
  label: string; options: readonly string[]; common?: readonly string[]; value: string[]; onChange: (v: string[]) => void; addLabel: string;
}) {
  const id = useId();
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const known = [...(common ?? []), ...options];
  const addValue = (raw: string) => {
    const t = raw.trim().replace(/\s+/g, ' ').slice(0, 60);
    if (t.length < 2) return;
    // Reuse the list's spelling when a typed value is already in it.
    const v = known.find((o) => o.toLowerCase() === t.toLowerCase()) ?? t;
    if (!value.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...value, v]);
  };
  const addTyped = () => { addValue(text); setText(''); setTyping(false); };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); addTyped(); }
    if (e.key === 'Escape') { setText(''); setTyping(false); }
  };
  const left = (list: readonly string[]) => list.filter((o) => !value.includes(o));
  const rest = left(options).filter((o) => !(common ?? []).includes(o));

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col gap-2.5">
      <label id={`${id}-label`} htmlFor={`${id}-select`} className="text-sm font-semibold">{label}</label>
      {value.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {value.map((v) => (
            <li key={v} className="flex min-h-[40px] items-center gap-1 rounded-full bg-ink py-1 pl-4 pr-1.5 text-sm font-semibold text-offwhite">
              {v}
              <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))}
                className="flex size-8 items-center justify-center rounded-full text-offwhite hover:bg-white/15"><Close size={14} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex max-w-[460px] flex-col gap-2">
        <select id={`${id}-select`} className="field text-[15px]" value=""
          onChange={(e) => { const v = e.target.value; if (v === OTHER) setTyping(true); else if (v) addValue(v); }}>
          <option value="">{addLabel}</option>
          {common && left(common).length > 0 ? (
            <>
              <optgroup label="Most common">{left(common).map((o) => <option key={o} value={o}>{o}</option>)}</optgroup>
              <optgroup label="All">{rest.map((o) => <option key={o} value={o}>{o}</option>)}</optgroup>
            </>
          ) : rest.map((o) => <option key={o} value={o}>{o}</option>)}
          <option value={OTHER}>Other (type it)</option>
        </select>
        {typing && (
          <div className="flex gap-2">
            <input aria-label={`${label}: other`} autoFocus className="field min-w-0 flex-1 text-[15px]" maxLength={60}
              placeholder="Type it, then press Enter" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} />
            <button type="button" className="btn-small" onClick={addTyped} disabled={text.trim().length < 2}>Add</button>
          </div>
        )}
      </div>
    </div>
  );
}
