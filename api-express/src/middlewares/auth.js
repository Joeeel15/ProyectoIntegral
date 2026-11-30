import jwt from 'jsonwebtoken';
import { exigir } from '../services/errores.js';
export function crearAuth(secreto, almacen) {
  if (typeof secreto !== 'string' || secreto.length < 32 || secreto.startsWith('REEMPLAZAR')) throw new Error('Configura JWT_SECRETO aleatorio de al menos 32 caracteres. Ejecuta npm run init.');
  function firmarToken(usuario) {
    return jwt.sign({ id: usuario.id, rol: usuario.rol }, secreto, { expiresIn: '2h', algorithm: 'HS256' });
  }
  async function verificarToken(req, res, next) {
    try {
      const partes = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') || '');
      exigir(partes, 401, 'Token requerido.');
      let datos;
      try { datos = jwt.verify(partes[1], secreto, { algorithms: ['HS256'] }); }
      catch { exigir(false, 401, 'Token inválido o vencido.'); }
      const usuario = await almacen.ejecutar(db => db.usuarios.find(u => u.id === datos.id));
      exigir(usuario && ['admin', 'estudiante'].includes(usuario.rol) && usuario.rol === datos.rol, 401, 'Usuario o rol inválido.');
      req.usuario = { id: usuario.id, rol: usuario.rol };
      next();
    } catch (error) { next(error); }
  }
  return { firmarToken, verificarToken };
}
export function soloAdmin(req, res, next) {
  try { exigir(req.usuario?.rol === 'admin', 403, 'Solo administradores.'); next(); }
  catch (error) { next(error); }
}
