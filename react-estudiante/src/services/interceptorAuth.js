// Separado de Axios para probarlo sin dependencias externas.
export function instalarInterceptorAuth(cliente, sesion) {
  cliente.interceptors.request.use(config => {
    const token = sesion.token();
    config.headers ??= {};
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  cliente.interceptors.response.use(respuesta => respuesta, error => {
    const headers = error?.config?.headers;
    const enviado = headers?.get?.('Authorization') ?? headers?.Authorization;
    if (error?.response?.status === 401 && typeof enviado === 'string' && enviado.startsWith('Bearer ')) {
      sesion.cerrar(enviado.slice(7));
    }
    return Promise.reject(error);
  });
  return cliente;
}
