# MediTurno — Sistema de citas médicas universitarias

Proyecto desarrollado para el curso de **JavaScript Avanzado**. MediTurno es un sistema de gestión de citas médicas universitarias que permite a los estudiantes solicitar atención con cualquier médico, independientemente de su sede.

Los administradores gestionan el catálogo de médicos y aprueban o rechazan las solicitudes de citas pendientes.

El proyecto integra una API REST desarrollada con Express y cuatro interfaces: Angular, React, Vue y Next.js.

## Integrantes

- Russell Manuel Espinoza Nateros
- Cristian Joel Astorayme Hurtado

## Estado de desarrollo

**Avances 1 a 5 implementados.** El cierre del avance 5 requiere verificar las compilaciones y la demostración integral.

## Estructura del proyecto

| Carpeta | Tecnología | Descripción |
|---|---|---|
| `core-js/` | JavaScript | Modelos, validaciones, reglas de negocio, estadísticas y pruebas. |
| `api-mock/` | Node.js + JSON Server | API simulada utilizada en avances anteriores y como origen de la migración. |
| `api-express/` | Node.js + Express | API REST principal, autenticación JWT, permisos, validaciones y persistencia mediante archivos JSON. |
| `angular-admin/` | Angular + Bootstrap | Panel administrativo para gestionar médicos y citas. |
| `react-estudiante/` | React + Vite + Bootstrap | Portal del estudiante para consultar médicos y gestionar citas. |
| `vue-kiosko/` | Vue 3 + Vite | Kiosco público de disponibilidad médica. |
| `next-publico/` | Next.js | Portal público con renderizado del lado del servidor (SSR). |

## Requisitos

- Node.js 22.22.3 o posterior dentro de la rama 22, o Node.js 24.15.0 o posterior dentro de la rama 24 (según las dependencias fijadas de Angular). Se recomienda Node 24 LTS compatible.
- npm (el proyecto Angular declara npm 11.19.0).
- Visual Studio Code
- Git

## Instalación

Desde la raíz del repositorio recién clonado, comprobar la versión de Node e instalar las dependencias fijadas:

```powershell
node -v
npm -v
npm ci
npm --prefix api-express ci
npm --prefix angular-admin ci
npm --prefix react-estudiante ci
npm --prefix vue-kiosko ci
npm --prefix next-publico ci
```

`core-js` no tiene dependencias externas. Para ejecutar el backend simulado histórico, instalar también `npm --prefix api-mock ci`.

### Inicialización obligatoria de Express

Antes del primer arranque (con los servidores detenidos):

```powershell
npm --prefix api-express run init
```

La migración toma `api-mock/db.json` como origen de datos ficticios, genera `api-express/src/data/db.json` con contraseñas convertidas a hashes bcrypt y crea `api-express/.env` con un secreto JWT aleatorio. Conserva los códigos y credenciales de prueba. No sobrescribe los archivos que ya existen. La nueva base es independiente: después de inicializar, los cambios en `api-mock` no se sincronizan con Express.

No subir `.env`, la base privada de Express ni respaldos. La base histórica de `api-mock` contiene credenciales **ficticias de laboratorio** y no debe contener datos reales. Para preparar el laboratorio, instalar e inicializar antes de la demo si es posible; no iniciar los dos backends en el mismo puerto.

## Ejecución del proyecto

### Inicio conjunto recomendado

Desde la raíz del repositorio:

```bash
npm run dev
```

Este comando utiliza `concurrently` para iniciar los cinco servicios:

| Servicio | Puerto | URL |
|---|---:|---|
| API Express | 3000 | http://localhost:3000 |
| Angular | 4200 | http://localhost:4200 |
| React | 5173 | http://localhost:5173 |
| Vue | 5174 | http://localhost:5174 |
| Next.js | 3001 | http://localhost:3001 |

Para detener todos los servicios, utilizar `Ctrl + C` en la terminal principal.

### Inicio individual

También se pueden iniciar los proyectos por separado.

**API Express:**

```bash
cd api-express
npm run dev
```

**Angular:**

```bash
cd angular-admin
npm start
```

**React:**

```bash
cd react-estudiante
npm run dev
```

**Vue:**

```bash
cd vue-kiosko
npm run dev
```

**Next.js:**

```bash
cd next-publico
npm run dev
```

El arranque conjunto inicia los procesos en paralelo. Esperar a que Express y los frontends estén disponibles antes de abrir las páginas. Si se inician individualmente, levantar Express primero. `npm run dev:express` es un alias de `npm run dev`; `npm run dev:integracion` omite Angular y `npm run dev:mock` inicia solo el backend histórico. Los frontends finales requieren Express, no JSON Server.

## Avance 5: Backend Express y autenticación JWT

La API principal se encuentra en `api-express/`.

### Características principales

- API REST desarrollada con Express.
- Persistencia de información mediante `fs/promises` y `db.json`.
- Middleware CORS y procesamiento de JSON.
- Validaciones reutilizadas desde `core-js`.
- Validación de reglas de negocio.
- Manejo centralizado de errores HTTP.
- Autenticación con contraseñas con hashes mediante bcryptjs.
- Generación y verificación de tokens JWT.
- Tokens con expiración de dos horas.
- Middleware de registro de peticiones.
- Middleware de autenticación y autorización por roles.
- Estadísticas calculadas utilizando el núcleo compartido.

### Estructura del backend

```text
api-express/
├── scripts/
│   └── migrar.js
├── src/
│   ├── controllers/
│   ├── data/
│   │   ├── almacen.js
│   │   └── db.json
│   ├── middlewares/
│   ├── routes/
│   ├── services/
│   └── index.js
├── tests/
├── .env
└── package.json
```

El archivo `db.json` almacena los datos del backend Express. Las contraseñas se almacenan como hashes bcrypt.

El archivo `.env` contiene la configuración del servidor y el secreto utilizado para firmar los JWT. No debe publicarse en GitHub.

### Autenticación y permisos

El inicio de sesión se realiza mediante:

```http
POST /auth/login
```

El servidor compara la contraseña proporcionada con el hash almacenado y devuelve un token JWT junto con los datos públicos del usuario.

Las peticiones protegidas utilizan el encabezado:

```http
Authorization: Bearer TOKEN
```

Los permisos se organizan de la siguiente manera:

| Operación | Permiso |
|---|---|
| Consultar médicos | Público |
| Consultar disponibilidad | Público |
| Consultar cita mediante código | Público |
| Iniciar sesión | Público |
| Consultar usuarios | Administrador |
| Gestionar médicos | Administrador |
| Consultar y gestionar citas | Usuario autenticado, según operación y autorización |
| Consultar estadísticas | Administrador |

### Endpoints principales

| Método | Endpoint | Función |
|---|---|---|
| POST | `/auth/login` | Iniciar sesión |
| GET | `/medicos` | Listar médicos |
| GET | `/medicos/:id` | Consultar médico |
| POST | `/medicos` | Crear médico |
| PUT | `/medicos/:id` | Actualizar médico |
| DELETE | `/medicos/:id` | Eliminar médico |
| GET | `/usuarios` | Consultar usuarios |
| GET | `/usuarios/:id` | Consultar perfil propio o como administrador |
| GET | `/citas` | Listar citas |
| GET | `/citas/:id` | Consultar cita |
| POST | `/citas` | Registrar cita |
| PATCH | `/citas/:id` | Actualizar estado de cita |
| DELETE | `/citas/:id` | Cancelar lógicamente y conservar historial |
| GET | `/disponibilidad` | Consultar disponibilidad médica |
| GET | `/consulta-publica/:codigo` | Consultar cita mediante código |
| GET | `/estadisticas` | Consultar estadísticas |

### Códigos HTTP

- `200`: operación correcta.
- `201`: recurso creado.
- `400`: datos inválidos.
- `401`: falta autenticación o el token no es válido.
- `403`: permisos insuficientes.
- `404`: recurso inexistente.
- `409`: conflicto con una regla de negocio, como dos citas del mismo médico en el mismo horario.

## Integración de los frontends

### Angular — Panel administrativo

- Inicio de sesión con JWT.
- Servicio `AuthService`.
- Interceptor HTTP para enviar el token.
- Protección de rutas mediante `authGuard`.
- Cierre automático de sesión al vencer el JWT o recibir 401 de una petición autenticada; 403 conserva la sesión y muestra falta de permisos.
- Dashboard con `GET /estadisticas` (totales, estados y ranking calculados en Express mediante core-js).
- CRUD de médicos.
- Consulta y aprobación o rechazo de citas.

### React — Portal del estudiante

- Inicio de sesión conectado a Express.
- Almacenamiento del token de autenticación.
- Interceptor de petición de Axios y `beforeRequest` de Alova para enviar el JWT; cierre al vencer y manejo del 401.
- Consulta de médicos.
- Registro y cancelación de citas.
- Resumen de citas y actualización de estados.
- Servicios HTTP mediante Fetch, Axios y Alova.

### Vue 3 — Kiosco de disponibilidad

- Consulta pública de `GET /disponibilidad` sin identidad ni código de cita.
- Filtros por sede.
- Cuadrícula de horarios médicos.
- Componentes `GrillaDisponibilidad` y `CeldaHorario`.
- Comunicación mediante props y emit.
- Actualización automática cada 30 segundos.

### Next.js — Portal público SSR

- Catálogo público de médicos.
- Detalles dinámicos de médicos.
- Consulta pública por `GET /consulta-publica/:codigo`: código, estado, médico, especialidad, fecha y horas, sin identidad del estudiante.
- Página personalizada para recursos inexistentes.
- Metadatos SEO.
- Renderizado del lado del servidor mediante App Router.

## Regla de negocio principal

Un médico no puede atender dos citas que se crucen en el mismo horario.

Esta regla se valida en el backend y devuelve el código HTTP `409 Conflict` cuando existe un conflicto.

## Comparación de frameworks

Durante el desarrollo de MediTurno se utilizaron Angular, React, Vue y Next.js para implementar diferentes interfaces conectadas a una misma API REST.

| Característica | Angular | React | Vue 3 | Next.js |
|---|---|---|---|---|
| Tipo | Framework | Biblioteca | Framework progresivo | Framework basado en React |
| Proyecto | Panel administrativo | Portal del estudiante | Kiosco de disponibilidad | Portal público |
| Componentes | Componentes Angular | Componentes funcionales | Componentes Vue | Componentes de servidor |
| Estado y reactividad | Servicios, señales para sesión y RxJS | Hooks y Context API | Composition API, `ref` y `computed` | Datos obtenidos en el servidor |
| Enrutamiento | Angular Router con guard | React Router | No se utiliza en el kiosco | App Router |
| Renderizado utilizado | SPA | SPA | SPA | SSR dinámico |
| Curva de aprendizaje | Más estructurada y con mayor cantidad de conceptos iniciales | Flexible, pero requiere organizar el estado y las rutas | Sintaxis sencilla y reactividad intuitiva | Requiere comprender React, rutas y renderizado del servidor |

### Experiencia durante el desarrollo

**Angular:** permitió desarrollar un panel administrativo organizado mediante componentes, servicios, formularios y rutas. En el Avance 5 incorporamos un guard y un interceptor HTTP para JWT, además de consumir estadísticas del servidor. Su estructura facilita proyectos grandes, aunque requiere familiarizarse con más conceptos y herramientas.

**React:** permitió construir una interfaz flexible mediante componentes funcionales, hooks y Context API. La gestión del estado y la integración con React Router brindaron control sobre el portal del estudiante.

**Vue 3:** facilitó la construcción del kiosco mediante una sintaxis sencilla y una reactividad intuitiva. El uso de `ref`, `computed`, `v-model` y la comunicación mediante props y emit permitió implementar la cuadrícula de disponibilidad.

**Next.js:** permitió construir un portal público utilizando React y App Router. Su renderizado del lado del servidor facilita entregar contenido HTML con los datos obtenidos desde la API, además de gestionar rutas dinámicas y metadatos SEO.

### Uso de inteligencia artificial

Se utilizó ChatGPT como apoyo para generar y revisar código, pruebas y documentación durante el desarrollo. Los integrantes deben revisar, comprender y poder explicar el código utilizado, según las indicaciones del curso.

## Conclusión de la comparación

Cada tecnología cumplió una función diferente dentro de MediTurno. Angular resultó apropiado para el panel administrativo estructurado; React permitió desarrollar el portal interactivo del estudiante; Vue facilitó la creación del kiosco de disponibilidad; y Next.js permitió implementar un portal público con renderizado del lado del servidor y rutas dinámicas.

La elección depende de las necesidades de cada interfaz, la organización del proyecto y la experiencia de desarrollo.

## Comparación de librerías HTTP

| Característica | Fetch API | Axios | Alova |
|---|---|---|---|
| Uso en MediTurno | Consultar médicos e iniciar sesión con POST /auth/login | Consultar, crear, cancelar y confirmar asistencia | Resumen de citas |
| Configuración | API nativa del navegador | Instancia con `baseURL` y Bearer | Instancia con adaptador Fetch y `beforeRequest` |
| Manejo de errores | Verificación de `response.ok` | Interceptor de respuesta | Estados de error de `useRequest` |
| Asincronía | `async/await` | `async/await` | `useRequest` |
| Caché | No configurada | No configurada | Caché de 30 segundos aislada por sesión |
| Ventaja principal | No requiere instalación adicional | Facilita las peticiones y el manejo centralizado de errores | Integra las peticiones con el estado de React |

## Pruebas y compilaciones

Desde la raíz, con las dependencias instaladas:

```powershell
npm test
```

Ejecuta secuencialmente core-js, API Mock (reglas de asistencia), Express (reglas y HTTP con almacenamiento temporal), React, Vue, Next.js y Angular (sin modo observación). Las pruebas unitarias de Angular simulan las respuestas HTTP; no necesitan una API encendida. El comando se detiene si una suite falla. Para probar Angular de forma independiente:

```powershell
npm --prefix angular-admin test -- --watch=false
```

Compilar las interfaces:

```powershell
npm --prefix angular-admin run build
npm --prefix react-estudiante run build
npm --prefix vue-kiosko run build
npm --prefix next-publico run build
```

## Demostración integral

El flujo de demostración del sistema es:

1. El estudiante inicia sesión desde React.
2. Registra una cita futura en horario disponible y copia el código generado por Express.
3. Desde otra cuenta de estudiante, intenta reservar el mismo médico y horario; comprueba el rechazo `409` en la interfaz o en la pestaña Network.
4. El administrador inicia sesión desde Angular.
5. Aprueba la cita pendiente.
6. React refleja la aprobación (cada 15 s o actualización manual); Vue cambia la celda pendiente a ocupada (cada 30 s o actualización manual).
7. Next.js permite consultar la cita mediante su código; Ctrl + U en el detalle de médico permite comprobar los datos SSR.
8. Se realiza una petición sin token a `/citas` y se comprueba el rechazo `401`.

## Seguridad y configuración

- No publicar el archivo `.env`.
- No publicar contraseñas reales ni tokens JWT. Las cuentas históricas del archivo api-mock son exclusivamente ficticias.
- Las contraseñas de los usuarios se almacenan como hashes bcrypt.
- La autenticación se realiza mediante JWT.
- Los endpoints administrativos requieren autorización.
- `api-mock` se conserva como API simulada de avances anteriores; la integración final utiliza `api-express`.

## Uso de inteligencia artificial

Se utilizó IA como apoyo para generar y revisar código, pruebas y documentación durante el desarrollo. Los integrantes deben comprender y poder explicar el código utilizado.

## Conclusión

MediTurno integra cuatro interfaces desarrolladas con diferentes tecnologías y una API REST centralizada con Express. El sistema permite gestionar médicos y citas, validar reglas de negocio, autenticar usuarios y controlar el acceso según sus roles.

La integración permite que los cambios realizados desde una interfaz se reflejen en las demás, manteniendo una fuente de datos compartida y una arquitectura organizada.
