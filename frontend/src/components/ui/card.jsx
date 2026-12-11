import * as React from 'react';

export function Card({ className, ...props }) {
  return (
    <div
      className={[
        'rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm',
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }) {
  return (
    <div className={['flex flex-col space-y-1.5 p-6', className].filter(Boolean).join(' ')} {...props} />
  );
}

export function CardTitle({ className, ...props }) {
  return (
    <h3 className={['text-2xl font-semibold tracking-tight', className].filter(Boolean).join(' ')} {...props} />
  );
}

export function CardContent({ className, ...props }) {
  return (
    <div className={['p-6 pt-0', className].filter(Boolean).join(' ')} {...props} />
  );
}
