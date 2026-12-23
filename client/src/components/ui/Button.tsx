import React from 'react';
import { cn } from '../../utils/format';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      'bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400 active:bg-cyan-500 shadow-sm shadow-cyan-500/20 disabled:bg-cyan-500/40 disabled:text-slate-900',
    secondary:
      'border border-[#1f395c] bg-[#0e1c30] text-slate-100 hover:bg-[#162a45] hover:border-[#2c4e7a] disabled:opacity-50',
    ghost:
      'text-slate-300 hover:bg-[#0e1c30] hover:text-white disabled:opacity-50',
    danger:
      'border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 hover:border-rose-400/60 disabled:opacity-50',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'h-9 px-3.5 text-sm gap-2',
    lg: 'h-11 px-5 text-sm gap-2',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
