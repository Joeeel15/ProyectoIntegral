import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { MediTurnoService } from '../../services/mediturno.service';
import { Medico } from '../../models/medico.interface';
import { EstadoCitaPipe } from '../../pipes/estado-cita-pipe';
import { EstadoCita } from '../../models/cita.interface';
import { Estadisticas } from '../../models/estadisticas.interface';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, EstadoCitaPipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  private readonly servicio = inject(MediTurnoService);
  private readonly cdr = inject(ChangeDetectorRef);

  medicos: Medico[] = [];
  estadisticas: Estadisticas = { totalCitas: 0, porEstado: {}, porMedico: {}, rankingMedicos: [] };
  readonly estados: EstadoCita[] = ['pendiente', 'aprobada', 'rechazada', 'atendida', 'cancelada', 'no_asistio'];
  cargando = false;
  mensajeError = '';

  get activos(): number {
    return this.medicos.filter(m => m.estado === 'activo').length;
  }

  cantidadPorEstado(estado: EstadoCita): number {
    return this.estadisticas.porEstado[estado] ?? 0;
  }

  get pendientes(): number { return this.cantidadPorEstado('pendiente'); }
  get aprobadas(): number { return this.cantidadPorEstado('aprobada'); }
  get atendidas(): number { return this.cantidadPorEstado('atendida'); }

  nombreMedico(id: string): string {
    return this.medicos.find(m => m.id === id)?.nombre ?? id;
  }

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando = true;
    this.mensajeError = '';

    forkJoin({
      medicos: this.servicio.obtenerMedicos(),
      estadisticas: this.servicio.obtenerEstadisticas()
    }).subscribe({
      next: ({ medicos, estadisticas }) => {
        this.medicos = medicos;
        this.estadisticas = estadisticas;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.mensajeError = error.error?.error ?? 'No se pudo cargar el resumen de MediTurno.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }
}
