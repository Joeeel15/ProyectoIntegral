import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Dashboard],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
  });
  it('carga estadísticas del backend y muestra los totales y el ranking', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('http://localhost:3000/medicos').flush([{ id: 'MED-001', nombre: 'Médico de prueba', estado: 'activo' }]);
    http.expectOne('http://localhost:3000/estadisticas').flush({ totalCitas: 3, porEstado: { aprobada: 2, pendiente: 1 }, porMedico: { 'MED-001': 3 }, rankingMedicos: [{ medicoId: 'MED-001', cantidad: 3 }] });
    fixture.detectChanges();
    expect(fixture.componentInstance.pendientes).toBe(1);
    expect(fixture.componentInstance.aprobadas).toBe(2);
    expect(fixture.componentInstance.atendidas).toBe(0);
    expect(fixture.componentInstance.estadisticas.totalCitas).toBe(3);
    expect(fixture.nativeElement.textContent).toContain('Médico de prueba');
    http.verify();
  });
});
