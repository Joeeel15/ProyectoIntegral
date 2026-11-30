import express from 'express';
import cors from 'cors';
import { crearAuth } from './middlewares/auth.js';
import { registrarPeticion, rutaNoEncontrada, manejarErrores } from './middlewares/http.js';
import { crearRutas } from './routes/index.js';
import { crearAlmacen } from './data/almacen.js';
export function crearApp({ almacen = crearAlmacen(), secreto = process.env.JWT_SECRETO, reloj = Date.now } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(registrarPeticion);
  app.use(cors()); // CORS no sustituye la autenticación; demo local con cuatro frontends.
  app.use(express.json({ limit: '32kb' }));
  app.use(crearRutas(almacen, crearAuth(secreto, almacen), reloj));
  app.use(rutaNoEncontrada);
  app.use(manejarErrores);
  return app;
}
