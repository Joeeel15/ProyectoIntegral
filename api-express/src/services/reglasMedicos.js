import { esHora } from '../../../core-js/validadores.js';
import { validar, exigir } from './errores.js';
export const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const SEDES = ['Lima Norte', 'Lima Centro', 'Lima Sur'];
export function validarMedico(datos, idActual) {
  const { id, nombre, especialidad, consultorio, sede, diasDisponibles, horarioAtencion, estado } = datos;
  const errores = [];
  if (typeof id !== 'string' || !/^MED-\d{3,}$/.test(id)) errores.push('Código de médico inválido.');
  if (typeof nombre !== 'string' || nombre.trim().length < 3 || !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ. '\-]+$/.test(nombre.trim())) errores.push('Nombre inválido.');
  if (typeof especialidad !== 'string' || especialidad.trim().length < 3) errores.push('Especialidad inválida.');
  if (!SEDES.includes(sede)) errores.push('Sede inválida.');
  if (typeof consultorio !== 'string' || !/^[A-Za-z0-9-]{1,12}$/.test(consultorio)) errores.push('Consultorio inválido.');
  if (!['activo', 'inactivo'].includes(estado)) errores.push('Estado de médico inválido.');
  if (!Array.isArray(diasDisponibles) || !diasDisponibles.length || !diasDisponibles.every(d => DIAS.includes(d)) || new Set(diasDisponibles).size !== diasDisponibles.length) errores.push('Días de atención inválidos.');
  const inicio = horarioAtencion?.horaInicio;
  const fin = horarioAtencion?.horaFin;
  if (typeof inicio !== 'string' || typeof fin !== 'string' || !esHora(inicio) || !esHora(fin) || inicio >= fin) errores.push('Horario de atención inválido.');
  validar(errores);
  exigir(!idActual || idActual === id, 400, 'No se puede modificar el ID del médico.');
  // Lista blanca, no persistir campos arbitrarios.
  return { id, nombre: nombre.trim(), especialidad: especialidad.trim(), consultorio, sede, diasDisponibles, horarioAtencion: { horaInicio: inicio, horaFin: fin }, estado };
}
