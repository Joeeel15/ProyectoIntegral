import { esFecha, esHora } from '../../../core-js/validadores.js';
export const VENTANA_ASISTENCIA_MS = 24 * 60 * 60 * 1000;
export function instanteCita(fecha, hora) {
  if (typeof fecha !== 'string' || typeof hora !== 'string' || !esFecha(fecha) || !esHora(hora)) return NaN;
  return Date.parse(`${fecha}T${hora}:00-05:00`);
}
export function puedeCerrarAsistencia(cita, ahora = Date.now()) {
  const fin = instanteCita(cita.fecha, cita.horaFin);
  return cita.estado === 'aprobada' && ahora >= fin && ahora < fin + VENTANA_ASISTENCIA_MS;
}
export function expirarAsistencias(db, ahora = Date.now()) {
  let cantidad = 0;
  for (const cita of db.citas) {
    if (cita.estado === 'aprobada' && ahora >= instanteCita(cita.fecha, cita.horaFin) + VENTANA_ASISTENCIA_MS) {
      cita.estado = 'no_asistio';
      cantidad++;
    }
  }
  return cantidad;
}
