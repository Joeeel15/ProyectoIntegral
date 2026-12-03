import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crearAlmacen } from "../src/data/almacen.js";
import {
  crearCita,
  cambiarEstado,
  generarCodigo,
  verificarPropiedad,
} from "../src/services/reglasCitas.js";
import { validarMedico } from "../src/services/reglasMedicos.js";
import {
  instanteCita,
  expirarAsistencias,
  puedeCerrarAsistencia,
  VENTANA_ASISTENCIA_MS,
} from "../src/services/reglasAsistencia.js";
import {
  AHORA,
  ADMIN,
  ESTUDIANTE,
  OTRO,
  MEDICO,
  SOLICITUD,
  BASE,
} from "./fixtures.js";
const crear = (db, cambios = {}, usuario = ESTUDIANTE) =>
  crearCita(db, { ...SOLICITUD, ...cambios }, usuario, AHORA);
const falla = (fn, status) => assert.throws(fn, (e) => e.status === status);
const aprobada = (db) => {
  const c = crear(db);
  cambiarEstado(db, c, "aprobada", ADMIN, AHORA);
  return c;
};

test("cita pendiente, id y fecha de creación generados por servidor", () => {
  const c = crear(BASE(), { id: "CIT-0001", creadoEn: "falso" });
  assert.match(c.id, /^CIT-[A-HJ-NP-Z2-9]{10}$/);
  assert.equal(c.estado, "pendiente");
  assert.equal(c.creadoEn, new Date(AHORA).toISOString());
});
test("400 devuelve lista de errores de fecha y horas", () =>
  assert.throws(
    () => crear(BASE(), { fecha: "2030-02-30", horaInicio: "99:00" }),
    (e) => e.status === 400 && e.errores.length >= 2,
  ));
test("400 intervalo invertido", () =>
  falla(() => crear(BASE(), { horaFin: "09:30" }), 400));
test("403 no permite suplantar al estudiante", () =>
  falla(() => crear(BASE(), { estudianteId: OTRO.id }), 403));
test("403 admin no crea citas", () =>
  falla(() => crear(BASE(), {}, ADMIN), 403));
test("404 médico inexistente", () =>
  falla(() => crear(BASE(), { medicoId: "MED-999" }), 404));
test("409 cita pasada en hora peruana", () =>
  falla(() => crear(BASE(), { horaInicio: "08:00", horaFin: "08:30" }), 409));
test("409 médico inactivo", () => {
  const db = BASE();
  db.medicos[0].estado = "inactivo";
  falla(() => crear(db), 409);
});
test("409 día fuera de disponibilidad", () => {
  const db = BASE();
  db.medicos[0].diasDisponibles = ["martes"];
  falla(() => crear(db), 409);
});
test("409 horario fuera de atención", () =>
  falla(() => crear(BASE(), { horaInicio: "16:00", horaFin: "16:30" }), 409));
test("409 cruce entre estudiantes y cita pendiente", () => {
  const db = BASE();
  crear(db);
  falla(
    () =>
      crear(
        db,
        { estudianteId: OTRO.id, horaInicio: "10:15", horaFin: "10:45" },
        OTRO,
      ),
    409,
  );
});
test("citas contiguas se permiten", () => {
  const db = BASE();
  crear(db);
  crear(db, { horaInicio: "10:30", horaFin: "11:00" });
  assert.equal(db.citas.length, 2);
});
test("cancelación lógica libera el horario", () => {
  const db = BASE();
  const c = crear(db);
  cambiarEstado(db, c, "cancelada", ESTUDIANTE, AHORA);
  crear(db);
  assert.equal(db.citas.length, 2);
  assert.equal(c.estado, "cancelada");
});
test("rechazo libera el horario", () => {
  const db = BASE();
  const c = crear(db);
  cambiarEstado(db, c, "rechazada", ADMIN, AHORA);
  crear(db);
  assert.equal(db.citas.length, 2);
});
test("403 estudiante no puede aprobar ni consultar cita ajena", () => {
  const db = BASE();
  const c = crear(db);
  falla(() => cambiarEstado(db, c, "aprobada", ESTUDIANTE, AHORA), 403);
  falla(() => verificarPropiedad(c, OTRO), 403);
});
test("admin aprueba y alumno no puede marcar atendida antes de finalizar", () => {
  const db = BASE();
  const c = aprobada(db);
  falla(() => cambiarEstado(db, c, "atendida", ESTUDIANTE, AHORA), 409);
});
test("inicio inclusivo y fin exclusivo de ventana de asistencia", () => {
  const db = BASE();
  const c = aprobada(db);
  const fin = instanteCita(c.fecha, c.horaFin);
  assert.equal(puedeCerrarAsistencia(c, fin - 1), false);
  assert.equal(puedeCerrarAsistencia(c, fin), true);
  assert.equal(puedeCerrarAsistencia(c, fin + VENTANA_ASISTENCIA_MS - 1), true);
  assert.equal(puedeCerrarAsistencia(c, fin + VENTANA_ASISTENCIA_MS), false);
});
test("asistencia no depende del horario actual del médico", () => {
  const db = BASE();
  const c = aprobada(db);
  db.medicos[0].estado = "inactivo";
  cambiarEstado(
    db,
    c,
    "atendida",
    ESTUDIANTE,
    instanteCita(c.fecha, c.horaFin),
  );
  assert.equal(c.estado, "atendida");
});
test("admin marca no asistió dentro de ventana", () => {
  const db = BASE();
  const c = aprobada(db);
  cambiarEstado(db, c, "no_asistio", ADMIN, instanteCita(c.fecha, c.horaFin));
  assert.equal(c.estado, "no_asistio");
});
test("asistencia vencida automática sin afectar atendidas ni pendientes", () => {
  const db = BASE();
  const c = aprobada(db);
  const fin = instanteCita(c.fecha, c.horaFin);
  db.citas.push(
    { ...c, id: "CIT-OLD1", estado: "pendiente" },
    { ...c, id: "CIT-OLD2", estado: "atendida" },
  );
  assert.equal(expirarAsistencias(db, fin + VENTANA_ASISTENCIA_MS), 1);
  assert.deepEqual(
    db.citas.map((x) => x.estado),
    ["no_asistio", "pendiente", "atendida"],
  );
});
test("conserva pendiente vencida hasta decisión administrativa", () => {
  const db = BASE();
  const c = crear(db);
  expirarAsistencias(db, AHORA + 3 * VENTANA_ASISTENCIA_MS);
  assert.equal(c.estado, "pendiente");
});
test("terminales no se reabren", () => {
  const db = BASE();
  const c = crear(db);
  cambiarEstado(db, c, "rechazada", ADMIN, AHORA);
  falla(() => cambiarEstado(db, c, "aprobada", ADMIN, AHORA), 409);
});
test("validación y selección de campos de médico", () => {
  const m = validarMedico({ ...MEDICO, extra: "ignorado" });
  assert.equal(m.extra, undefined);
  falla(
    () => validarMedico({ ...MEDICO, diasDisponibles: ["lunes", "lunes"] }),
    400,
  );
  falla(() => validarMedico({ ...MEDICO, id: "MED-002" }, MEDICO.id), 400);
});
test("generador produce códigos únicos en el conjunto", () => {
  const lista = [{ id: "CIT-0001" }, { id: "CIT-" + "1".repeat(39) }];
  for (let i = 0; i < 100; i++) {
    const id = generarCodigo(lista);
    assert.match(id, /^CIT-[A-HJ-NP-Z2-9]{10}$/);
    lista.push({ id });
  }
  assert.equal(new Set(lista.map((c) => c.id)).size, 102);
  assert.equal(lista[0].id, "CIT-0001");
});
test("persistencia serializa reservas concurrentes y conserva el JSON si falla", async () => {
  const dir = await mkdtemp(join(tmpdir(), "mediturno-"));
  try {
    const ruta = join(dir, "db.json");
    await writeFile(ruta, JSON.stringify(BASE()));
    const almacen = crearAlmacen(ruta);
    const resultados = await Promise.allSettled([
      almacen.ejecutar((db) => crear(db)),
      almacen.ejecutar((db) => crear(db)),
    ]);
    assert.equal(resultados.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(
      resultados.find((r) => r.status === "rejected").reason.status,
      409,
    );
    await assert.rejects(
      almacen.ejecutar((db) => {
        db.citas = [];
        throw new Error("falló");
      }),
    );
    assert.equal(JSON.parse(await readFile(ruta, "utf8")).citas.length, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
