import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  correo = '';
  password = '';
  error = '';
  cargando = false;

  iniciarSesion(): void {
    if (this.cargando) return;
    this.error = '';

    if (!this.correo.trim() || !this.password) {
      this.error = 'Ingresa tu correo y contraseña.';
      return;
    }

    this.cargando = true;

    this.authService.iniciarSesion(this.correo, this.password).subscribe({
      next: (respuesta) => {
        if (respuesta.usuario.rol !== 'admin') {
          this.authService.cerrarSesion();
          this.error = 'No tienes permisos para acceder al panel administrativo.';
          this.cargando = false;
          return;
        }

        this.cargando = false;
        this.password = '';
        void this.router.navigate(['/']);
      },
      error: (err) => {
        this.error = err.status === 0 ? 'No se pudo conectar con la API.' :
          err.error?.mensaje || err.error?.error || err.message || 'No se pudo iniciar sesión.';
        this.cargando = false;
      }
    });
  }
}
