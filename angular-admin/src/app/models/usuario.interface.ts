export type RolUsuario = 'admin' | 'estudiante';

export interface Usuario {
  id: string; // Ejemplo: USR-002
  nombre: string;
  correo: string;
  codigo: string;
  rol: RolUsuario;
  sede: string | null; // Los administradores globales tienen sede: null
}
