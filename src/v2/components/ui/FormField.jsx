export default function FormField({
  label,
  error,
  hint,
  id,
  className = '',
  ...inputProps
}) {
  const fieldId = id || `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;
  const describedBy = [
    error ? errorId : null,
    hint ? hintId : null,
  ].filter(Boolean).join(' ') || undefined;

  return (
    <label className={['v2-form-field', className].filter(Boolean).join(' ')} htmlFor={fieldId}>
      <span>{label}</span>
      <input
        {...inputProps}
        id={fieldId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
      {error && <small className="v2-field-error" id={errorId}>{error}</small>}
      {!error && hint && <small className="v2-field-hint" id={hintId}>{hint}</small>}
    </label>
  );
}
