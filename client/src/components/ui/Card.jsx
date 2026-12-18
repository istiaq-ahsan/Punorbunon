export default function Card({ title, description, footer, children, className = '' }) {
  return (
    <section className={`rounded-lg border border-line bg-surface p-4 shadow-sm md:p-6 ${className}`}>
      {(title || description) && (
        <header className="mb-4 space-y-1">
          {title && <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>}
          {description && <p className="text-sm text-ink-muted">{description}</p>}
        </header>
      )}
      {children}
      {footer && <footer className="mt-4 border-t border-line pt-4">{footer}</footer>}
    </section>
  );
}
