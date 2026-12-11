import * as React from 'react';

export function Button({ className, variant = 'primary', size = 'default', ...props }) {
  const base = 'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50';

  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 focus-visible:ring-brand-500',
    secondary: 'bg-slate-100 text-slate-900 hover:bg-slate-200 focus-visible:ring-slate-500',
    outline: 'border border-slate-300 bg-white hover:bg-slate-50 focus-visible:ring-slate-500',
    destructive: 'bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500',
  };

  const sizes = {
    default: 'h-10 px-4 py-2',
    sm: 'h-9 px-3 text-xs',
    lg: 'h-11 px-8 text-base',
  };

  return (
    <button className={[base, variants[variant], sizes[size], className].filter(Boolean).join(' ')} {...props} />
  );
}
