const BASE_URL = 'http://localhost:8080/api';

interface FetchOptions extends RequestInit {
  headers?: Record<string, string>;
}

export const apiFetch = async <T>(endpoint: string, options: FetchOptions = {}): Promise<T> => {
  const url = `${BASE_URL}${endpoint}`;
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  try {
    const response = await fetch(url, { ...options, headers });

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