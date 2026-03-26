import { type InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({ label, className = '', ...props }, ref) => {
  return (
    <div className="flex flex-col gap-1 w-full">
      {label && <label className="text-gray-400 font-medium text-xs tracking-wide uppercase">{label}</label>}
      <input
        ref={ref}
        className={`bg-gray-900 border border-gray-700 text-gray-100 p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-600 ${className}`}
        {...props}
      />
    </div>
  );
});

Input.displayName = 'Input';