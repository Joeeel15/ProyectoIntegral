import BadgeEstadoCita from "./BadgeEstadoCita";
import { puedeCancelarCita } from "../utils/reglasCitas";
import { puedeMarcarAtendida } from "../utils/asistenciaCitas";

function TarjetaCita({ cita, medicos = [], onCancelarCita, onMarcarAtendida }) {
  const medico = medicos.find((item) => item.id === cita.medicoId);
  return (
    <div className="col-12 col-md-6">
      <div className="card border-0 shadow-sm h-100">
        <div className="card-body">
          <div className="d-flex justify-content-between mb-3 gap-2">
            <h5 className="fw-bold">
              {medico?.nombre || "Médico no disponible"}
            </h5>
            <BadgeEstadoCita estado={cita.estado} />
          </div>
          <p className="text-break">
            <strong>Código:</strong> {cita.id}
          </p>
          <p>
            <strong>Especialidad:</strong>{" "}
            {medico?.especialidad || "No disponible"}
          </p>
          <p>
            <strong>Fecha:</strong> {cita.fecha}
          </p>
          <p>
            <strong>Horario:</strong> {cita.horaInicio} - {cita.horaFin}
          </p>
          {cita.estado === "cancelada" && (
            <div className="alert alert-secondary py-2 small">
              Esta cita fue cancelada. El horario vuelve a estar disponible.
            </div>
          )}
          {puedeMarcarAtendida(cita) && onMarcarAtendida && (
            <button type="button" className="btn btn-success btn-sm me-2"
              onClick={() => onMarcarAtendida(cita.id)}>
              Marcar como atendida
            </button>
          )}
          {puedeCancelarCita(cita) && (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={() => onCancelarCita(cita.id)}
            >
              Cancelar cita
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default TarjetaCita;
