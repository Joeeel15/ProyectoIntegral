import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.obtenerToken();

  // Las peticiones públicas no necesitan autenticación.
  if (!token) {
    return next(req);
  }

  // Adjuntar el JWT a las peticiones dirigidas a nuestra API.
  if (!req.url.startsWith('http://localhost:3000/')) {
    return next(req);
  }

  const solicitudAutenticada = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(solicitudAutenticada);
};
