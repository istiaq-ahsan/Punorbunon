import { forwardRef } from 'react';

const variantClasses = {
  primary: 'bg-primary-600 text-white hover:bg-primary-700',
  secondary: 'border border-line bg-surface text-ink hover:bg-surface-muted',
  accent: 'bg-accent-500 text-ink hover:bg-accent-600',
  danger: 'bg-danger text-white hover:bg-red-700',
  ghost: 'bg-transparent text-primary-700 hover:bg-primary-50',
};

const sizeClasses = {
  sm: 'min-h-11 px-3 text-sm',
  md: 'min-h-11 px-4 text-base',
  lg: 'min-h-12 px-5 text-lg',
};

const Button = forwardRef(function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  children,
  ...props
}, ref) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-md font-medium transition-colors duration-200 ease-standard focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-60 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled}
      ref={ref}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
});

export default Button;
