import React, { type HTMLAttributes } from 'react';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'orange' | 'neutral';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  className = '',
  ...props
}) => {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
  }[size];

  const variantClasses = {
    success: 'bg-[#55db9c] text-black border border-black',
    warning: 'bg-[#ffd731] text-black border border-black',
    danger: 'bg-[#fb4903] text-white border border-black',
    info: 'bg-[#dceeff] text-black border border-black',
    purple: 'bg-[#e9ccff] text-black border border-black',
    orange: 'bg-[#fb4903] text-white border border-black',
    neutral: 'bg-white text-black border border-black',
  }[variant];

  return (
    <span
      className={`inline-flex items-center gap-1 font-bold rounded-full select-none ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};
