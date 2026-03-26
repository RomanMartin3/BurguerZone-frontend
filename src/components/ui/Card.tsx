import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  // Prop para destacar cards (ej: ventas bajas)
  status?: 'default' | 'warning' | 'danger';
}

export const Card = ({ children, className = '', status = 'default' }: CardProps) => {
  const statusBorders = {
    default: 'border-gray-800',
    warning: 'border-orange-700',
    danger: 'border-red-800'
  };

  return (
    <div className={`bg-gray-900 rounded-lg border ${statusBorders[status]} p-4 ${className}`}>
      {children}
    </div>
  );
};