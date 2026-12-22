import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'
import { useMedico } from './sesion.jsx'
import { MensajeError } from './Portal.jsx'
import { colorEstado, enlaceWhatsappSede, ESTADOS, fecha, nombrePropio, soles } from './formato.js'
import { BotonRepetir, GuardarFrecuente, lineasDePedido, Seguimiento, useLlevarAlCarrito } from './Repetir.jsx'

function Estado({ estado }) {
  const color = colorEstado(estado)
  return (
    <span className="md-estado" style={{ color, background: `${color}18`, borderColor: `${color}40` }}>
      {ESTADOS[estado]?.texto ?? estado}
    </span>
  )
}

/* Íconos pequeños del portal */
export const Ico = {
  caja: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  reloj: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z',
  check: 'M20 6L9 17l-5-5',
  flecha: 'M9 6l6 6-6 6',
  refrescar: 'M20 11a8 8 0 0 0-14.9-3.9L4 9M4 4v5h5M4 13a8 8 0 0 0 14.9 3.9L20 15M20 20v-5h-5',
  mas: 'M12 5v14M5 12h14',
  marcador: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z',
  usuario: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0',
  sede: 'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  correo: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 6l9 7 9-7',
  consultorio: 'M3 21h18M5 21V7l7-4 7 4v14M10 9h4M12 7v4M9 21v-5h6v5',
  lapiz: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  candado: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  salir: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10',
  camara: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
}
export function Icono({ d, tamano = 20 }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  )
}

const FILTROS = [
  ['todos', 'Todos', () => true],
  ['curso', 'En curso', (p) => !['ENTREGADO', 'ANULADO'].includes(p.estado)],
  ['entregados', 'Entregados', (p) => p.estado === 'ENTREGADO'],
  ['anulados', 'Anulados', (p) => p.estado === 'ANULADO'],
]

export function MisPedidos() {
  const [pedidos, setPedidos] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [filtro, setFiltro] = useState('todos')
  const { repetir, cargando: repitiendo, error: errorRepetir } = useLlevarAlCarrito()

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setPedidos(await api.misPedidos())
    } catch (e) {
      setError(e.message)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const lista = pedidos ?? []
  const contar = (k) => lista.filter(FILTROS.find((f) => f[0] === k)[2]).length
  const visibles = lista.filter(FILTROS.find((f) => f[0] === filtro)[2])

  return (
    <>
      <section className="md-encabezado">
        <div>
          <p>Portal de médicos</p>
          <h1>Mis pedidos</h1>
          <span>Sigue el estado de cada pedido y la respuesta de QBD.</span>
        </div>
        <div className="md-encabezado-acciones">
          <button type="button" className="md-btn-claro" onClick={cargar} disabled={cargando}>
            <span className={cargando ? 'md-girando' : ''}><Icono d={Ico.refrescar} tamano={18} /></span>
            {cargando ? 'Actualizando…' : 'Actualizar'}
          </button>
          <a href="#/medicos" className="md-btn md-btn-verde"><Icono d={Ico.mas} tamano={18} /> Nuevo pedido</a>
        </div>
      </section>

      {pedidos && pedidos.length > 0 && (
        <div className="md-cifras">
          {[
            ['todos', Ico.caja, 'Pedidos', 'azul'],
            ['curso', Ico.reloj, 'En curso', 'ambar'],
            ['entregados', Ico.check, 'Entregados', 'verde'],
          ].map(([k, d, t, tono]) => (
            <button key={k} type="button" className={`md-cifra md-cifra-${tono} ${filtro === k ? 'activo' : ''}`} onClick={() => setFiltro(k)} aria-pressed={filtro === k}>
              <span className="md-cifra-icono"><Icono d={d} tamano={22} /></span>
              <span><strong>{contar(k)}</strong><small>{t}</small></span>
            </button>
          ))}
        </div>
      )}

      {pedidos && pedidos.length > 0 && (
        <div className="md-pestanas" role="tablist" aria-label="Filtrar pedidos">
          {FILTROS.map(([k, t]) => (
            <button key={k} type="button" role="tab" aria-selected={filtro === k} className={filtro === k ? 'activo' : ''} onClick={() => setFiltro(k)}>
              {t} <span>{contar(k)}</span>
            </button>
          ))}
        </div>
      )}

      <MensajeError texto={error ?? errorRepetir} />
      {pedidos === null && !error && <p className="md-suave">Cargando pedidos…</p>}
      {pedidos?.length === 0 && (
        <div className="md-vacio md-tarjeta">
          <span className="md-vacio-icono"><Icono d={Ico.caja} tamano={30} /></span>
          <h2>Aún no tienes pedidos</h2>
          <p className="md-suave">Cuando hagas un pedido, aquí verás su estado y la respuesta de QBD.</p>
          <a href="#/medicos" className="md-btn">Ir al catálogo</a>
        </div>
      )}
      {pedidos?.length > 0 && visibles.length === 0 && (
        <div className="md-vacio md-tarjeta"><p className="md-suave">No hay pedidos en este grupo.</p></div>
      )}
      <ul className="md-lista">
        {visibles.map((p) => (
          <li key={p.id} className="md-pedido-item">
            <a href={`#/medicos/pedido/${p.id}`} className="md-pedido-fila" style={{ '--c': colorEstado(p.estado) }}>
              <span className="md-pedido-icono"><Icono d={Ico.caja} tamano={24} /></span>
              <div className="md-pedido-info">
                <div className="md-pedido-titulo">
                  <strong>Pedido #{p.id}</strong>
                  <Estado estado={p.estado} />
                </div>
                <p className="md-pedido-meta">
                  <span><Icono d={Ico.reloj} tamano={15} /> {fecha(p.fechaCreacion)}</span>
                  {p.sede && <span><Icono d={Ico.sede} tamano={15} /> Sede {nombrePropio(p.sede)}</span>}
                  <span><Icono d={Ico.caja} tamano={15} /> {p.cantidadItems} {p.cantidadItems === 1 ? 'producto' : 'productos'}</span>
                </p>
                {p.pacienteNombre && <p className="md-pedido-paciente"><Icono d={Ico.usuario} tamano={15} /> Paciente: <strong>{nombrePropio(p.pacienteNombre)}</strong></p>}
                {p.respuesta && <p className="md-respuesta">QBD: {p.respuesta}</p>}
              </div>
              <div className="md-pedido-lado">
                <small>Total</small>
                <strong>{soles(p.total)}</strong>
                <span>Ver detalle <Icono d={Ico.flecha} tamano={16} /></span>
              </div>
            </a>
            <div className="md-pedido-pie">
              <Seguimiento estado={p.estado} compacto />
              <BotonRepetir pedido={p} repetir={repetir} cargando={repitiendo} />
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

export function DetallePedido({ id }) {
  const { medico, confirmar } = useMedico()
  const [pedido, setPedido] = useState(null)
  const [error, setError] = useState(null)
  const [anulando, setAnulando] = useState(false)
  const { repetir, cargando: repitiendo, error: errorRepetir } = useLlevarAlCarrito()

  useEffect(() => {
    if (!Number.isFinite(id)) return setError('Pedido no válido.')
    let activo = true
    api
      .pedido(id)
      .then((p) => activo && setPedido(p))
      .catch((e) => activo && setError(e.message))
    return () => {
      activo = false
    }
  }, [id])

  function anular() {
    confirmar(
      '¿Anular este pedido?',
      'QBD ya no lo preparará. Esta acción no se puede deshacer.',
      async () => {
        setAnulando(true)
        setError(null)
        try {
          setPedido(await api.anular(id))
        } catch (e) {
          setError(e.message)
        } finally {
          setAnulando(false)
        }
      },
      { aceptar: 'Sí, anular', cancelar: 'No, mantenerlo', destructivo: true },
    )
  }

  const wa = pedido && pedido.estado !== 'ANULADO' ? enlaceWhatsappSede(pedido, medico) : null

  return (
    <>
      <a href="#/medicos/pedidos" className="md-volver">← Mis pedidos</a>
      <MensajeError texto={error ?? errorRepetir} />
      {!pedido && !error && <p className="md-suave">Cargando pedido…</p>}
      {pedido && (
        <div className="md-dos-columnas">
          <section className="md-tarjeta md-seccion">
            <div className="md-pedido-cab">
              <h1>Pedido #{pedido.id}</h1>
              <Estado estado={pedido.estado} />
            </div>
            <p className="md-suave">
              Creado el {fecha(pedido.fechaCreacion)}
              {pedido.fechaModificacion && pedido.fechaModificacion !== pedido.fechaCreacion ? ` · Actualizado el ${fecha(pedido.fechaModificacion)}` : ''}
            </p>
            <Seguimiento estado={pedido.estado} />
            {pedido.respuesta && <p className="md-respuesta">Mensaje de QBD: {pedido.respuesta}</p>}
            <div className="md-tabla-scroll">
            <table className="md-tabla">
              <thead>
                <tr><th>Producto</th><th>Cant.</th><th>P. unit.</th><th>Subtotal</th></tr>
              </thead>
              <tbody>
                {pedido.detalles.map((d) => (
                  <tr key={d.id}>
                    <td>
                      {d.producto}
                      {d.codigo && <small className="md-suave"> · {d.codigo}</small>}
                      {d.observacion && <small className="md-obs">{d.observacion}</small>}
                    </td>
                    <td>{d.cantidad}</td>
                    <td>{soles(d.precioUnitario)}</td>
                    <td>{soles(d.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td colSpan={3}>Total estimado</td><td>{soles(pedido.total)}</td></tr>
              </tfoot>
            </table>
            </div>
          </section>
          <aside className="md-tarjeta md-resumen">
            <h2>Datos del pedido</h2>
            {pedido.sede && <p className="md-resumen-fila"><span>Sede</span><strong>{pedido.sede}</strong></p>}
            <p className="md-resumen-fila"><span>Paciente</span><strong>{pedido.pacienteNombre ? nombrePropio(pedido.pacienteNombre) : 'Sin paciente'}</strong></p>
            {pedido.pacienteDni && <p className="md-resumen-fila"><span>Documento</span><strong>{pedido.pacienteDni}</strong></p>}
            {pedido.observacion && <p className="md-nota">Observación: {pedido.observacion}</p>}
            <BotonRepetir pedido={pedido} repetir={repetir} cargando={repitiendo} className="md-btn md-btn-ancho" />
            {pedido.detalles?.length > 0 && <GuardarFrecuente lineas={lineasDePedido(pedido)} />}
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="md-btn md-btn-ancho md-btn-verde">
                Avisar a la sede por WhatsApp
              </a>
            )}
            {pedido.estado === 'PENDIENTE' && (
              <button type="button" className="md-btn md-btn-ancho md-btn-fantasma md-btn-peligro-texto" onClick={anular} disabled={anulando}>
                {anulando ? 'Anulando…' : 'Anular pedido'}
              </button>
            )}
          </aside>
        </div>
      )}
    </>
  )
}
