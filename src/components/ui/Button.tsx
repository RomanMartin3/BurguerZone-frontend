import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
}

export const Button = ({ children, variant = 'primary', className = '', ...props }: ButtonProps) => {
  const baseStyle = "px-4 py-2 rounded-md font-semibold transition-all duration-150 flex items-center justify-center gap-2 active:scale-95 hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 shadow-inner";
  
  const variants = {
    // Naranja Vibrante #FF6A00 -> orange-600
    primary: "bg-orange-600 text-white hover:bg-orange-500",
    // Secundario oscuro
    secondary: "bg-gray-800 text-gray-200 hover:bg-gray-700 border border-gray-700",
    danger: "bg-red-700 text-white hover:bg-red-600",
    success: "bg-green-700 text-white hover:bg-green-600",
  };

  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};