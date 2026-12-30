// Módulo Clínica (api/clinica del backend de QBD): pacientes, asistentes y la parte clínica del médico.
import { enviar, medicoVencido, query, tokenMedico } from '../medicos/api.js'

const sesiones = { paciente: { token: null, alVencer: null }, asistente: { token: null, alVencer: null } }

export function usarTokenClinica(tipo, token) {
  sesiones[tipo].token = token
}
/** Se llama cuando el servidor responde 401 con esa sesión (vencida o revocada). */
export function alVencerClinica(tipo, fn) {
  sesiones[tipo].alVencer = fn
}

const libre = (metodo, ruta, cuerpo) => enviar(metodo, `clinica/${ruta}`, cuerpo)
const pac = (metodo, ruta, cuerpo) => enviar(metodo, `clinica/paciente/${ruta}`, cuerpo, sesiones.paciente)
/** Médico (con su sesión del portal) o su asistente. */
const prof = (metodo, ruta, cuerpo) =>
  enviar(metodo, `clinica/profesional/${ruta}`, cuerpo, tokenMedico() ? { token: tokenMedico(), alVencer: medicoVencido } : sesiones.asistente)
/** Datos de apoyo de la agenda: si el servidor los rechaza no se cierra la sesión (la API responde 401 también a una ruta que aún no conoce). */
const extra = (metodo, ruta, cuerpo) => enviar(metodo, `clinica/profesional/${ruta}`, cuerpo, { token: tokenMedico() ?? sesiones.asistente.token })

export const clinicaApi = {
  // Sin sesión
  medicos: () => libre('GET', 'medicos'),
  /** { cmp, sedeId, desde, dias }. Sin cmp: consulta general. */
  horas: (f) => libre('GET', `horas${query(f)}`),
  reservarSinCuenta: (d) => libre('POST', 'citas', d),
  /** Con correo y sin código devuelve { confirmarCorreo: true }: se envió el código y aún no hay cuenta. */
  registrar: (d) => libre('POST', 'paciente/registro', d),
  loginPaciente: (documento, contrasena) => libre('POST', 'paciente/login', { documento, contrasena }),
  pedirEnlace: (documento) => libre('POST', 'paciente/recuperar', { documento }),
  nuevaClave: (token, contrasena) => libre('POST', 'paciente/nueva-clave', { token, contrasena }),
  loginAsistente: (documento, contrasena) => libre('POST', 'asistente/login', { documento, contrasena }),

  // Paciente
  perfil: () => pac('GET', 'perfil'),
  /** Si cambia el correo responde igual que registrar: primero hay que confirmarlo. */
  editarPerfil: (d) => pac('PUT', 'perfil', d),
  contrasenaPaciente: (actual, nueva) => pac('POST', 'contrasena', { actual, nueva }),
  misCitas: () => pac('GET', 'citas'),
  reservar: (d) => pac('POST', 'citas', d),
  cancelarCita: (id) => pac('POST', `citas/${id}/cancelar`),
  miHistoria: () => pac('GET', 'historia'),
  pedirReceta: (id, sedeId) => pac('POST', `recetas/${id}/pedir?sedeId=${sedeId}`),

  // Médico o asistente
  asistente: () => prof('GET', 'asistente'),
  contrasenaAsistente: (actual, nueva) => prof('POST', 'asistente/contrasena', { actual, nueva }),
  agenda: () => prof('GET', 'agenda'),
  guardarAgenda: (d) => prof('PUT', 'agenda', d),
  guardarTipos: (tipos) => prof('PUT', 'agenda/tipos', tipos),
  misHoras: (f) => prof('GET', `horas${query(f)}`),
  citas: (desde, hasta) => prof('GET', `citas${query({ desde, hasta })}`),
  reservarPara: (d) => prof('POST', 'citas', d),
  editarCita: (id, d) => prof('PUT', `citas/${id}`, d),
  bloquearDia: (fecha, bloquear) => prof('POST', 'agenda/bloqueo', { fecha, bloquear }),
  repetirCita: (id, fechas, horaEspecial) => prof('POST', `citas/${id}/repetir`, { fechas, horaEspecial }),
  cancelarFuturas: (id, motivo) => prof('POST', `citas/${id}/cancelar-futuras`, { motivo }),
  /** { fecha, motivo, bloquear } → las citas que se cancelaron */
  cancelarDia: (d) => prof('POST', 'agenda/cancelar-dia', d),
  notas: (desde, hasta) => extra('GET', `agenda/notas${query({ desde, hasta })}`),
  guardarNota: (fecha, texto) => prof('PUT', 'agenda/nota', { fecha, texto }),
  ficha: (id) => extra('GET', `pacientes/${id}/ficha`),
  guardarFicha: (id, d) => prof('PUT', `pacientes/${id}/ficha`, d),
  estadoCita: (id, estado, respuesta) => prof('PATCH', `citas/${id}`, { estado, respuesta }),
  pacientes: (texto) => prof('GET', `pacientes${query({ texto })}`),
  /** Pacientes de Gestión de Pedidos en las sedes del médico que aún no están en su lista (documento oculto). */
  pacientesDeSede: (texto) => extra('POST', 'pacientes/sede', { texto }),
  /** { documento, nombre, telefono } del que se eligió en esa búsqueda. */
  pacienteDeSede: (id) => extra('GET', `pacientes/sede/${id}`),
  nombrePorDocumento: (documento) => prof('POST', 'pacientes/documento', { documento }),
  verificar: (id) => prof('POST', `pacientes/${id}/verificar`),

  // Solo el médico
  historia: (id) => prof('GET', `pacientes/${id}/historia`),
  antecedentes: (id, d) => prof('PUT', `pacientes/${id}/antecedentes`, d),
  atender: (d) => prof('POST', 'atenciones', d),
  editarAtencion: (id, d) => prof('PUT', `atenciones/${id}`, d),
  recetar: (d) => prof('POST', 'recetas', d),
  enviarReceta: (id, sedeId) => prof('POST', `recetas/${id}/enviar?sedeId=${sedeId}`),
  anularReceta: (id) => prof('POST', `recetas/${id}/anular`),
  asistentes: () => prof('GET', 'asistentes'),
  crearAsistente: (d) => prof('POST', 'asistentes', d),
  restablecerAsistente: (id) => prof('POST', `asistentes/${id}/contrasena`),
  activarAsistente: (id, valor) => prof('PATCH', `asistentes/${id}/activo?valor=${valor}`),
}
