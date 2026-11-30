import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';

export const rutaDatos = new URL('./db.json', import.meta.url);

// Una cola por instancia: lectura, validación y escritura forman una sola operación.
// Evita que dos POST simultáneos reserven el mismo turno o pierdan cambios.
export function crearAlmacen(ruta = rutaDatos) {
  const archivo = ruta instanceof URL ? ruta : pathToFileURL(ruta);
  let cola = Promise.resolve();
  function ejecutar(operacion) {
    const tarea = cola.then(async () => {
      const texto = await readFile(archivo, 'utf8');
      const db = JSON.parse(texto);
      const antes = JSON.stringify(db);
      const resultado = await operacion(db);
      if (JSON.stringify(db) !== antes) {
        const temporal = new URL(`./${randomUUID()}.tmp`, archivo);
        try {
          await writeFile(temporal, JSON.stringify(db, null, 2) + '\n', { mode: 0o600 });
          await rename(temporal, archivo);
        } finally {
          await rm(temporal, { force: true });
        }
      }
      return resultado;
    });
    cola = tarea.catch(() => {});
    return tarea;
  }
  return { ejecutar };
}
