import { provideHttpClient, HttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { authGuard } from '../guards/auth.guard';
import { Usuario } from '../models/usuario.interface';

const API = 'http://localhost:3000';
const admin: Usuario = { id: 'USR-001', nombre: 'Admin de prueba', correo: 'admin@utp.edu.pe', codigo: 'A00000001', rol: 'admin', sede: null };
const estudiante: Usuario = { ...admin, id: 'USR-003', rol: 'estudiante' };
// JWT simulado: la firma real se verifica en las pruebas HTTP de Express.
function tokenPara(usuario = admin, segundos = 7200): string {
  const payload = btoa(JSON.stringify({ id: usuario.id, rol: usuario.rol, exp: Math.floor(Date.now() / 1000) + segundos }))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `header.${payload}.firma-de-prueba`;
}
function almacenar(token: string, usuario = admin): void {
  localStorage.setItem('mediturno_token', token);
  localStorage.setItem('mediturno_usuario', JSON.stringify(usuario));
}

describe('AuthService, authInterceptor y authGuard', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
    localStorage.clear();
    vi.useRealTimers();
  });

  function ingresar(usuario = admin, token = tokenPara(usuario)): AuthService {
    const auth = TestBed.inject(AuthService);
    auth.iniciarSesion(usuario.correo, 'prueba').subscribe();
    const peticion = http.expectOne(`${API}/auth/login`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({ correo: usuario.correo, password: 'prueba' });
    expect(peticion.request.headers.has('Authorization')).toBe(false);
    peticion.flush({ token, usuario });
    return auth;
  }

  it('guarda el JWT y perfil administrativo sin contraseña', () => {
    const token = tokenPara();
    const auth = ingresar(admin, token);
    expect(auth.estaAutenticado()).toBe(true);
    expect(auth.esAdmin()).toBe(true);
    expect(localStorage.getItem('mediturno_token')).toBe(token);
    expect(JSON.parse(localStorage.getItem('mediturno_usuario')!)).toEqual(admin);
  });
  it('no guarda una sesión de estudiante', () => {
    const auth = ingresar(estudiante);
    expect(auth.estaAutenticado()).toBe(false);
    expect(localStorage.getItem('mediturno_token')).toBeNull();
  });
  it('restaura una sesión vigente al recargar', () => {
    almacenar(tokenPara());
    expect(TestBed.inject(AuthService).esAdmin()).toBe(true);
  });
  it('descarta tokens vencidos al restaurar', () => {
    almacenar(tokenPara(admin, -1));
    expect(TestBed.inject(AuthService).obtenerToken()).toBeNull();
    expect(localStorage.getItem('mediturno_usuario')).toBeNull();
  });
  it('descarta tokens malformados', () => {
    almacenar('no-es-un-jwt');
    expect(TestBed.inject(AuthService).estaAutenticado()).toBe(false);
    expect(localStorage.getItem('mediturno_token')).toBeNull();
  });
  it('cierra la sesión y redirige al vencer el JWT', () => {
    vi.useFakeTimers();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    almacenar(tokenPara(admin, 2));
    const auth = TestBed.inject(AuthService);
    expect(auth.estaAutenticado()).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(auth.estaAutenticado()).toBe(false);
    expect(localStorage.getItem('mediturno_token')).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });
  it('envía Bearer solo a la API y no a otro origen', () => {
    const auth = ingresar();
    const cliente = TestBed.inject(HttpClient);
    cliente.get(`${API}/citas`).subscribe();
    const privada = http.expectOne(`${API}/citas`);
    expect(privada.request.headers.get('Authorization')).toBe(`Bearer ${auth.obtenerToken()}`);
    privada.flush([]);
    cliente.get('https://ejemplo.invalid/datos').subscribe();
    const externa = http.expectOne('https://ejemplo.invalid/datos');
    expect(externa.request.headers.has('Authorization')).toBe(false);
    externa.flush({});
  });
  it('401 de una petición autenticada invalida la sesión', () => {
    const auth = ingresar();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    TestBed.inject(HttpClient).get(`${API}/citas`).subscribe({ error: () => {} });
    http.expectOne(`${API}/citas`).flush({ error: 'Token inválido' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.estaAutenticado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });
  it('403 no elimina una sesión vigente', () => {
    const auth = ingresar();
    TestBed.inject(HttpClient).get(`${API}/citas`).subscribe({ error: () => {} });
    http.expectOne(`${API}/citas`).flush({}, { status: 403, statusText: 'Forbidden' });
    expect(auth.estaAutenticado()).toBe(true);
  });
  it('un 401 tardío no elimina una sesión distinta', () => {
    ingresar(admin, tokenPara(admin, 7000));
    const cliente = TestBed.inject(HttpClient);
    cliente.get(`${API}/citas`).subscribe({ error: () => {} });
    const antigua = http.expectOne(`${API}/citas`);
    const auth = ingresar(admin, tokenPara(admin, 7200));
    antigua.flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.estaAutenticado()).toBe(true);
  });
  it('guard redirige sin sesión y permite sesión administrativa', () => {
    const verificar = () => TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(verificar().toString()).toBe('/login');
    const auth = ingresar();
    expect(verificar()).toBe(true);
    auth.cerrarSesion();
    expect(verificar().toString()).toBe('/login');
  });
});
