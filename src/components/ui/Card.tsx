import React, { type HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  bordered?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  hoverable = false,
  bordered = true,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`bg-white rounded-[20px] p-5 ${
        bordered ? 'border border-black' : ''
      } ${hoverable ? 'hover:bg-neutral-50 transition-all duration-200' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
