import { validarMedico } from '../services/reglasMedicos.js';
import { buscar, exigir } from '../services/errores.js';
export function controladorMedicos(almacen) {
  return {
    listar: async (req, res) => {
      const { sede, q } = req.query;
      exigir((sede === undefined || typeof sede === 'string') && (q === undefined || typeof q === 'string'), 400, 'Filtros inválidos.');
      res.json(await almacen.ejecutar(db => db.medicos.filter(m => (!sede || m.sede === sede) && (!q || [m.nombre, m.especialidad, m.id, m.consultorio, m.sede].some(x => x.toLowerCase().includes(q.toLowerCase()))))));
    },
    detalle: async (req, res) => res.json(await almacen.ejecutar(db => buscar(db.medicos, req.params.id, 'Médico no encontrado.'))),
    crear: async (req, res) => {
      const medico = await almacen.ejecutar(db => {
        const datos = validarMedico(req.body || {});
        exigir(!db.medicos.some(m => m.id === datos.id), 409, 'El código del médico ya existe.');
        db.medicos.push(datos);
        return datos;
      });
      res.status(201).json(medico);
    },
    editar: async (req, res) => {
      res.json(await almacen.ejecutar(db => {
        const actual = buscar(db.medicos, req.params.id, 'Médico no encontrado.');
        const datos = validarMedico({ ...actual, ...req.body }, actual.id);
        Object.assign(actual, datos);
        return actual;
      }));
    },
    eliminar: async (req, res) => {
      await almacen.ejecutar(db => {
        const medico = buscar(db.medicos, req.params.id, 'Médico no encontrado.');
        exigir(!db.citas.some(c => c.medicoId === medico.id), 409, 'El médico tiene citas asociadas. Puedes desactivarlo.');
        db.medicos = db.medicos.filter(m => m.id !== medico.id);
      });
      res.status(204).end();
    },
  };
}
