/**
 * Numeric form controls for the assumptions editor. Values are stored in
 * model units (fractions, dollars) and displayed scaled (percent, $M).
 */

interface NumBoxProps {
  value: number;
  onChange: (v: number) => void;
  /** display = value x scale (e.g. 100 for percents, 1e-6 for $M) */
  scale?: number;
  step?: number;
  min?: number;
  max?: number;
  digits?: number;
  width?: number;
  ariaLabel?: string;
}

export function NumBox({
  value,
  onChange,
  scale = 1,
  step = 1,
  min,
  max,
  digits = 2,
  width = 88,
  ariaLabel,
}: NumBoxProps) {
  const shown = +(value * scale).toFixed(digits);
  return (
    <input
      className="num-box"
      style={{ width }}
      type="number"
      value={shown}
      step={step}
      min={min}
      max={max}
      aria-label={ariaLabel}
      onChange={(e) => {
        const n = e.target.valueAsNumber;
        if (!Number.isNaN(n)) onChange(n / scale);
      }}
    />
  );
}

interface FieldProps extends NumBoxProps {
  label: string;
  suffix?: string;
}

export function Field({ label, suffix, ...box }: FieldProps) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="field-input">
        <NumBox {...box} ariaLabel={label} />
        {suffix && <span className="field-suffix">{suffix}</span>}
      </span>
    </label>
  );
}

export function PctField(props: Omit<FieldProps, 'scale' | 'suffix'>) {
  return <Field {...props} scale={100} suffix="%" step={props.step ?? 0.1} />;
}
