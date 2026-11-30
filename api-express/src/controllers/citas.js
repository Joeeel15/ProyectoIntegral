import { buscar, exigir } from '../services/errores.js';
import { cambiarEstado, crearCita, verificarPropiedad } from '../services/reglasCitas.js';
import { expirarAsistencias } from '../services/reglasAsistencia.js';
export function controladorCitas(almacen, reloj = Date.now) {
  // Primero regularizar y persistir vencimientos, aun cuando la operación siguiente falle.
  async function ejecutar(fn) {
    await almacen.ejecutar(db => expirarAsistencias(db, reloj()));
    return almacen.ejecutar(db => fn(db, reloj()));
  }
  return {
    listar: async (req, res) => {
      const { estudianteId, medicoId, fecha, estado } = req.query;
      exigir([estudianteId, medicoId, fecha, estado].every(x => x === undefined || typeof x === 'string'), 400, 'Filtros inválidos.');
      exigir(req.usuario.rol === 'admin' || !estudianteId || estudianteId === req.usuario.id, 403, 'No puedes consultar citas ajenas.');
      res.json(await ejecutar(db => db.citas.filter(c => (req.usuario.rol === 'admin' || c.estudianteId === req.usuario.id) && (!estudianteId || c.estudianteId === estudianteId) && (!medicoId || c.medicoId === medicoId) && (!fecha || c.fecha === fecha) && (!estado || c.estado === estado))));
    },
    detalle: async (req, res) => res.json(await ejecutar(db => {
      const cita = buscar(db.citas, req.params.id, 'La cita no existe.');
      verificarPropiedad(cita, req.usuario);
      return cita;
    })),
    crear: async (req, res) => res.status(201).json(await ejecutar((db, ahora) => crearCita(db, req.body || {}, req.usuario, ahora))),
    cambiar: async (req, res) => {
      const datos = req.body || {};
      exigir(Object.keys(datos).length === 1 && Object.hasOwn(datos, 'estado'), 400, 'PATCH solo admite el campo estado.');
      res.json(await ejecutar((db, ahora) => cambiarEstado(db, buscar(db.citas, req.params.id, 'La cita no existe.'), datos.estado, req.usuario, ahora)));
    },
    cancelar: async (req, res) => res.json(await ejecutar((db, ahora) => cambiarEstado(db, buscar(db.citas, req.params.id, 'La cita no existe.'), 'cancelada', req.usuario, ahora))),
  };
}
