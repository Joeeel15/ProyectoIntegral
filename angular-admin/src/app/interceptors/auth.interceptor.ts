import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // No enviar credenciales a otros orígenes ni interceptar el login.
  if (!req.url.startsWith('http://localhost:3000/') ||
      req.url.split('?')[0] === 'http://localhost:3000/auth/login') return next(req);

  const authService = inject(AuthService);
  const token = authService.obtenerToken();
  if (!token) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) authService.invalidarSesion(token);
      // 403 significa falta de permisos, no necesariamente una sesión vencida.
      return throwError(() => error);
    })
  );
};
