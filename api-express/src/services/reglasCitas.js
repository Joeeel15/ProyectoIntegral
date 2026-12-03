import { randomBytes } from 'node:crypto';
import { Cita } from '../../../core-js/modelos.js';
import { esFecha, esHora } from '../../../core-js/validadores.js';
import { DIAS } from './reglasMedicos.js';
import { instanteCita, puedeCerrarAsistencia } from './reglasAsistencia.js';
import { exigir, validar, buscar } from './errores.js';

export const ESTADOS = ['pendiente', 'aprobada', 'rechazada', 'cancelada', 'atendida', 'no_asistio'];
export const bloquea = cita => !['rechazada', 'cancelada'].includes(cita.estado);
const comoCita = c => new Cita(c.id, c.medicoId, c.estudianteId, c.fecha, c.horaInicio, c.horaFin, c.estado, c.creadoEn);

export function validarNuevaCita(db, datos, usuario, ahora = Date.now()) {
  const errores = [];
  if (typeof datos.medicoId !== 'string' || !datos.medicoId) errores.push('Médico requerido.');
  if (typeof datos.fecha !== 'string' || !esFecha(datos.fecha)) errores.push('Fecha inválida.');
  for (const campo of ['horaInicio', 'horaFin']) {
    if (typeof datos[campo] !== 'string' || !esHora(datos[campo])) errores.push(`${campo} inválida.`);
  }
  if (datos.estado !== undefined && datos.estado !== 'pendiente') errores.push('La cita nueva debe estar pendiente.');
  if (typeof datos.horaInicio === 'string' && typeof datos.horaFin === 'string' && datos.horaInicio >= datos.horaFin) errores.push('La hora de inicio debe ser anterior a la de fin.');
  validar(errores);
  exigir(usuario.rol === 'estudiante', 403, 'Solo los estudiantes pueden reservar.');
  exigir(datos.estudianteId === undefined || datos.estudianteId === usuario.id, 403, 'No puedes reservar por otro estudiante.');
  const medico = buscar(db.medicos, datos.medicoId, 'El médico no existe.');
  exigir(instanteCita(datos.fecha, datos.horaInicio) > ahora, 409, 'La cita debe comenzar en el futuro.');
  validarDisponibilidad(db, datos, medico);
}

function validarDisponibilidad(db, datos, medico, ignorarId) {
  const dia = DIAS[new Date(`${datos.fecha}T12:00:00Z`).getUTCDay()];
  exigir(medico.estado === 'activo', 409, 'El médico está inactivo.');
  exigir(medico.diasDisponibles.includes(dia), 409, 'El médico no atiende ese día.');
  exigir(datos.horaInicio >= medico.horarioAtencion.horaInicio && datos.horaFin <= medico.horarioAtencion.horaFin, 409, 'La cita está fuera del horario de atención.');
  const nueva = comoCita(datos);
  exigir(!db.citas.some(c => c.id !== ignorarId && bloquea(c) && nueva.seCruzaCon(comoCita(c))), 409, 'El médico ya tiene una cita en ese horario.');
}

export function generarCodigo(citas) {
  // 32 caracteres sin 0, 1, I ni O: 10 símbolos equivalen a 50 bits.
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id;
  do {
    const codigo = Array.from(randomBytes(10), byte => alfabeto[byte % alfabeto.length]).join('');
    id = `CIT-${codigo}`;
  } while (citas.some(c => c.id === id));
  return id;
}
export function crearCita(db, datos, usuario, ahora = Date.now()) {
  validarNuevaCita(db, datos, usuario, ahora);
  const cita = { id: generarCodigo(db.citas), medicoId: datos.medicoId, estudianteId: usuario.id,
    fecha: datos.fecha, horaInicio: datos.horaInicio, horaFin: datos.horaFin, estado: 'pendiente', creadoEn: new Date(ahora).toISOString() };
  db.citas.push(cita);
  return cita;
}
export function verificarPropiedad(cita, usuario) {
  exigir(usuario.rol === 'admin' || cita.estudianteId === usuario.id, 403, 'No tienes permiso sobre esta cita.');
}
export function cambiarEstado(db, cita, estado, usuario, ahora = Date.now()) {
  exigir(ESTADOS.includes(estado), 400, 'Estado inválido.');
  verificarPropiedad(cita, usuario);
  if (['aprobada', 'rechazada', 'no_asistio'].includes(estado)) exigir(usuario.rol === 'admin', 403, 'Solo el administrador puede realizar esta operación.');
  if (estado === 'atendida') exigir(usuario.rol === 'estudiante', 403, 'Solo el estudiante puede confirmar su asistencia.');
  const transiciones = { pendiente: ['aprobada', 'rechazada', 'cancelada'], aprobada: ['atendida', 'no_asistio', 'cancelada'] };
  exigir(transiciones[cita.estado]?.includes(estado), 409, `No se puede cambiar una cita de ${cita.estado} a ${estado}.`);
  if (['atendida', 'no_asistio'].includes(estado)) exigir(puedeCerrarAsistencia(cita, ahora), 409, 'La asistencia solo se registra en las 24 horas posteriores al fin de la cita aprobada.');
  // Mantiene la decisión anterior sobre solicitudes pendientes cuyo horario pasó.
  // No aplica de nuevo el horario vigente del médico a la asistencia histórica.
  if (estado === 'aprobada') validarDisponibilidad(db, cita, buscar(db.medicos, cita.medicoId, 'El médico no existe.'), cita.id);
  cita.estado = estado;
  return cita;
}
