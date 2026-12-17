import type { HTMLAttributes } from 'react';

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-base-border bg-base-surface shadow-card ${className}`}
      {...rest}
    />
  );
}
