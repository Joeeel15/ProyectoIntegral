// El servidor es quien verifica la firma y los permisos del JWT.
// Leer exp aquí solo permite cerrar la sesión vencida en la interfaz.
export const CLAVE_SESION = 'mediturno.estudiante';

export function expiracionToken(token) {
  try {
    const partes = token.split('.');
    if (partes.length !== 3) return 0;
    const datos = JSON.parse(atob(partes[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Number.isFinite(datos.exp) ? datos.exp * 1000 : 0;
  } catch { return 0; }
}

export function normalizarSesion(datos, ahora = Date.now()) {
  if (!datos?.usuario?.id || datos.usuario.rol !== 'estudiante' ||
      typeof datos.token !== 'string' || expiracionToken(datos.token) <= ahora) return null;
  const { id, nombre, correo, codigo, rol, sede } = datos.usuario;
  return { token: datos.token, usuario: { id, nombre, correo, codigo, rol, sede } };
}

export function crearGestorSesion(almacen, reloj = Date.now) {
  let actual = null;
  const oyentes = new Set();
  try { actual = normalizarSesion(JSON.parse(almacen?.getItem(CLAVE_SESION)), reloj()); } catch { /* almacenamiento no disponible */ }
  if (!actual) try { almacen?.removeItem(CLAVE_SESION); } catch { /* almacenamiento no disponible */ }

  function cambiar(sesion) {
    actual = sesion;
    try {
      if (sesion) almacen?.setItem(CLAVE_SESION, JSON.stringify(sesion));
      else almacen?.removeItem(CLAVE_SESION);
    } catch { /* la sesión en memoria sigue disponible */ }
    oyentes.forEach(fn => fn());
  }
  return {
    obtener: () => actual,
    token: () => actual?.token ?? null,
    suscribir(fn) { oyentes.add(fn); return () => { oyentes.delete(fn); }; },
    iniciar(datos) {
      const sesion = normalizarSesion(datos, reloj());
      if (!sesion) throw new Error('No se recibió una sesión de estudiante válida.');
      cambiar(sesion);
    },
    cerrar(tokenEsperado) {
      // Una respuesta tardía de otra sesión no debe cerrar la sesión actual.
      if (actual && (tokenEsperado === undefined || actual.token === tokenEsperado)) cambiar(null);
    },
  };
}

let almacenamiento;
try { almacenamiento = globalThis.localStorage; } catch { /* almacenamiento bloqueado */ }
export const sesionEstudiante = crearGestorSesion(almacenamiento);
