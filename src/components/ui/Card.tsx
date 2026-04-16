import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  // Prop para destacar cards (ej: ventas bajas)
  status?: 'default' | 'warning' | 'danger';
}

export const Card = ({ children, className = '', status = 'default' }: CardProps) => {
  const statusBorders = {
    default: 'border-gray-200',
    warning: 'border-orange-400',
    danger: 'border-red-400'
  };

  return (
    <div className={`bg-white rounded-lg border ${statusBorders[status]} shadow-sm p-4 ${className}`}>
      {children}
    </div>
  );
};