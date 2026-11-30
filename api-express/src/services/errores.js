export class ErrorHTTP extends Error {
  constructor(status, mensaje, errores = [mensaje]) {
    super(mensaje);
    this.status = status;
    this.errores = errores;
  }
}
export function exigir(condicion, status, mensaje) {
  if (!condicion) throw new ErrorHTTP(status, mensaje);
}
export function validar(errores) {
  if (errores.length) throw new ErrorHTTP(400, errores.join(' '), errores);
}
export function buscar(lista, id, mensaje) {
  const registro = lista.find(item => item.id === id);
  exigir(registro, 404, mensaje);
  return registro;
}
