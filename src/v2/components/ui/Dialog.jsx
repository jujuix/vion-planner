import { useEffect } from 'react';
import Button from './Button';

export default function Dialog({
  title,
  description,
  onClose,
  children,
  actions,
  size = 'medium',
}) {
  useEffect(() => {
    const handleKeyDown = event => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="v2-dialog-backdrop" onMouseDown={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        className={`v2-dialog v2-dialog-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="v2-dialog-title"
        aria-describedby={description ? 'v2-dialog-description' : undefined}
      >
        <header className="v2-dialog-header">
          <div>
            <h2 id="v2-dialog-title">{title}</h2>
            {description && <p id="v2-dialog-description">{description}</p>}
          </div>
          <Button type="button" variant="icon" onClick={onClose} aria-label="Pencereyi kapat">×</Button>
        </header>
        <div className="v2-dialog-content">{children}</div>
        {actions && <footer className="v2-dialog-actions">{actions}</footer>}
      </section>
    </div>
  );
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Onayla',
  cancelLabel = 'İptal',
  onConfirm,
  onCancel,
  isBusy = false,
  variant = 'primary',
}) {
  return (
    <Dialog
      title={title}
      description={description}
      onClose={onCancel}
      size="small"
      actions={(
        <>
          <Button type="button" onClick={onCancel}>{cancelLabel}</Button>
          <Button type="button" variant={variant} onClick={onConfirm} loading={isBusy}>{confirmLabel}</Button>
        </>
      )}
    />
  );
}
