// Cliente de la API de médicos y clínicas (api/app-medico del backend de QBD).
// Es la misma API que usa la app QBD Médicos.

/** URL de la API (termina en /api). Se puede cambiar con VITE_API_URL en un archivo .env. */
export const API_URL = (import.meta.env.VITE_API_URL || 'https://proy-back-qbd-fh31.onrender.com/api').trim().replace(/\/+$/, '')

const TIEMPO_ESPERA_MS = 30000

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

let token = null
let alExpirar = null

/** Token del médico con sesión (lo usa también el módulo Clínica). */
export const tokenMedico = () => token
/** El servidor rechazó el token del médico: cierra su sesión. */
export const medicoVencido = () => alExpirar?.()

export function usarToken(t) {
  token = t
}

/** Se llama cuando el servidor responde 401 con sesión iniciada (token vencido o revocado). */
export function alSesionInvalida(fn) {
  alExpirar = fn
}

/** Petición a la API. `ruta` va después de /api/. Sirve para todas las sesiones (médico, asistente, paciente). */
export async function enviar(metodo, ruta, cuerpo, { token, alVencer } = {}) {
  const controlador = new AbortController()
  const temporizador = setTimeout(() => controlador.abort(), TIEMPO_ESPERA_MS)
  let res
  try {
    res = await fetch(`${API_URL}/${ruta}`, {
      method: metodo,
      headers: {
        Accept: 'application/json',
        ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
      signal: controlador.signal,
    })
  } catch (e) {
    throw new ApiError(
      e?.name === 'AbortError'
        ? 'El servidor tardó demasiado en responder. Intenta de nuevo.'
        : 'No se pudo conectar con QBD. Revisa tu conexión a internet.',
      0,
    )
  } finally {
    clearTimeout(temporizador)
  }

  const texto = await res.text()
  let datos = null
  if (texto) {
    try {
      datos = JSON.parse(texto)
    } catch {
      datos = null
    }
  }

  if (!res.ok) {
    if (res.status === 401 && token) alVencer?.()
    const mensaje =
      (datos && (datos.message || datos.title)) ||
      (res.status === 401
        ? 'Tu sesión venció. Vuelve a iniciar sesión.'
        : res.status === 403
          ? 'No tienes permiso para esta acción.'
          : `Error del servidor (${res.status}).`)
    throw new ApiError(mensaje, res.status)
  }
  return datos
}

const pedir = (metodo, ruta, cuerpo) =>
  enviar(metodo, `app-medico/${ruta}`, cuerpo, { token, alVencer: ruta === 'login' ? undefined : alExpirar })

export function query(params) {
  const partes = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
  return partes.length ? `?${partes.join('&')}` : ''
}

export const api = {
  login: (cmp, contrasena) => pedir('POST', 'login', { cmp, contrasena }),
  perfil: () => pedir('GET', 'perfil'),
  editarPerfil: (datos) => pedir('PUT', 'perfil', datos),
  /** Foto JPG en base64 (sin el prefijo data:). */
  subirFoto: (foto) => pedir('PUT', 'perfil/foto', { foto }),
  quitarFoto: () => pedir('DELETE', 'perfil/foto'),
  cambiarContrasena: (actual, nueva) => pedir('POST', 'cambiar-contrasena', { actual, nueva }),

  /** { search, especialidad, categoria, soloFavoritos, pagina, tamano } */
  catalogo: (f) => pedir('GET', `catalogo${query(f)}`),
  especialidades: () => pedir('GET', 'catalogo/especialidades'),
  favorito: (productoId, valor) => pedir(valor ? 'PUT' : 'DELETE', `favoritos/${productoId}`),

  sedes: () => pedir('GET', 'sedes'),
  buscarPacientes: (sedeId, texto) => pedir('POST', 'pacientes/buscar', { sedeId, texto }),
  consultarDni: (sedeId, dni) => pedir('POST', 'pacientes/dni', { sedeId: sedeId ?? 0, dni }),
  crearPedido: (req) => pedir('POST', 'pedidos', req),
  misPedidos: () => pedir('GET', 'pedidos'),
  pedido: (id) => pedir('GET', `pedidos/${id}`),
  anular: (id) => pedir('POST', `pedidos/${id}/anular`),
}
