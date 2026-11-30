import { contarCitasPorEstado, calcularOcupacionPorMedico, obtenerRankingMedicos } from '../../../core-js/estadisticas.js';
import { expirarAsistencias } from '../services/reglasAsistencia.js';
export function controladorEstadisticas(almacen, reloj = Date.now) {
  return async (req, res) => res.json(await almacen.ejecutar(db => {
    expirarAsistencias(db, reloj());
    return { totalCitas: db.citas.length, porEstado: contarCitasPorEstado(db.citas), porMedico: Object.fromEntries(calcularOcupacionPorMedico(db.citas)), rankingMedicos: obtenerRankingMedicos(db.citas) };
  }));
}
