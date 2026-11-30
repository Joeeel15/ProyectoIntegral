export const AHORA = Date.parse('2030-01-07T09:00:00-05:00');
export const ESTUDIANTE = { id: 'USR-002', rol: 'estudiante' };
export const OTRO = { id: 'USR-004', rol: 'estudiante' };
export const ADMIN = { id: 'USR-001', rol: 'admin' };
export const MEDICO = { id: 'MED-001', nombre: 'Dra. Gómez', especialidad: 'Medicina General', consultorio: '101', sede: 'Lima Norte', diasDisponibles: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'], horarioAtencion: { horaInicio: '08:00', horaFin: '16:00' }, estado: 'activo' };
export const SOLICITUD = { medicoId: 'MED-001', fecha: '2030-01-07', horaInicio: '10:00', horaFin: '10:30', estudianteId: ESTUDIANTE.id };
export const BASE = () => ({ usuarios: [ADMIN, ESTUDIANTE, OTRO].map(u => ({ ...u, correo: `${u.id.toLowerCase()}@utp.edu.pe`, nombre: u.id, codigo: u.id, sede: null })), medicos: [structuredClone(MEDICO)], citas: [] });
