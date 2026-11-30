import { usuarioPublico } from './auth.js';
import { buscar, exigir } from '../services/errores.js';
export function controladorUsuarios(almacen) {
  return {
    listar: async (req, res) => res.json(await almacen.ejecutar(db => db.usuarios.map(usuarioPublico))),
    detalle: async (req, res) => {
      exigir(req.usuario.rol === 'admin' || req.usuario.id === req.params.id, 403, 'No puedes consultar otro perfil.');
      res.json(await almacen.ejecutar(db => usuarioPublico(buscar(db.usuarios, req.params.id, 'Usuario no encontrado.'))));
    },
  };
}
