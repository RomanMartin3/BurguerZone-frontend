import { createContext, useContext, useState, type ReactNode } from 'react';

interface UsuarioData {
  nombreUsuario: string;
  rol: string;
  negocioId: number;
}

interface AuthContextType {
  token: string | null;
  usuario: UsuarioData | null;
  login: (token: string, usuarioData: UsuarioData) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [usuario, setUsuario] = useState<UsuarioData | null>(() => {
    const savedUser = localStorage.getItem('usuario');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = (newToken: string, usuarioData: UsuarioData) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('usuario', JSON.stringify(usuarioData));
    setToken(newToken);
    setUsuario(usuarioData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setToken(null);
    setUsuario(null);
  };

  return (
    <AuthContext.Provider value={{ token, usuario, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};