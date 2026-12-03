import { Injectable, OnDestroy, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { Usuario } from '../models/usuario.interface';

interface RespuestaLogin {
  token: string;
  usuario: Usuario;
}

// Solo se lee la expiración para gestionar la interfaz. Express verifica la firma y el rol.
export function expiracionJwt(token: string, usuario: Usuario): number | null {
  try {
    const partes = token.split('.');
    if (partes.length !== 3 || partes.some(p => !p)) return null;
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')));
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) ||
        payload.id !== usuario.id || payload.rol !== 'admin' || usuario.rol !== 'admin') return null;
    const fin = payload.exp * 1000;
    return Number.isFinite(fin) ? fin : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = 'http://localhost:3000';
  private readonly TOKEN_KEY = 'mediturno_token';
  private readonly USUARIO_KEY = 'mediturno_usuario';
  private readonly sesion = signal<RespuestaLogin | null>(null);
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    try {
      const token = localStorage.getItem(this.TOKEN_KEY);
      const datos = localStorage.getItem(this.USUARIO_KEY);
      if (token && datos) {
        const usuario = JSON.parse(datos) as Usuario;
        if (usuario && this.guardarSesion({ token, usuario })) return;
      }
    } catch { /* Sesión inválida: se limpia a continuación. */ }
    this.cerrarSesion();
  }

  iniciarSesion(correo: string, password: string): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(`${this.apiUrl}/auth/login`, { correo, password }).pipe(
      tap(respuesta => {
        // Una respuesta válida para un estudiante no constituye una sesión administrativa.
        if (respuesta.usuario.rol !== 'admin') {
          this.cerrarSesion();
          return;
        }
        if (!this.guardarSesion(respuesta)) {
          this.cerrarSesion();
          throw new Error('La sesión recibida no es válida.');
        }
      })
    );
  }

  private guardarSesion(respuesta: RespuestaLogin): boolean {
    const fin = expiracionJwt(respuesta.token, respuesta.usuario);
    if (fin === null || fin <= Date.now()) return false;
    this.limpiarTemporizador();
    const { id, nombre, correo, codigo, rol, sede } = respuesta.usuario;
    const usuario = { id, nombre, correo, codigo, rol, sede };
    localStorage.setItem(this.TOKEN_KEY, respuesta.token);
    localStorage.setItem(this.USUARIO_KEY, JSON.stringify(usuario));
    this.sesion.set({ token: respuesta.token, usuario });
    this.programarExpiracion(respuesta.token, fin);
    return true;
  }

  private programarExpiracion(token: string, fin: number): void {
    // setTimeout tiene un límite de 2^31-1 ms; el JWT real dura dos horas.
    this.temporizador = setTimeout(() => {
      if (fin <= Date.now()) this.invalidarSesion(token);
      else this.programarExpiracion(token, fin);
    }, Math.min(Math.max(0, fin - Date.now()), 2_147_483_647));
  }

  obtenerToken(): string | null {
    const actual = this.sesion();
    if (!actual) return null;
    const fin = expiracionJwt(actual.token, actual.usuario);
    return fin !== null && fin > Date.now() ? actual.token : null;
  }

  obtenerUsuario(): Usuario | null {
    return this.obtenerToken() ? this.sesion()?.usuario ?? null : null;
  }

  estaAutenticado(): boolean { return this.obtenerToken() !== null; }
  esAdmin(): boolean { return this.obtenerUsuario()?.rol === 'admin'; }

  // Un 401 tardío de una sesión anterior no debe cerrar una sesión nueva.
  invalidarSesion(token: string): void {
    if (this.sesion()?.token !== token) return;
    this.cerrarSesion();
    void this.router.navigate(['/login']);
  }

  cerrarSesion(): void {
    this.limpiarTemporizador();
    this.sesion.set(null);
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USUARIO_KEY);
  }

  private limpiarTemporizador(): void {
    if (this.temporizador !== null) clearTimeout(this.temporizador);
    this.temporizador = null;
  }

  ngOnDestroy(): void { this.limpiarTemporizador(); }
}
