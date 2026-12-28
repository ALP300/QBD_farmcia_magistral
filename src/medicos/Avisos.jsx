import { ir } from '../rutas.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { Ico, Icono } from './Pedidos.jsx'
import { ESTADOS, colorEstado } from './formato.js'

// Avisos de cambio de estado: funcionan mientras el portal está abierto en el navegador.
const CADA_MS = 120000
const MAX_AVISOS = 20
const TEXTO = {
  RECIBIDO: 'QBD recibió tu pedido.',
  'EN PROCESO': 'Tu pedido está en preparación.',
  LISTO: '¡Tu pedido está listo!',
  ENTREGADO: 'Tu pedido fue entregado.',
  ANULADO: 'QBD anuló tu pedido. Revisa el motivo.',
}

const leer = (k, def) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? def
  } catch {
    return def
  }
}
const guardar = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* sin almacenamiento */
  }
}
const puedeNotificar = () => 'Notification' in window

export function Campana({ cmp }) {
  const kEstados = `qbd-medico-estados-${cmp}`
  const kAvisos = `qbd-medico-avisos-${cmp}`
  const [avisos, setAvisos] = useState(() => leer(kAvisos, []))
  const [abierto, setAbierto] = useState(false)
  const [permiso, setPermiso] = useState(() => (puedeNotificar() ? Notification.permission : 'denied'))
  const caja = useRef(null)

  const cambiar = useCallback((lista) => {
    guardar(kAvisos, lista)
    setAvisos(lista)
  }, [kAvisos])

  const revisar = useCallback(async () => {
    // En segundo plano solo consulta si el médico activó las notificaciones
    if (document.hidden && !(puedeNotificar() && Notification.permission === 'granted')) return
    let pedidos
    try {
      pedidos = await api.misPedidos()
    } catch {
      return
    }
    const previos = leer(kEstados, null)
    guardar(kEstados, Object.fromEntries(pedidos.map((p) => [p.id, p.estado])))
    if (!previos) return // primera vez: solo toma nota de cómo está cada pedido
    const nuevos = pedidos
      .filter((p) => previos[p.id] && previos[p.id] !== p.estado && TEXTO[p.estado])
      .filter((p) => !(p.estado === 'ANULADO' && /^Anulado por el médico/i.test(p.respuesta ?? '')))
      .map((p) => ({ clave: `${p.id}-${p.estado}`, id: p.id, estado: p.estado, leido: false }))
    if (nuevos.length === 0) return
    cambiar([...nuevos, ...leer(kAvisos, []).filter((a) => !nuevos.some((n) => n.clave === a.clave))].slice(0, MAX_AVISOS))
    if (puedeNotificar() && Notification.permission === 'granted') {
      for (const a of nuevos) {
        try {
          const n = new Notification(`Pedido #${a.id}`, { body: TEXTO[a.estado], icon: 'favicon.png', tag: a.clave })
          n.onclick = () => {
            window.focus()
            ir(`/medicos/pedido?id=${a.id}`)
            n.close()
          }
        } catch {
          /* algunos celulares no permiten notificaciones de páginas web */
        }
      }
    }
  }, [cambiar, kAvisos, kEstados])

  useEffect(() => {
    revisar()
    const t = setInterval(revisar, CADA_MS)
    const alVolver = () => !document.hidden && revisar()
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [revisar])

  useEffect(() => {
    if (!abierto) return
    const fuera = (e) => !caja.current?.contains(e.target) && setAbierto(false)
    const esc = (e) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', esc)
    }
  }, [abierto])

  const sinLeer = avisos.filter((a) => !a.leido).length
  function alternar() {
    if (abierto && sinLeer > 0) cambiar(avisos.map((a) => ({ ...a, leido: true })))
    setAbierto(!abierto)
  }
  function abrirAviso(a) {
    cambiar(avisos.map((x) => (x.clave === a.clave ? { ...x, leido: true } : x)))
    setAbierto(false)
  }

  return (
    <div className="campana" ref={caja}>
      <button type="button" className="accion-carrito" onClick={alternar} aria-expanded={abierto} aria-label={`Avisos, ${sinLeer} sin leer`} title="Avisos">
        <Icono d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9zM10 20a2.2 2.2 0 0 0 4 0" tamano={22} />
        {sinLeer > 0 && <span className="accion-carrito-num">{sinLeer}</span>}
      </button>
      {abierto && (
        <div className="campana-panel">
          <strong className="campana-titulo">Avisos de tus pedidos</strong>
          {avisos.length === 0 ? (
            <p className="campana-vacio">Aquí verás cuando un pedido cambie de estado o esté listo.</p>
          ) : (
            <ul>
              {avisos.map((a) => (
                <li key={a.clave}>
                  <a href={`/medicos/pedido?id=${a.id}`} className={a.leido ? '' : 'nuevo'} onClick={() => abrirAviso(a)}>
                    <span style={{ color: colorEstado(a.estado) }}><Icono d={a.estado === 'LISTO' || a.estado === 'ENTREGADO' ? Ico.check : Ico.caja} tamano={18} /></span>
                    <span><strong>Pedido #{a.id} · {ESTADOS[a.estado]?.texto}</strong><small>{TEXTO[a.estado]}</small></span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {permiso === 'default' && (
            <button type="button" className="md-btn md-btn-chico md-btn-ancho" onClick={async () => setPermiso(await Notification.requestPermission())}>
              Avisarme en este equipo
            </button>
          )}
          {permiso === 'granted' && <p className="campana-nota">Notificaciones activadas. Deja el portal abierto para recibirlas.</p>}
        </div>
      )}
    </div>
  )
}
