import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { expiracionToken, sesionEstudiante } from '../services/sesion.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const sesion = useSyncExternalStore(sesionEstudiante.suscribir, sesionEstudiante.obtener);
  const token = sesion?.token ?? null;
  useEffect(() => {
    if (!token) return;
    const id = setTimeout(() => sesionEstudiante.cerrar(token), Math.max(0, expiracionToken(token) - Date.now()));
    return () => clearTimeout(id);
  }, [token]);

  return (
    <AuthContext.Provider value={{
      usuario: sesion?.usuario ?? null,
      token,
      iniciarSesion: sesionEstudiante.iniciar,
      cerrarSesion: () => sesionEstudiante.cerrar(),
      autenticado: Boolean(sesion),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  return contexto;
}
