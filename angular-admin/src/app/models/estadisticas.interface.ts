import { EstadoCita } from './cita.interface';

export interface Estadisticas {
  totalCitas: number;
  porEstado: Partial<Record<EstadoCita, number>>;
  porMedico: Record<string, number>;
  rankingMedicos: { medicoId: string; cantidad: number }[];
}
