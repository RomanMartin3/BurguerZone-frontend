const configuredApiUrl = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const BASE_URL = configuredApiUrl
  ? `${configuredApiUrl}/api`
  : import.meta.env.DEV
    ? 'http://localhost:8084/api'
    : '/api';

interface FetchOptions extends RequestInit {
  headers?: Record<string, string>;
}

export const apiFetch = async <T>(endpoint: string, options: FetchOptions = {}): Promise<T> => {
  const url = `${BASE_URL}${endpoint}`;

  const token = localStorage.getItem('token');
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, { ...options, headers });

    if (response.status === 401 || response.status === 403) {

      if (endpoint.includes('/auth/login')) {
         throw new Error('El email o la contraseña son incorrectos.');
      }
      
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      window.location.href = '/login'; // Redirigimos al login forzosamente
      throw new Error('Sesión expirada o no autorizada');
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Error en el servidor');
    }

    // Si es un status 204 (ej. sin contenido), retornamos null
    if (response.status === 204) return null as T;
    
    return await response.json();
  } catch (error) {
    console.error(`Error en API [${options.method || 'GET'} ${endpoint}]:`, error);
    throw error;
  }
};