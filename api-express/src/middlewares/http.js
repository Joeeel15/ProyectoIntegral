import { ErrorHTTP } from '../services/errores.js';
export function registrarPeticion(req, res, next) {
  const inicio = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - inicio) / 1e6;
    // No registrar tokens, contraseñas, códigos de consulta ni parámetros privados.
    const ruta = req.route?.path || req.path.replace(/(\/consulta-publica\/)[^/]+/g, '$1:codigo').replace(/(\/citas\/)[^/]+/g, '$1:id');
    console.log(`${req.method} ${ruta} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });
  next();
}
export const asyncHandler = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res)).catch(next);
export function rutaNoEncontrada(req, res, next) { next(new ErrorHTTP(404, 'Ruta no encontrada.')); }
export function manejarErrores(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error instanceof ErrorHTTP ? error.status : error.type === 'entity.parse.failed' ? 400 : error.status === 413 ? 413 : 500;
  if (status === 500) console.error(error.message);
  const mensaje = status === 500 ? 'Error interno del servidor.' : status === 400 && !(error instanceof ErrorHTTP) ? 'JSON inválido.' : status === 413 ? 'Solicitud demasiado grande.' : error.message;
  res.status(status).json({ error: mensaje, ...(status === 400 ? { errores: error.errores || [mensaje] } : {}) });
}
