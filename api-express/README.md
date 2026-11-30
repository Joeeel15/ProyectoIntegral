# MediTurno — API Express (Avance 5)

Servidor académico para Node 22 (recomendado: Node 22 LTS actualizado o superior), Express 4, bcryptjs, jsonwebtoken, CORS y persistencia JSON. Desarrollado con asistencia de IA (ChatGPT); el equipo debe revisar y poder explicar el código, según la rúbrica. No modifica api-mock ni los cuatro frontends. La integración de estos corresponde a la siguiente parte del equipo.

## Ejecutar desde PowerShell

1. Extraer `api-express/` en la raíz de ProyectoIntegral (al lado de `core-js/`, `api-mock/`). Detener JSON Server y los demás procesos antes de cambiar de backend.
2. Ejecutar:

```powershell
cd api-express
npm install
npm run init
npm test
npm run dev
```

`npm install` genera `package-lock.json`: incluirlo en el commit para usar `npm ci` en futuras instalaciones. `npm run init` copia los datos de `../api-mock/db.json` a `src/data/db.json` y transforma las contraseñas a hashes bcrypt con 10 rondas; las credenciales de prueba siguen siendo las mismas. Los ID existentes y todos los historiales se conservan. Genera un `.env` con un secreto aleatorio para JWT, sin sobrescribir archivos existentes. No agregar `.env` ni el `db.json` privado al repositorio. Si cambias datos en api-mock después de migrar, no se sincronizan automáticamente. Para reiniciar la demo, respaldar la base Express y eliminarla manualmente con servidor apagado, luego ejecutar `npm run init` (se perderían cambios que no estén respaldados).

No usar todavía `npm run dev` desde la raíz: el script antiguo inicia JSON Server. Tras integrar los frontends, cambiar `npm --prefix api-mock run api` por `npm --prefix api-express run dev` en el script raíz. No iniciar ambos backends en el puerto 3000.

`npm run test:reglas` ejecuta 25 pruebas de lógica sin dependencias npm. `npm test` añade pruebas HTTP con servidor y archivo JSON temporales (no modifica la base real). Para producción se necesitarían, entre otras cosas, TLS, controles de intentos de login y consultas públicas, manejo de secretos, auditoría y almacenamiento transaccional; este servidor es local y educativo.

## Estructura

- `src/index.js`: inicio, expiración de asistencia y puerto.
- `src/app.js`: Express, CORS, JSON y montaje de rutas.
- `src/routes/index.js`: contrato HTTP y middlewares de permisos.
- `src/controllers/`: controladores por entidad.
- `src/middlewares/auth.js`: firmarToken, verificarToken, soloAdmin.
- `src/middlewares/http.js`: registrarPeticion y manejarErrores.
- `src/services/`: reglas de médicos, citas, asistencia y errores.
- `src/data/almacen.js`: persistencia con fs/promises; cola serializada y escritura temporal seguida de renombrado. Un solo proceso Express debe utilizar esta base.
- `scripts/migrar.js`: migración inicial de la base de Avance 4 y secreto.
- `tests/`: pruebas unitarias y HTTP.

## Contrato de integración (base URL http://localhost:3000)

Las rutas privadas reciben `Authorization: Bearer <token>`. No enviar contraseña a otras rutas. `POST /auth/login` recibe `{correo,password}` y devuelve `{token,usuario}`; el JWT contiene id y rol, vence en 2 horas. `usuario` no contiene password. Mantener el mismo nombre de propiedades que los modelos actuales. Las operaciones devuelven JSON salvo eliminación de médico (204 sin contenido).

| Método y ruta | Permiso / respuesta |
|---|---|
| GET / | Público, estado del servicio |
| POST /auth/login | Público, 200 `{token,usuario}` |
| GET /medicos?sede=&q= | Público, arreglo de médicos, admite filtros |
| GET /medicos/:id | Público, médico o 404 |
| POST /medicos | Admin, médico creado 201, ID MED-### enviado por cliente |
| PUT o PATCH /medicos/:id | Admin, médico actualizado 200; ID inmutable |
| DELETE /medicos/:id | Admin, 204; 409 si hay citas relacionadas |
| GET /usuarios | Admin, arreglo de usuarios sin password |
| GET /usuarios/:id | Admin o propio usuario, perfil sin password |
| GET /citas?estudianteId=&medicoId=&fecha=&estado= | Admin todas o filtradas; estudiante solo propias, arreglo |
| GET /citas/:id | Admin o propietario, cita |
| POST /citas | Estudiante, 201 cita pendiente; requiere medicoId, fecha, horaInicio, horaFin |
| PATCH /citas/:id | Solo `{estado}`; permisos y transiciones según tabla inferior |
| DELETE /citas/:id | Admin o propietario; 200 cita cancelada (no borrado físico) |
| GET /estadisticas | Admin, `{totalCitas,porEstado,porMedico,rankingMedicos}` |
| GET /disponibilidad?medicoId=&fecha=&desde=&hasta=&estado= | Público, arreglo de intervalos ocupados/pendientes sin identidad ni código de cita |
| GET /consulta-publica/:codigo | Público, opción A, consulta exacta de código o 404 |

### Citas

El servidor toma estudianteId del token. Por compatibilidad admite que React envíe el estudianteId propio, id, creadoEn y estado pendiente como antes, pero ignora id y creadoEn enviados; si intenta suplantar a otro estudiante devuelve 403. El nuevo ID se genera en Express como CIT- y 39 dígitos de 128 bits aleatorios, con comprobación de unicidad en la base. Se mantienen los códigos existentes sin cambios (por ejemplo CIT-0001). No se expone ningún código en la lista pública de disponibilidad. Los códigos cortos históricos son adivinables: con la opción A el detalle es público por diseño; no publicar datos reales. En producción migrar a identificadores públicos no adivinables y aplicar límites de consultas. No utilizar códigos como prueba de identidad.

| Estado inicial | Estado final | Quién |
|---|---|---|
| pendiente | aprobada / rechazada | admin |
| pendiente / aprobada | cancelada | propietario o admin |
| aprobada | atendida | propietario durante las 24 h después de finalizar |
| aprobada | no_asistio | admin en la misma ventana; servidor automáticamente al vencer |

Citas pendientes pasadas siguen pendientes por decisión del grupo. No se permiten nuevos turnos pasados, médicos inactivos, días u horas fuera de atención, ni solapamientos. Aprobación revalida disponibilidad; asistencia no depende de que el médico siga activo. Se conservan las citas canceladas, rechazadas y asistencias históricas. La ventana usa hora peruana UTC-05:00. Las citas aprobadas vencidas se regularizan al iniciar, cada 30 segundos y antes de las consultas. El servidor no trabaja apagado.

### Formatos públicos

GET /disponibilidad devuelve registros como:

```json
[{"medicoId":"MED-001","fecha":"2026-12-01","horaInicio":"09:00","horaFin":"09:30","estado":"aprobada"}]
```

Incluye estados pendiente, aprobada, atendida y no_asistio, para mantener la lógica de grilla del Avance 4. Las canceladas/rechazadas no bloquean. No incluye id ni estudianteId. `fecha` es día exacto; `desde` y `hasta` son límites inclusivos. Next.js usa estado=aprobada y rango semanal; Vue usa la fecha seleccionada. En Next.js usar clave compuesta por médico/fecha/horaInicio/horaFin (no cita.id).

GET /consulta-publica/CIT-0001:

```json
{"codigo":"CIT-0001","estado":"atendida","medico":"Dra. Gómez","especialidad":"Neurología","fecha":"2026-11-02","horaInicio":"09:00","horaFin":"09:30"}
```

No contiene estudianteId, nombre, correo, sede del estudiante ni contraseña. Tampoco devuelve sede/consultorio del médico: ajustarse a los siete campos acordados (opción A). Evitar indexar estas páginas de consulta por código (robots noindex en Next.js recomendado); no incluir el código en los metadatos si no es necesario. Las consultas públicas no usan JWT.

### Errores

`400` JSON inválido o campos inválidos (incluye `errores: [...]` y `error` de texto compatible con Axios), `401` token ausente/inválido/vencido o credenciales incorrectas, `403` rol o propietario incorrectos, `404` recurso inexistente, `409` regla de negocio (cruce, estado incompatible, horario pasado, etc.).

## Prueba manual (Thunder Client / Postman)

- Login con las cuentas de prueba del archivo original, usar token de estudiante.
- GET /citas sin token → 401; con token → solo las propias.
- POST /citas con médico, día y hora futuros realmente disponibles → 201. Copiar el ID generado.
- Repetir la reserva con otro estudiante para el mismo médico/horario → 409.
- PATCH /citas/{id} con token de estudiante y estado aprobada → 403.
- Login de admin y repetir PATCH → 200; GET /disponibilidad debe reflejar aprobada.
- GET /consulta-publica/{id} sin token → 200 con los siete campos acordados.
- DELETE /citas/{id} con propietario o admin → 200, estado cancelada, permanece en historial y desaparece de disponibilidad.

## Integración que falta (parte del compañero)

- Angular: login con POST /auth/login, AuthService, guard, HttpInterceptor con Bearer para API, 401/403, cerrar sesión; modificar interfaz Usuario (password ya no se devuelve). GET /usuarios solo admin y sin password.
- React: adaptar login y AuthContext al JWT, interceptor de petición Axios, mantener interceptor de respuesta, token en peticiones privadas de Alova (ResumenCitas) también. Conservar Fetch para catálogo, Axios para citas, Alova para resumen. Limpiar token al cerrar sesión y caché privada. Mostrar el código devuelto por POST, no el provisional del cliente. Mantener manejo de error 409, pues el alumno solo ve sus propias citas, no las de terceros. Puede consultar disponibilidad pública para validar el formulario si desea conservar validación visual de todos los cruces.
- Vue: cambiar llamada a GET /citas por GET /disponibilidad (opcional filtrar fecha); grilla usa intervalos, no IDs del estudiante ni de la cita. Mantener 30 s y props/emit.
- Next.js: detalle usa GET /disponibilidad con médico/estado/rango semanal y cache: 'no-store'; corregir semana a America/Lima. En /cita/[codigo] llamar solo GET /consulta-publica/:codigo y usar codigo, medico y especialidad devueltos; si 404, notFound(); retirar campos no autorizados y no usar lista privada de citas. Conservar SSR y metadatos.
- Raíz: actualizar script de concurrently a Express (mantener api-mock para historial), README con integración, comandos y uso de IA. Confirmar `npm run build` de frontends y prueba final con los cinco servicios. No etiquetar avance-5 hasta entonces.
