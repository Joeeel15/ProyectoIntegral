import { crearApp } from './app.js';
import { crearAlmacen } from './data/almacen.js';
import { expirarAsistencias } from './services/reglasAsistencia.js';
const almacen = crearAlmacen();
const app = crearApp({ almacen });
try {
  await almacen.ejecutar(db => {
    if (!db.usuarios.every(u => /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(u.password))) throw new Error('La base Express debe contener hashes bcrypt.');
    return expirarAsistencias(db);
  });
} catch (error) {
  console.error('No se pudo inicializar la base Express. Ejecuta npm run init.', error.message);
  process.exit(1);
}
const puerto = Number(process.env.PORT || 3000);
const servidor = app.listen(puerto, () => console.log(`MediTurno Express: http://localhost:${puerto}`));
const intervalo = setInterval(() => almacen.ejecutar(db => expirarAsistencias(db)).catch(e => console.error('Error al regularizar asistencia:', e.message)), 30_000);
intervalo.unref();
servidor.on('close', () => clearInterval(intervalo));
