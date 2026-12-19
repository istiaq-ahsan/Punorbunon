import { forwardRef } from 'react';

const FormField = forwardRef(function FormField({
  id,
  label,
  hint,
  error,
  type = 'text',
  ...inputProps
}, ref) {
  const messageId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-ink" htmlFor={id}>
        {label}
      </label>
      <input
        className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-base text-ink outline-none transition-shadow focus:border-primary-600 focus:ring-2 focus:ring-primary-200"
        id={id}
        type={type}
        ref={ref}
        aria-invalid={Boolean(error)}
        aria-describedby={messageId}
        {...inputProps}
      />
      {error && <p className="text-sm text-danger" id={`${id}-error`}>{error}</p>}
      {!error && hint && <p className="text-sm text-ink-muted" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
});

export default FormField;
