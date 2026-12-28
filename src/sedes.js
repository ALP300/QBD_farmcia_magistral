// Sedes de la web: los datos registrados en el sistema de QBD (api/web/sedes) sobre la lista de config.js.
import { useSyncExternalStore } from 'react'
import { SEDES } from './config.js'
import { API_URL } from './medicos/api.js'

let sedes = SEDES
const oyentes = new Set()

/** 'SICUANI' -> 'Sicuani' */
const comoNombre = (t) => t.trim().toLowerCase().replace(/(^|\s)\p{L}/gu, (l) => l.toUpperCase())

/** Une lo registrado en el sistema con la foto y la ciudad de config.js, en el orden de config.js y al final las nuevas. */
function unir(registradas) {
  const lugar = (id) => {
    const n = SEDES.findIndex((s) => s.id === id)
    return n < 0 ? SEDES.length : n
  }
  return registradas
    .map((r) => {
      const nombre = comoNombre(r.nombre)
      return {
        ciudad: nombre,
        ...SEDES.find((s) => s.id === r.id),
        id: r.id,
        nombre: `Sede ${nombre}`,
        direccion: r.direccion,
        telefono: r.telefono,
        horario: r.horario ?? [],
      }
    })
    .sort((a, b) => lugar(a.id) - lugar(b.id))
}

/** Pide las sedes a la API. Si falla, se queda la lista de config.js. */
export async function cargarSedes() {
  try {
    const res = await fetch(`${API_URL}/web/sedes`, { headers: { Accept: 'application/json' } })
    const lista = res.ok ? await res.json() : null
    if (!Array.isArray(lista) || lista.length === 0) return
    sedes = unir(lista)
    oyentes.forEach((f) => f())
  } catch {
    // sin conexión: queda el respaldo
  }
}

/** Sedes en este momento (para código fuera de componentes). */
export const sedesActuales = () => sedes

/** Sedes para un componente: se actualiza solo cuando responde la API. */
export const useSedes = () =>
  useSyncExternalStore((f) => {
    oyentes.add(f)
    return () => oyentes.delete(f)
  }, sedesActuales)
