import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { Usuario } from '../models/usuario.interface';

type UsuarioSesion = Omit<Usuario, 'password'>;

interface RespuestaLogin {
  token: string;
  usuario: UsuarioSesion;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000';

  private readonly TOKEN_KEY = 'mediturno_token';
  private readonly USUARIO_KEY = 'mediturno_usuario';

  iniciarSesion(correo: string, password: string): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(
      `${this.apiUrl}/auth/login`,
      { correo, password }
    ).pipe(
      tap(respuesta => {
        localStorage.setItem(this.TOKEN_KEY, respuesta.token);
        localStorage.setItem(
          this.USUARIO_KEY,
          JSON.stringify(respuesta.usuario)
        );
      })
    );
  }

  obtenerToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  obtenerUsuario(): UsuarioSesion | null {
    const usuario = localStorage.getItem(this.USUARIO_KEY);

    if (!usuario) return null;

    try {
      return JSON.parse(usuario) as UsuarioSesion;
    } catch {
      this.cerrarSesion();
      return null;
    }
  }

  estaAutenticado(): boolean {
    return !!this.obtenerToken();
  }

  esAdmin(): boolean {
    return this.obtenerUsuario()?.rol === 'admin';
  }

  cerrarSesion(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USUARIO_KEY);
  }
}
