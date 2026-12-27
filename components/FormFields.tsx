type FieldProps = { id: string; label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean };

export function Field({ id, label, value, onChange, type = 'text', placeholder, required }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} />
    </div>
  );
}

type RowSectionProps<T> = {
  id: string; title: string; add: string; remove: string; rows: T[]; onChange: (rows: T[]) => void;
  fields: { key: keyof T & string; label: string; placeholder?: string; multiline?: boolean }[];
};

/** A form panel holding a list of entries (education, jobs, languages, certificates). */
export function RowSection<T extends Record<string, string>>({ id, title, add, remove, rows, onChange, fields }: RowSectionProps<T>) {
  const set = (i: number, key: string, v: string) => onChange(rows.map((row, j) => (j === i ? { ...row, [key]: v } : row)));
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, ''])) as T;
  return (
    <section className="panel" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {rows.map((row, i) => (
        <fieldset key={i} className="row-block">
          <legend className="sr-only">{`${title} ${i + 1}`}</legend>
          <div className="grid-3">
            {fields.filter((f) => !f.multiline).map((f) => (
              <Field key={f.key} id={`${id}-${f.key}-${i}`} label={f.label} value={row[f.key]} placeholder={f.placeholder} onChange={(v) => set(i, f.key, v)} />
            ))}
          </div>
          {fields.filter((f) => f.multiline).map((f) => (
            <div className="field" key={f.key}>
              <label htmlFor={`${id}-${f.key}-${i}`}>{f.label}</label>
              <textarea id={`${id}-${f.key}-${i}`} value={row[f.key]} onChange={(e) => set(i, f.key, e.target.value)} />
            </div>
          ))}
          <button type="button" className="btn btn-text" onClick={() => onChange(rows.filter((_, j) => j !== i))}>{remove}</button>
        </fieldset>
      ))}
      <button type="button" className="btn btn-outlined" onClick={() => onChange([...rows, blank()])}>{add}</button>
    </section>
  );
}
