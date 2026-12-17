import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'
import { useMedico } from './sesion.jsx'
import { MensajeError } from './Portal.jsx'
import { colorEstado, enlaceWhatsappSede, ESTADOS, fecha, nombrePropio, soles } from './formato.js'

function Estado({ estado }) {
  const color = colorEstado(estado)
  return (
    <span className="md-estado" style={{ color, background: `${color}18`, borderColor: `${color}40` }}>
      {ESTADOS[estado]?.texto ?? estado}
    </span>
  )
}

export function MisPedidos() {
  const [pedidos, setPedidos] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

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
  const cuenta = (e) => lista.filter((p) => p.estado === e).length
  const enCurso = lista.filter((p) => !['ENTREGADO', 'ANULADO'].includes(p.estado)).length

  return (
    <>
      <div className="md-cabecera">
        <h1>Mis pedidos</h1>
        <button type="button" className="md-btn md-btn-fantasma" onClick={cargar} disabled={cargando}>
          {cargando ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>
      {pedidos && pedidos.length > 0 && (
        <div className="md-resumenes">
          <div><strong>{lista.length}</strong><span>Pedidos</span></div>
          <div><strong>{enCurso}</strong><span>En curso</span></div>
          <div><strong>{cuenta('ENTREGADO')}</strong><span>Entregados</span></div>
        </div>
      )}
      <MensajeError texto={error} />
      {pedidos === null && !error && <p className="md-suave">Cargando pedidos…</p>}
      {pedidos?.length === 0 && (
        <div className="md-vacio md-tarjeta">
          <h2>Aún no tienes pedidos</h2>
          <p className="md-suave">Cuando hagas un pedido, aquí verás su estado y la respuesta de QBD.</p>
          <a href="#/medicos" className="md-btn">Ir al catálogo</a>
        </div>
      )}
      <ul className="md-lista">
        {lista.map((p) => (
          <li key={p.id}>
            <a href={`#/medicos/pedido/${p.id}`} className="md-tarjeta md-pedido">
              <div className="md-pedido-cab">
                <strong className="md-pedido-num">Pedido #{p.id}</strong>
                <Estado estado={p.estado} />
              </div>
              <p className="md-suave">
                {fecha(p.fechaCreacion)}
                {p.sede ? ` · Sede ${p.sede}` : ''}
                {` · ${p.cantidadItems} ${p.cantidadItems === 1 ? 'producto' : 'productos'}`}
              </p>
              {p.pacienteNombre && <p className="md-dato">Paciente: {nombrePropio(p.pacienteNombre)}</p>}
              {p.respuesta && <p className="md-respuesta">QBD: {p.respuesta}</p>}
              <p className="md-pedido-total">{soles(p.total)}</p>
            </a>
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
      <MensajeError texto={error} />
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
