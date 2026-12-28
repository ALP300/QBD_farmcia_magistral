import { ir } from '../rutas.js'
import { useEffect, useState } from 'react'
import { api } from './api.js'
import { MAX_ITEMS, useMedico } from './sesion.jsx'
import { MensajeError } from './Portal.jsx'
import { Ico, Icono } from './Pedidos.jsx'
import { nombrePropio } from './formato.js'

/* Productos de un pedido o de una fórmula frecuente: { productoId, nombre, cantidad, observacion } */
export const lineasDePedido = (p) =>
  (p.detalles ?? []).map((d) => ({ productoId: d.productoId, nombre: d.producto, cantidad: d.cantidad, observacion: d.observacion ?? '' }))

/** Busca los productos en el catálogo actual del médico, para usar el precio de hoy. */
async function productosActuales(ids) {
  const faltan = new Set(ids.filter((id) => id != null))
  const hallados = new Map()
  for (let pagina = 1; faltan.size > 0 && pagina <= 25; pagina++) {
    const res = await api.catalogo({ pagina, tamano: 200 })
    for (const p of res.items) {
      if (faltan.delete(p.id)) hallados.set(p.id, p)
    }
    if (res.items.length === 0 || pagina * 200 >= res.total) break
  }
  return hallados
}

/** Lleva al carrito un pedido anterior (lo reemplaza) o una fórmula frecuente (la suma). */
export function useLlevarAlCarrito() {
  const { items, cargarCarrito, avisar, confirmar } = useMedico()
  const [cargando, setCargando] = useState(null) // clave de lo que se está cargando
  const [error, setError] = useState(null)

  async function llevar(clave, lineas, { reemplazar = false, sugerido = null } = {}) {
    setError(null)
    setCargando(clave)
    try {
      const actuales = await productosActuales(lineas.map((l) => l.productoId))
      const hay = lineas.filter((l) => actuales.has(l.productoId))
      const faltan = lineas.filter((l) => !actuales.has(l.productoId)).map((l) => l.nombre)
      if (hay.length === 0) {
        avisar('No se pudo cargar', 'Estos productos ya no están en tu catálogo. Consulta con QBD.', { tono: 'atencion' })
        return
      }
      if (!reemplazar && new Set([...items.map((x) => x.producto.id), ...hay.map((l) => l.productoId)]).size > MAX_ITEMS) {
        avisar('Carrito lleno', `Un pedido puede tener como máximo ${MAX_ITEMS} productos distintos.`, { tono: 'atencion' })
        return
      }
      cargarCarrito(
        hay.map((l) => ({ producto: actuales.get(l.productoId), cantidad: l.cantidad, observacion: l.observacion })),
        { reemplazar, sugerido },
      )
      ir('/medicos/carrito')
      if (faltan.length > 0) {
        avisar('Faltan productos', `Ya no están en tu catálogo y no se agregaron: ${faltan.join(', ')}.`, { tono: 'atencion' })
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setCargando(null)
    }
  }

  function repetir(pedido) {
    const conPaciente = pedido.pacienteNombre && pedido.pacienteDni
    const hacer = () =>
      llevar(`pedido-${pedido.id}`, lineasDePedido(pedido), {
        reemplazar: true,
        sugerido: {
          pedidoId: pedido.id,
          sedeId: pedido.sedeId ?? null,
          paciente: conPaciente ? { nombre: pedido.pacienteNombre, dni: pedido.pacienteDni } : null,
        },
      })
    if (items.length === 0) return hacer()
    confirmar('¿Reemplazar tu carrito?', `Tu carrito tiene productos. Se cambiarán por los del pedido #${pedido.id}.`, hacer, { aceptar: 'Sí, reemplazar' })
  }

  return { llevar, repetir, cargando, error }
}

export function BotonRepetir({ pedido, repetir, cargando, texto = 'Repetir pedido', className = 'md-btn md-btn-chico md-btn-suave' }) {
  const este = cargando === `pedido-${pedido.id}`
  if (!pedido.detalles?.length) return null
  return (
    <button type="button" className={className} disabled={cargando !== null} onClick={() => repetir(pedido)}>
      <span className={este ? 'md-girando' : ''}><Icono d={Ico.refrescar} tamano={16} /></span> {este ? 'Cargando…' : texto}
    </button>
  )
}

/* ------------------------------ Fórmulas frecuentes ------------------------------ */
// Se guardan en este navegador, por médico (sin datos de pacientes).
const claveFrecuentes = (cmp) => `qbd-medico-frecuentes-${cmp}`
const MAX_NOMBRE = 60
const MAX_FRECUENTES = 50

export function leerFrecuentes(cmp) {
  try {
    const v = JSON.parse(localStorage.getItem(claveFrecuentes(cmp)))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
/** true si se pudo guardar. */
function guardarFrecuentes(cmp, lista) {
  try {
    localStorage.setItem(claveFrecuentes(cmp), JSON.stringify(lista))
    return true
  } catch {
    return false
  }
}

/** Formulario para guardar los productos del carrito o de un pedido con un nombre. */
export function GuardarFrecuente({ lineas }) {
  const { medico, avisar, confirmar } = useMedico()
  const [abierto, setAbierto] = useState(false)
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState(null)

  function guardar(e) {
    e.preventDefault()
    const n = nombre.trim()
    if (!n) return setError('Escribe un nombre, por ejemplo «Melasma».')
    const lista = leerFrecuentes(medico.cmp)
    const igual = lista.find((f) => f.nombre.toLowerCase() === n.toLowerCase())
    if (!igual && lista.length >= MAX_FRECUENTES) return setError(`Puedes guardar hasta ${MAX_FRECUENTES}. Borra una que ya no uses.`)
    const hacer = () => {
      const nueva = { id: igual?.id ?? Date.now(), nombre: n, lineas }
      if (!guardarFrecuentes(medico.cmp, [nueva, ...lista.filter((f) => f !== igual)])) {
        return setError('Tu navegador no permitió guardarla.')
      }
      setAbierto(false)
      setNombre('')
      setError(null)
      avisar('Fórmula guardada', `«${n}» está en Fórmulas frecuentes, en este navegador.`, { tono: 'exito' })
    }
    if (igual) return confirmar('¿Reemplazarla?', `Ya tienes una fórmula llamada «${igual.nombre}».`, hacer, { aceptar: 'Reemplazar' })
    hacer()
  }

  if (!abierto) {
    return (
      <button type="button" className="md-btn md-btn-ancho md-btn-suave" onClick={() => setAbierto(true)}>
        <Icono d={Ico.marcador} tamano={17} /> Guardar como frecuente
      </button>
    )
  }
  return (
    <form className="md-guardar-frecuente" onSubmit={guardar}>
      <div className="campo">
        <label htmlFor="md-frec-nombre">Nombre de la fórmula</label>
        <input id="md-frec-nombre" autoFocus value={nombre} maxLength={MAX_NOMBRE} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Acné leve" autoComplete="off" />
      </div>
      <MensajeError texto={error} />
      <div className="md-guardar-botones">
        <button type="submit" className="md-btn md-btn-chico">Guardar</button>
        <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => { setAbierto(false); setError(null) }}>Cancelar</button>
      </div>
    </form>
  )
}

export function Frecuentes() {
  const { medico, confirmar } = useMedico()
  const { llevar, cargando, error } = useLlevarAlCarrito()
  const [lista, setLista] = useState(() => leerFrecuentes(medico.cmp))

  const borrar = (f) =>
    confirmar('¿Borrar esta fórmula?', `«${f.nombre}» se quitará de tus frecuentes.`, () => {
      const nueva = leerFrecuentes(medico.cmp).filter((x) => x.id !== f.id)
      if (guardarFrecuentes(medico.cmp, nueva)) setLista(nueva)
    }, { aceptar: 'Borrar', destructivo: true })

  return (
    <>
      <section className="md-encabezado">
        <div>
          <p>Portal de médicos</p>
          <h1>Fórmulas frecuentes</h1>
          <span>Tus combinaciones guardadas, listas para pedir.</span>
        </div>
      </section>
      <MensajeError texto={error} />
      {lista.length === 0 ? (
        <div className="md-vacio md-tarjeta">
          <span className="md-vacio-icono"><Icono d={Ico.marcador} tamano={30} /></span>
          <h2>Aún no guardas fórmulas</h2>
          <p className="md-suave">Arma un carrito y toca «Guardar como frecuente». También puedes hacerlo desde un pedido anterior.</p>
          <a href="/medicos" className="md-btn">Ir al catálogo</a>
        </div>
      ) : (
        <>
          <ul className="md-frecuentes">
            {lista.map((f) => (
              <li key={f.id} className="md-tarjeta md-frecuente">
                <div className="md-frecuente-cab">
                  <span><Icono d={Ico.marcador} tamano={20} /></span>
                  <h2>{f.nombre}</h2>
                  <button type="button" className="md-enlace md-enlace-peligro" onClick={() => borrar(f)} aria-label={`Borrar ${f.nombre}`}>Borrar</button>
                </div>
                <ul>
                  {f.lineas.map((l, n) => (
                    <li key={n}><b>{l.cantidad}×</b> <span>{l.nombre}{l.observacion && <small>{l.observacion}</small>}</span></li>
                  ))}
                </ul>
                <button type="button" className="md-btn md-btn-ancho" disabled={cargando !== null} onClick={() => llevar(`frec-${f.id}`, f.lineas)}>
                  {cargando === `frec-${f.id}` ? 'Agregando…' : 'Agregar al carrito'}
                </button>
              </li>
            ))}
          </ul>
          <p className="md-nota">Se guardan en este navegador. En otra computadora o celular tendrás que crearlas de nuevo.</p>
        </>
      )}
    </>
  )
}

/* ------------------------------ Seguimiento ------------------------------ */
const PASOS = [
  ['PENDIENTE', 'Enviado', 'QBD aún no lo revisa'],
  ['RECIBIDO', 'Recibido', 'QBD ya lo tiene'],
  ['EN PROCESO', 'En preparación', 'En el laboratorio'],
  ['LISTO', 'Listo', 'Ya puedes recogerlo'],
  ['ENTREGADO', 'Entregado', 'Pedido completado'],
]

/** Línea de avance del pedido según su estado real. `compacto` es la versión de la lista. */
export function Seguimiento({ estado, compacto = false }) {
  const actual = PASOS.findIndex((p) => p[0] === estado)
  if (actual < 0) return null // ANULADO u otro: ya lo dice la etiqueta
  const fin = actual === PASOS.length - 1
  return (
    <ol className={`md-avance ${compacto ? 'md-avance-compacto' : ''}`} aria-label={`Avance del pedido: ${PASOS[actual][1]}`}>
      {PASOS.map(([k, t, d], n) => (
        <li key={k} className={n < actual || fin ? 'hecho' : n === actual ? 'actual' : ''} aria-current={n === actual ? 'step' : undefined}>
          <i>{n < actual || fin ? <Icono d={Ico.check} tamano={compacto ? 11 : 16} /> : <b>{n + 1}</b>}</i>
          <span><strong>{t}</strong>{!compacto && n === actual && <small>{d}</small>}</span>
        </li>
      ))}
    </ol>
  )
}

/* ------------------------------ Historial por paciente ------------------------------ */
function agrupar(pedidos) {
  const grupos = new Map()
  for (const p of pedidos) {
    if (!p.pacienteNombre && !p.pacienteDni) continue
    const clave = p.pacienteDni ? `d:${p.pacienteDni}` : `n:${p.pacienteNombre.trim().toLowerCase()}`
    if (!grupos.has(clave)) grupos.set(clave, { clave, nombre: p.pacienteNombre, dni: p.pacienteDni, pedidos: [] })
    grupos.get(clave).pedidos.push(p) // vienen del más nuevo al más antiguo
  }
  return [...grupos.values()]
}
const sinTildes = (t) => (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const soloFecha = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

export function Pacientes() {
  const { repetir, cargando, error: errorRepetir } = useLlevarAlCarrito()
  const [pedidos, setPedidos] = useState(null)
  const [texto, setTexto] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    let activo = true
    api.misPedidos().then((l) => activo && setPedidos(l)).catch((e) => activo && setError(e.message))
    return () => { activo = false }
  }, [])

  const grupos = agrupar(pedidos ?? [])
  const palabras = sinTildes(texto).split(/\s+/).filter(Boolean)
  const visibles = grupos.filter((g) => palabras.every((w) => sinTildes(`${g.nombre ?? ''} ${g.dni ?? ''}`).includes(w)))

  return (
    <>
      <section className="md-encabezado">
        <div>
          <p>Portal de médicos</p>
          <h1>Mis pacientes</h1>
          <span>Qué le pediste a cada paciente y cuándo, para renovar su tratamiento.</span>
        </div>
      </section>
      <MensajeError texto={error ?? errorRepetir} />
      {pedidos === null && !error && <p className="md-suave">Cargando historial…</p>}
      {pedidos && grupos.length === 0 && (
        <div className="md-vacio md-tarjeta">
          <span className="md-vacio-icono"><Icono d={Ico.usuario} tamano={30} /></span>
          <h2>Aún no hay pacientes en tus pedidos</h2>
          <p className="md-suave">Cuando hagas un pedido con paciente, aquí verás su historial.</p>
        </div>
      )}
      {grupos.length > 0 && (
        <>
          <div className="campo md-hist-buscar">
            <label htmlFor="md-hist">Buscar paciente</label>
            <input id="md-hist" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nombre o documento" autoComplete="off" />
          </div>
          {visibles.length === 0 && <p className="md-suave">Ningún paciente coincide con tu búsqueda.</p>}
          <div className="md-hist">
            {visibles.map((g) => (
              <details key={g.clave} className="md-tarjeta">
                <summary>
                  <span className="md-hist-icono"><Icono d={Ico.usuario} tamano={22} /></span>
                  <span className="md-hist-nombre">
                    <strong>{g.nombre ? nombrePropio(g.nombre) : 'Sin nombre'}</strong>
                    <small>{g.dni ? `Documento ${g.dni} · ` : ''}Último pedido: {soloFecha(g.pedidos[0].fechaCreacion)}</small>
                  </span>
                  <span className="md-hist-num">{g.pedidos.length} {g.pedidos.length === 1 ? 'pedido' : 'pedidos'}</span>
                </summary>
                <ol>
                  {g.pedidos.map((p) => (
                    <li key={p.id}>
                      <div>
                        <p><strong>{soloFecha(p.fechaCreacion)}</strong> · <a href={`/medicos/pedido?id=${p.id}`}>Pedido #{p.id}</a>{p.estado === 'ANULADO' && <em> · Anulado</em>}</p>
                        <ul>{(p.detalles ?? []).map((d) => <li key={d.id}>{d.cantidad}× {d.producto}{d.observacion && <small> — {d.observacion}</small>}</li>)}</ul>
                      </div>
                      <BotonRepetir pedido={p} repetir={repetir} cargando={cargando} texto="Repetir" />
                    </li>
                  ))}
                </ol>
              </details>
            ))}
          </div>
          <p className="md-nota">Incluye tus últimos 200 pedidos.</p>
        </>
      )}
    </>
  )
}
