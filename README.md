# MediTurno — Sistema de citas médicas universitarias

Proyecto desarrollado para el curso de **JavaScript Avanzado**. MediTurno es un sistema de gestión de citas médicas universitarias que permite a los estudiantes solicitar atención con cualquier médico, independientemente de su sede.

Los administradores gestionan el catálogo de médicos y aprueban o rechazan las solicitudes de citas pendientes.

El proyecto integra una API REST desarrollada con Express y cuatro interfaces: Angular, React, Vue y Next.js.

## Integrantes

- Russell Manuel Espinoza Nateros
- Cristian Joel Astorayme Hurtado

## Estado de desarrollo

**Avances 1, 2, 3, 4 y 5 desarrollados.**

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

- Node.js
- npm
- Visual Studio Code
- Git

## Instalación

Desde la carpeta raíz del repositorio, instalar las dependencias:

```bash
npm install
npm install --prefix api-express
npm install --prefix angular-admin
npm install --prefix react-estudiante
npm install --prefix vue-kiosko
npm install --prefix next-publico
```

Opcionalmente, para conservar el entorno de pruebas anterior:

```bash
npm install --prefix api-mock
```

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
npm run dev -- --port 3001
```

La API Express debe estar ejecutándose antes de iniciar las interfaces.

## Avance 5: Backend Express y autenticación JWT

La API principal se encuentra en `api-express/`.

### Características principales

- API REST desarrollada con Express.
- Persistencia de información mediante `fs/promises` y `db.json`.
- Middleware CORS y procesamiento de JSON.
- Validaciones reutilizadas desde `core-js`.
- Validación de reglas de negocio.
- Manejo centralizado de errores HTTP.
- Autenticación con contraseñas cifradas mediante bcryptjs.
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

El archivo `db.json` almacena los datos del backend Express. Las contraseñas se conservan cifradas mediante bcrypt.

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
| GET | `/usuarios/:id` | Consultar usuario |
| GET | `/citas` | Listar citas |
| GET | `/citas/:id` | Consultar cita |
| POST | `/citas` | Registrar cita |
| PATCH | `/citas/:id` | Actualizar estado de cita |
| DELETE | `/citas/:id` | Cancelar o eliminar según la operación implementada |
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
- Cierre de sesión.
- CRUD de médicos.
- Consulta y aprobación o rechazo de citas.

### React — Portal del estudiante

- Inicio de sesión conectado a Express.
- Almacenamiento del token de autenticación.
- Interceptor de Axios para enviar el JWT.
- Consulta de médicos.
- Registro y cancelación de citas.
- Resumen de citas y actualización de estados.
- Servicios HTTP mediante Fetch, Axios y Alova.

### Vue 3 — Kiosco de disponibilidad

- Consulta pública de disponibilidad.
- Filtros por sede.
- Cuadrícula de horarios médicos.
- Componentes `GrillaDisponibilidad` y `CeldaHorario`.
- Comunicación mediante props y emit.
- Actualización automática cada 30 segundos.

### Next.js — Portal público SSR

- Catálogo público de médicos.
- Detalles dinámicos de médicos.
- Consulta de citas mediante código.
- Página personalizada para recursos inexistentes.
- Metadatos SEO.
- Renderizado del lado del servidor mediante App Router.

## Regla de negocio principal

Un médico no puede atender dos citas que se crucen en el mismo horario.

Esta regla se valida en el backend y devuelve el código HTTP `409 Conflict` cuando existe un conflicto.

## Pruebas

### Núcleo JavaScript

```bash
cd core-js
node --test
```

### Backend Express

```bash
cd api-express
npm test
```

### React

```bash
cd react-estudiante
npm test
npm run build
```

### Vue

```bash
cd vue-kiosko
npm test
npm run build
```

### Next.js

```bash
cd next-publico
npm run build
```

## Demostración integral

El flujo de demostración del sistema es:

1. El estudiante inicia sesión desde React.
2. Registra una cita.
3. Se intenta registrar otra cita en el mismo horario y se comprueba el rechazo `409`.
4. El administrador inicia sesión desde Angular.
5. Aprueba la cita pendiente.
6. Vue refleja la actualización de disponibilidad.
7. Next.js permite consultar la cita mediante su código.
8. Se realiza una petición sin token a `/citas` y se comprueba el rechazo `401`.

## Seguridad y configuración

- No publicar el archivo `.env`.
- No publicar contraseñas ni tokens JWT.
- Las contraseñas de los usuarios se almacenan cifradas mediante bcrypt.
- La autenticación se realiza mediante JWT.
- Los endpoints administrativos requieren autorización.
- `api-mock` se conserva como API simulada de avances anteriores; la integración final utiliza `api-express`.

## Conclusión

MediTurno integra cuatro interfaces desarrolladas con diferentes tecnologías y una API REST centralizada con Express. El sistema permite gestionar médicos y citas, validar reglas de negocio, autenticar usuarios y controlar el acceso según sus roles.

La integración permite que los cambios realizados desde una interfaz se reflejen en las demás, manteniendo una fuente de datos compartida y una arquitectura organizada.