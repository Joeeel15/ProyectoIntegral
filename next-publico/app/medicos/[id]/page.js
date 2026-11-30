import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  obtenerMedicoPorId,
  obtenerDisponibilidad
} from '../../../lib/api';
import { obtenerSemanaActual } from '../../../lib/fechas.mjs';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const medico = await obtenerMedicoPorId(id);

  if (!medico) {
    return {
      title: 'Médico no encontrado | MediTurno',
      description: 'No se encontró el médico solicitado.'
    };
  }

  return {
    title: `${medico.nombre} | MediTurno`,
    description: `Consulta la información, especialidad y horarios de ${medico.nombre} en MediTurno.`
  };
}

function formatearFecha(fecha) {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-PE', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

export default async function DetalleMedico({ params }) {
  const { id } = await params;

  const medico = await obtenerMedicoPorId(id);

  if (!medico) {
    notFound();
  }

  const semana = obtenerSemanaActual();
  let citas = [];
  let errorCitas = false;

  try {
    citas = await obtenerDisponibilidad({ medicoId: medico.id, estado: 'aprobada', desde: semana.inicio, hasta: semana.fin });
  } catch (error) {
    errorCitas = true;
    console.error('No se pudieron cargar las citas:', error);
  }

  const citasAprobadas = citas
    .filter((cita) =>
      cita.medicoId === medico.id &&
      cita.estado === 'aprobada' &&
      cita.fecha >= semana.inicio &&
      cita.fecha <= semana.fin
    )
    .sort((a, b) => {
      const fechaA = `${a.fecha}T${a.horaInicio}`;
      const fechaB = `${b.fecha}T${b.horaInicio}`;

      return fechaA.localeCompare(fechaB);
    });

  return (
    <main className="detalle-pagina">
      <section className="detalle-hero">
        <Link href="/" className="volver">
          ← Volver al catálogo
        </Link>

        <span className="etiqueta">PERFIL DEL PROFESIONAL</span>

        <h1>{medico.nombre}</h1>

        <p>{medico.especialidad}</p>
      </section>

      <section className="detalle-contenido">
        <div className="datos-medico">
          <div className="titulo-bloque">
            <h2>Información del médico</h2>
            <span className={`estado ${medico.estado === 'activo' ? 'activo' : 'inactivo'}`}>
              {medico.estado === 'activo' ? 'Disponible' : 'No disponible'}
            </span>
          </div>

          <div className="datos-grid">
            <div className="dato">
              <span>Especialidad</span>
              <strong>{medico.especialidad}</strong>
            </div>

            <div className="dato">
              <span>Sede</span>
              <strong>{medico.sede}</strong>
            </div>

            <div className="dato">
              <span>Consultorio</span>
              <strong>{medico.consultorio}</strong>
            </div>

            <div className="dato">
              <span>Días disponibles</span>
              <strong>
                {Array.isArray(medico.diasDisponibles)
                  ? medico.diasDisponibles.join(', ')
                  : medico.diasDisponibles}
              </strong>
            </div>

            <div className="dato">
              <span>Horario de atención</span>
              <strong>
                {medico.horarioAtencion?.horaInicio || '--:--'}
                {' - '}
                {medico.horarioAtencion?.horaFin || '--:--'}
              </strong>
            </div>
          </div>
        </div>

        <div className="citas-semana">
          <div className="titulo-bloque">
            <div>
              <h2>Citas aprobadas</h2>
              <p>
                Semana del {semana.inicio} al {semana.fin}
              </p>
            </div>

            <span className="contador">
              {errorCitas ? "—" : `${citasAprobadas.length} citas`}
            </span>
          </div>

          {errorCitas ? (
            <div className="mensaje" role="alert">No se pudo consultar la disponibilidad. Inténtalo nuevamente.</div>
          ) : citasAprobadas.length === 0 ? (
            <div className="mensaje">
              No hay citas aprobadas para este médico durante esta semana.
            </div>
          ) : (
            <div className="lista-citas">
              {citasAprobadas.map((cita) => (
                <article className="tarjeta-cita" key={`${cita.medicoId}-${cita.fecha}-${cita.horaInicio}-${cita.horaFin}`}>
                  <div>
                    <span className="fecha-cita">
                      {formatearFecha(cita.fecha)}
                    </span>

                    <h3>
                      {cita.horaInicio} - {cita.horaFin}
                    </h3>
                  </div>

                  <span className="estado activo">Aprobada</span>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
