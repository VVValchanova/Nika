/* Toggle — an on/off switch (role="switch") with a knob that slides along a short thread. */
export function Toggle({ label, checked, onChange, name }: { label: string; checked: boolean; onChange: (value: boolean) => void; name?: string }) {
  return <label className="toggle">
    <input type="checkbox" role="switch" name={name} checked={checked} onChange={event => onChange(event.target.checked)}/>
    <span className="toggle-track" aria-hidden="true"><span className="toggle-knob"/></span>
    <span>{label}</span>
  </label>;
}
