import { useEffect, useState } from 'react';

/**
 * A text field saved when you leave it or press Enter, not per keystroke (each save makes other
 * pages and the background act on it). `clean` tidies what was typed; an unchanged value isn't saved.
 */
export function DraftInput(props: {
  label: string;
  value: string;
  onSave(v: string): void;
  clean?(v: string): string;
  placeholder?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(props.value);
  useEffect(() => setDraft(props.value), [props.value]);
  const save = () => {
    const v = (props.clean ?? ((s) => s.trim()))(draft);
    if (v !== props.value) props.onSave(v);
    else setDraft(v);
  };
  return (
    <input
      aria-label={props.label}
      placeholder={props.placeholder}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => e.key === 'Enter' && save()}
      className={props.className}
    />
  );
}
