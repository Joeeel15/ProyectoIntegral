import { exigir, buscar } from '../services/errores.js';
import { bloquea } from '../services/reglasCitas.js';
import { expirarAsistencias } from '../services/reglasAsistencia.js';
import { esFecha } from '../../../core-js/validadores.js';
export function controladorPublico(almacen, reloj = Date.now) {
  async function consultar(fn) {
    await almacen.ejecutar(db => expirarAsistencias(db, reloj()));
    return almacen.ejecutar(fn);
  }
  return {
    disponibilidad: async (req, res) => {
      const { medicoId, fecha, desde, hasta, estado } = req.query;
      exigir([medicoId, fecha, desde, hasta, estado].every(x => x === undefined || typeof x === 'string'), 400, 'Filtros inválidos.');
      exigir([fecha, desde, hasta].every(x => x === undefined || esFecha(x)), 400, 'Fecha inválida.');
      exigir(!desde || !hasta || desde <= hasta, 400, 'Rango inválido.');
      // No incluye ID de cita ni identidad de estudiantes.
      res.json(await consultar(db => db.citas.filter(c => bloquea(c) && (!medicoId || c.medicoId === medicoId) && (!fecha || c.fecha === fecha) && (!desde || c.fecha >= desde) && (!hasta || c.fecha <= hasta) && (!estado || c.estado === estado)).map(c => ({ medicoId: c.medicoId, fecha: c.fecha, horaInicio: c.horaInicio, horaFin: c.horaFin, estado: c.estado }))));
    },
    cita: async (req, res) => {
      res.set('Cache-Control', 'no-store');
      res.json(await consultar(db => {
        const codigo = req.params.codigo.trim().toUpperCase();
        const cita = buscar(db.citas, codigo, 'Cita no encontrada.');
        const medico = buscar(db.medicos, cita.medicoId, 'Médico no encontrado.');
        return { codigo: cita.id, estado: cita.estado, medico: medico.nombre, especialidad: medico.especialidad, fecha: cita.fecha, horaInicio: cita.horaInicio, horaFin: cita.horaFin };
      }));
    },
  };
}
