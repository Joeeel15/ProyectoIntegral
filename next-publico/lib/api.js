const API_URL = (process.env.API_URL || 'http://localhost:3000').replace(/\/$/, '');

async function consultar(ruta, permite404 = false) {
  const respuesta = await fetch(`${API_URL}${ruta}`, { cache: 'no-store' });
  if (permite404 && respuesta.status === 404) return null;
  if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status} al consultar la API.`);
  return respuesta.json();
}

export function obtenerMedicos() {
  return consultar('/medicos');
}

export function obtenerMedicoPorId(id) {
  return consultar(`/medicos/${encodeURIComponent(id)}`, true);
}

export function obtenerDisponibilidad(filtros = {}) {
  const params = new URLSearchParams(filtros);
  return consultar(`/disponibilidad${params.size ? `?${params}` : ''}`);
}

export function consultarCitaPublica(codigo) {
  return consultar(`/consulta-publica/${encodeURIComponent(codigo.trim())}`, true);
}
