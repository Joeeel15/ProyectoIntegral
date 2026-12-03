import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './services/auth.service';

describe('App', () => {
  let autenticado: boolean;
  beforeEach(async () => {
    autenticado = false;
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: AuthService, useValue: {
        estaAutenticado: () => autenticado, esAdmin: () => autenticado, cerrarSesion: () => {}
      } }],
    }).compileComponents();
  });
  it('crea la aplicación sin navbar si no hay sesión', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.navbar-brand')).toBeNull();
  });
  it('muestra MediTurno cuando hay una sesión administrativa', () => {
    autenticado = true;
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.navbar-brand')?.textContent).toContain('MediTurno');
  });
});
