import { ir } from '../rutas.js'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { alSesionInvalida, api, usarToken } from './api.js'

// En la web la sesión se guarda en el navegador (localStorage). Se recomienda cerrar sesión en computadoras compartidas.
const CLAVE_SESION = 'qbd-medico-sesion'
const claveCarrito = (cmp) => `qbd-medico-carrito-${cmp}`

export const MAX_CANTIDAD = 999 // igual que el backend
export const MAX_ITEMS = 60
export const MAX_OBS_ITEM = 500

const leer = (clave) => {
  try {
    return JSON.parse(localStorage.getItem(clave))
  } catch {
    return null
  }
}
const guardar = (clave, valor) => {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    /* sin almacenamiento: dura mientras la pestaña esté abierta */
  }
}
const borrar = (clave) => {
  try {
    localStorage.removeItem(clave)
  } catch {
    /* nada */
  }
}

const vencida = (expira) => {
  const t = Date.parse(expira)
  return Number.isFinite(t) && t <= Date.now()
}

const limitar = (n) => Math.max(1, Math.min(MAX_CANTIDAD, Math.round(Number(n)) || 1))

const Ctx = createContext(null)

/** Sesión del médico o clínica, carrito de pedido y avisos/confirmaciones. */
export function SesionMedicoProvider({ children }) {
  const [medico, setMedico] = useState(() => {
    const s = leer(CLAVE_SESION)
    if (s?.token && !vencida(s.expira)) {
      usarToken(s.token)
      return s.medico
    }
    borrar(CLAVE_SESION)
    return null
  })
  const [items, setItems] = useState(() => (medico ? leer(claveCarrito(medico.cmp)) ?? [] : []))
  const [dialogo, setDialogo] = useState(null)
  /** Al repetir un pedido: { pedidoId, sedeId, paciente } para proponerlos en Confirmar. Solo en memoria. */
  const [sugerido, setSugerido] = useState(null)

  const salir = useCallback(() => {
    usarToken(null)
    setMedico(null)
    setItems([])
    setSugerido(null)
    borrar(CLAVE_SESION)
  }, [])

  /** Guarda el token y el perfil que devuelven login y cambiar-contraseña. */
  const actualizar = useCallback((res) => {
    usarToken(res.token)
    setMedico((previo) => {
      if (previo?.cmp !== res.medico.cmp) setItems(leer(claveCarrito(res.medico.cmp)) ?? [])
      return res.medico
    })
    guardar(CLAVE_SESION, { token: res.token, expira: res.expira, medico: res.medico })
  }, [])

  /** Guarda el perfil nuevo (datos o foto) sin tocar el token. */
  const actualizarPerfil = useCallback((p) => {
    setMedico((previo) => (previo ? p : previo))
    const s = leer(CLAVE_SESION)
    if (s) guardar(CLAVE_SESION, { ...s, medico: p })
  }, [])

  const ingresar = useCallback(
    async (cmp, contrasena) => {
      const res = await api.login(cmp.trim(), contrasena)
      actualizar(res)
    },
    [actualizar],
  )

  // Al abrir: refresca el perfil (si el token fue revocado, el 401 cierra la sesión)
  useEffect(() => {
    if (!medico) return
    api.perfil().then(actualizarPerfil).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    alSesionInvalida(() => salir())
    return () => alSesionInvalida(null)
  }, [salir])

  // Sin productos ya no aplica el paciente del pedido repetido
  useEffect(() => {
    if (items.length === 0) setSugerido(null)
  }, [items])

  // Carrito por médico, guardado en el navegador
  useEffect(() => {
    if (medico) guardar(claveCarrito(medico.cmp), items)
  }, [items, medico])

  const agregar = useCallback((p) => {
    setItems((prev) => {
      const i = prev.findIndex((x) => x.producto.id === p.id)
      if (i >= 0) {
        const copia = [...prev]
        copia[i] = { ...copia[i], cantidad: limitar(copia[i].cantidad + 1) }
        return copia
      }
      if (prev.length >= MAX_ITEMS) return prev
      return [...prev, { producto: p, cantidad: 1, observacion: '' }]
    })
  }, [])
  const cambiarCantidad = useCallback(
    (id, cantidad) => setItems((prev) => prev.map((x) => (x.producto.id === id ? { ...x, cantidad: limitar(cantidad) } : x))),
    [],
  )
  const cambiarObservacion = useCallback(
    (id, texto) =>
      setItems((prev) => prev.map((x) => (x.producto.id === id ? { ...x, observacion: texto.slice(0, MAX_OBS_ITEM) } : x))),
    [],
  )
  const quitar = useCallback((id) => setItems((prev) => prev.filter((x) => x.producto.id !== id)), [])
  const vaciar = useCallback(() => {
    setItems([])
    setSugerido(null)
  }, [])
  /** Lleva varios productos al carrito: reemplaza lo que había o lo suma. */
  const cargarCarrito = useCallback((nuevos, { reemplazar = false, sugerido: s = null } = {}) => {
    setItems((prev) => {
      const lista = reemplazar ? [] : [...prev]
      for (const n of nuevos) {
        const i = lista.findIndex((x) => x.producto.id === n.producto.id)
        const observacion = (n.observacion ?? '').slice(0, MAX_OBS_ITEM)
        if (i >= 0) {
          const juntas = [...new Set([lista[i].observacion, observacion].filter(Boolean))].join(' / ').slice(0, MAX_OBS_ITEM)
          lista[i] = { ...lista[i], cantidad: limitar(lista[i].cantidad + n.cantidad), observacion: juntas }
        } else if (lista.length < MAX_ITEMS) lista.push({ producto: n.producto, cantidad: limitar(n.cantidad), observacion })
      }
      return lista
    })
    if (reemplazar) setSugerido(s)
  }, [])
  /** Pone al día precio y nombre de los productos que ya están en el carrito. */
  const actualizarProductos = useCallback((lista) => {
    const porId = new Map(lista.map((p) => [p.id, p]))
    setItems((prev) => prev.map((x) => (porId.has(x.producto.id) ? { ...x, producto: porId.get(x.producto.id) } : x)))
  }, [])

  /** Aviso o confirmación con el estilo de QBD. */
  const avisar = useCallback((titulo, texto, opciones = {}) => setDialogo({ titulo, texto, ...opciones }), [])
  const confirmar = useCallback(
    (titulo, texto, alAceptar, opciones = {}) =>
      setDialogo({ titulo, texto, alAceptar, aceptar: 'Aceptar', cancelar: 'Cancelar', ...opciones }),
    [],
  )

  /** Cierra la sesión, preguntando antes. */
  const cerrarSesion = useCallback(
    () => confirmar('¿Cerrar sesión?', 'Tendrás que ingresar de nuevo con tu contraseña.', () => {
      salir()
      ir('/medicos')
    }, { aceptar: 'Cerrar sesión' }),
    [confirmar, salir],
  )

  const valor = useMemo(() => {
    const totalUnidades = items.reduce((s, x) => s + x.cantidad, 0)
    const totalEstimado = items.reduce((s, x) => s + (x.producto.precio ?? 0) * x.cantidad, 0)
    return {
      medico, ingresar, actualizar, actualizarPerfil, cerrarSesion,
      items, totalUnidades, totalEstimado,
      hayPrecioPorConsultar: items.some((x) => x.producto.precio == null),
      agregar, cambiarCantidad, cambiarObservacion, quitar, vaciar, actualizarProductos, cargarCarrito, sugerido,
      cantidadDe: (id) => items.find((x) => x.producto.id === id)?.cantidad ?? 0,
      avisar, confirmar,
    }
  }, [medico, ingresar, actualizar, actualizarPerfil, cerrarSesion, items, agregar, cambiarCantidad, cambiarObservacion, quitar, vaciar, actualizarProductos, cargarCarrito, sugerido, avisar, confirmar])

  return (
    <Ctx.Provider value={valor}>
      {children}
      {dialogo && <Dialogo d={dialogo} cerrar={() => setDialogo(null)} />}
    </Ctx.Provider>
  )
}

export function useMedico() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useMedico fuera de SesionMedicoProvider')
  return c
}

function Dialogo({ d, cerrar }) {
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && cerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [cerrar])
  const tono = d.tono ?? (d.alAceptar ? 'atencion' : 'info')
  return (
    <div className="md-dialogo-fondo" onClick={cerrar}>
      <div className={`md-dialogo md-tono-${tono}`} role="alertdialog" aria-modal="true" aria-labelledby="md-dialogo-t" onClick={(e) => e.stopPropagation()}>
        <h2 id="md-dialogo-t">{d.titulo}</h2>
        {d.texto && <p>{d.texto}</p>}
        <div className="md-dialogo-botones">
          {d.alAceptar ? (
            <>
              <button type="button" className="md-btn md-btn-fantasma" autoFocus={!!d.destructivo} onClick={cerrar}>{d.cancelar}</button>
              <button
                type="button"
                autoFocus={!d.destructivo}
                className={`md-btn ${d.destructivo ? 'md-btn-peligro' : d.verde ? 'md-btn-verde' : ''}`}
                onClick={() => {
                  cerrar()
                  d.alAceptar()
                }}
              >
                {d.aceptar}
              </button>
            </>
          ) : (
            <button type="button" autoFocus className="md-btn" onClick={cerrar}>Entendido</button>
          )}
        </div>
      </div>
    </div>
  )
}
