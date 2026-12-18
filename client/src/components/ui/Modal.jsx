import { useRef } from 'react';
import Button from './Button.jsx';
import useDialogFocus from '../../hooks/useDialogFocus.js';
import { t } from '../../lib/i18n.js';

export default function Modal({ open, title, onClose, children, footer }) {
  const dialogRef = useRef(null);
  useDialogFocus({ open, containerRef: dialogRef, onClose });
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[50] flex items-center justify-center bg-ink/50 p-4">
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className="w-full max-w-lg rounded-xl bg-surface p-5 shadow-lg md:p-6"
        ref={dialogRef}
        role="dialog"
        tabIndex="-1"
      >
        <header className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-ink" id="modal-title">
            {title}
          </h2>
          <Button aria-label={t('ui.close')} onClick={onClose} size="sm" variant="ghost">
            {t('ui.close')}
          </Button>
        </header>
        <div>{children}</div>
        {footer && <footer className="mt-5 flex justify-end gap-2">{footer}</footer>}
      </section>
    </div>
  );
}
