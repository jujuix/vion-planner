export default function Button({
  children,
  variant = 'secondary',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const classes = ['v2-button', `v2-button-${variant}`, className].filter(Boolean).join(' ');

  return (
    <button
      {...props}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && <span className="v2-button-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
