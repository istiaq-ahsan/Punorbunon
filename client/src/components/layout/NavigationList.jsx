import { NavLink } from 'react-router-dom';
import { t } from '../../lib/i18n.js';

export default function NavigationList({
  items,
  onNavigate,
  className = '',
  style,
  ariaLabel,
}) {
  return (
    <nav aria-label={ariaLabel} className={className} style={style}>
      {items.map((item) => (
        <NavLink
          className={({ isActive }) => (
            `flex min-h-11 min-w-0 items-center justify-center overflow-hidden text-ellipsis whitespace-nowrap rounded-md px-1 py-2 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600 md:justify-start md:px-3 md:text-sm ${
              isActive
                ? 'bg-primary-50 text-primary-800'
                : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
            }`
          )}
          end={item.end || item.href === '/'}
          key={`${item.href}-${item.labelKey}`}
          onClick={onNavigate}
          to={item.href}
        >
          {t(item.labelKey)}
        </NavLink>
      ))}
    </nav>
  );
}
