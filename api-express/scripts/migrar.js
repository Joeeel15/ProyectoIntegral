import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { rutaDatos } from '../src/data/almacen.js';

// Nunca reemplaza la base Express existente. Conserva la base de Avance 4.
const origen = new URL('../../api-mock/db.json', import.meta.url);
try {
  const db = JSON.parse(await readFile(origen, 'utf8'));
  if (!['usuarios', 'medicos', 'citas'].every(k => Array.isArray(db[k]))) {
    throw new Error('La estructura de api-mock/db.json no es válida.');
  }
  for (const usuario of db.usuarios) {
    if (typeof usuario.password !== 'string' || !usuario.password) {
      throw new Error(`Falta contraseña en ${usuario.id}.`);
    }
    // Si la fuente ya contiene un hash bcrypt, no volver a aplicarle bcrypt.
    if (!/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(usuario.password)) {
      usuario.password = await bcrypt.hash(usuario.password, 10);
    }
  }
  await writeFile(rutaDatos, JSON.stringify(db, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  console.log(`Migrados: ${db.usuarios.length} usuarios, ${db.medicos.length} médicos, ${db.citas.length} citas.`);
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('La base Express ya existe; no se sobrescribe.');
}
try {
  await writeFile(new URL('../.env', import.meta.url), `PORT=3000\nJWT_SECRETO=${randomBytes(32).toString('hex')}\n`, { flag: 'wx', mode: 0o600 });
  console.log('Se creó .env con un secreto JWT aleatorio.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('Se conserva .env existente.');
}
