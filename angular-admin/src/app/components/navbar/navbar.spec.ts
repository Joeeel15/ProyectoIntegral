import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Navbar } from './navbar';

describe('Navbar', () => {
  const cerrar = vi.fn();
  beforeEach(async () => {
    cerrar.mockClear();
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideRouter([]), { provide: AuthService, useValue: { cerrarSesion: cerrar } }],
    }).compileComponents();
  });
  it('cierra sesión y navega al login', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();
    fixture.componentInstance.cerrarSesion();
    expect(cerrar).toHaveBeenCalledOnce();
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });
});
