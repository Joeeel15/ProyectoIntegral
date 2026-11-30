import bcrypt from 'bcryptjs';
import { exigir, validar } from '../services/errores.js';
export const usuarioPublico = ({ id, nombre, correo, codigo, rol, sede }) => ({ id, nombre, correo, codigo, rol, sede });
export function controladorAuth(almacen, auth) {
  return async (req, res) => {
    const { correo, password } = req.body || {};
    const errores = [];
    if (typeof correo !== 'string' || !correo.trim()) errores.push('Correo requerido.');
    if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) errores.push('Contraseña inválida.');
    validar(errores);
    const usuario = await almacen.ejecutar(db => db.usuarios.find(u => u.correo.toLowerCase() === correo.trim().toLowerCase()));
    exigir(usuario && ['admin', 'estudiante'].includes(usuario.rol) && await bcrypt.compare(password, usuario.password), 401, 'Correo o contraseña incorrectos.');
    res.json({ token: auth.firmarToken(usuario), usuario: usuarioPublico(usuario) });
  };
}
