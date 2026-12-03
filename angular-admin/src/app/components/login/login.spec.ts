import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Login } from './login';
import { AuthService } from '../../services/auth.service';

describe('Login administrativo', () => {
  const iniciar = vi.fn();
  const cerrar = vi.fn();
  beforeEach(async () => {
    iniciar.mockReset();
    cerrar.mockClear();
    await TestBed.configureTestingModule({ imports: [Login], providers: [provideRouter([]), {
      provide: AuthService, useValue: { iniciarSesion: iniciar, cerrarSesion: cerrar }
    }] }).compileComponents();
  });
  function preparar() {
    const fixture = TestBed.createComponent(Login);
    fixture.componentInstance.correo = 'prueba@utp.edu.pe';
    fixture.componentInstance.password = 'prueba';
    return fixture.componentInstance;
  }
  it('permite el acceso al administrador', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    iniciar.mockReturnValue(of({ token: 'jwt', usuario: { rol: 'admin' } }));
    const login = preparar();
    login.iniciarSesion();
    expect(navegar).toHaveBeenCalledWith(['/']);
    expect(login.cargando).toBe(false);
    expect(login.password).toBe('');
  });
  it('rechaza el acceso al estudiante', () => {
    iniciar.mockReturnValue(of({ token: 'jwt', usuario: { rol: 'estudiante' } }));
    const login = preparar();
    login.iniciarSesion();
    expect(cerrar).toHaveBeenCalledOnce();
    expect(login.error).toContain('No tienes permisos');
  });
  it('muestra el error del servidor si las credenciales fallan', () => {
    iniciar.mockReturnValue(throwError(() => ({ status: 401, error: { error: 'Credenciales incorrectas' } })));
    const login = preparar();
    login.iniciarSesion();
    expect(login.error).toBe('Credenciales incorrectas');
    expect(login.cargando).toBe(false);
  });
});
