const MIN_WIDGET_HEIGHT = 250;

export default function WidgetShell({
  widget,
  isEditing,
  onRemove,
  size,
  onSizeChange,
  children,
}) {
  const columns = size?.columns || 1;
  const height = size?.height ? Math.max(MIN_WIDGET_HEIGHT, size.height) : null;

  return (
    <article
      className={`v2-widget v2-${widget.tone}`}
      style={{
        '--widget-columns': columns,
        ...(height ? { height: `${height}px` } : {}),
      }}
    >
      <div className="v2-widget-header">
        <span className="v2-widget-icon">{widget.icon}</span>
        <div>
          <h2>{widget.title}</h2>
          <p>{widget.description}</p>
        </div>
        {isEditing && (
          <div className="v2-widget-tools">
            <button type="button" className="v2-remove" onClick={onRemove} aria-label={`${widget.title} widgetını kaldır`}>
              ×
            </button>
          </div>
        )}
      </div>
      {isEditing && onSizeChange && (
        <div className="v2-widget-size-tools" aria-label={`${widget.title} boyutu`}>
          <button type="button" onClick={() => onSizeChange({ columns: Math.max(1, columns - 1) })} aria-label="Widget genişliğini azalt">−</button>
          <span>{columns}× · {height ? `${height}px` : 'Oto'}</span>
          <button type="button" onClick={() => onSizeChange({ columns: Math.min(3, columns + 1) })} aria-label="Widget genişliğini artır">＋</button>
          <input
            type="range"
            min={MIN_WIDGET_HEIGHT}
            max="520"
            step="10"
            value={height || MIN_WIDGET_HEIGHT}
            onChange={event => onSizeChange({ height: Number(event.target.value) })}
            aria-label="Widget yüksekliği"
            title="Widget yüksekliği"
          />
          {height && <button type="button" onClick={() => onSizeChange({ height: null })} aria-label="Otomatik yüksekliğe dön">Oto</button>}
        </div>
      )}
      <div className="v2-widget-body">{children}</div>
    </article>
  );
}
