import { ir } from '../rutas.js'
import { useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { MAX_CANTIDAD, MAX_OBS_ITEM, useMedico } from './sesion.jsx'
import { MensajeError } from './Portal.jsx'
import { Ico, Icono } from './Pedidos.jsx'
import { GuardarFrecuente } from './Repetir.jsx'
import { enlaceWhatsappSede, nombrePropio, soles } from './formato.js'

/* ------------------------------ Carrito ------------------------------ */
export function CarritoMedico() {
  const { items, totalUnidades, totalEstimado, hayPrecioPorConsultar, cambiarCantidad, cambiarObservacion, quitar, vaciar, confirmar } = useMedico()

  if (items.length === 0) {
    return (
      <div className="md-vacio md-tarjeta">
        <h1>Tu carrito está vacío</h1>
        <p className="md-suave">Agrega productos desde el catálogo para armar tu pedido.</p>
        <a href="/medicos" className="md-btn">Ir al catálogo</a>
      </div>
    )
  }

  return (
    <>
      <div className="md-cabecera">
        <h1>Carrito</h1>
        <button
          type="button"
          className="md-enlace md-enlace-peligro"
          onClick={() => confirmar('¿Vaciar el carrito?', 'Se quitarán todos los productos.', vaciar, { aceptar: 'Vaciar', destructivo: true })}
        >
          Vaciar carrito
        </button>
      </div>
      <div className="md-dos-columnas">
        <ul className="md-lista">
          {items.map((x) => (
            <li key={x.producto.id} className="md-tarjeta md-item">
              <div className="md-item-cab">
                <div>
                  <h3>{x.producto.producto}</h3>
                  <p className="md-suave">
                    {x.producto.codigo ? `${x.producto.codigo} · ` : ''}
                    {soles(x.producto.precio)} c/u
                  </p>
                </div>
                <button type="button" className="md-enlace md-enlace-peligro" onClick={() => confirmar('¿Quitar este producto?', `«${x.producto.producto}» saldrá de tu carrito.`, () => quitar(x.producto.id), { aceptar: 'Quitar', destructivo: true })} aria-label={`Quitar ${x.producto.producto}`}>
                  Quitar
                </button>
              </div>
              <div className="md-item-fila">
                <div className="md-cantidad" role="group" aria-label="Cantidad">
                  <button type="button" onClick={() => cambiarCantidad(x.producto.id, x.cantidad - 1)} disabled={x.cantidad <= 1} aria-label="Uno menos">−</button>
                  <input
                    type="number"
                    min={1}
                    max={MAX_CANTIDAD}
                    value={x.cantidad}
                    onChange={(e) => cambiarCantidad(x.producto.id, e.target.value)}
                    aria-label="Cantidad"
                  />
                  <button type="button" onClick={() => cambiarCantidad(x.producto.id, x.cantidad + 1)} disabled={x.cantidad >= MAX_CANTIDAD} aria-label="Uno más">+</button>
                </div>
                <strong>{x.producto.precio == null ? 'Consultar' : soles(x.producto.precio * x.cantidad)}</strong>
              </div>
              <div className="campo">
                <label htmlFor={`md-obs-${x.producto.id}`}>Observación (opcional)</label>
                <input
                  id={`md-obs-${x.producto.id}`}
                  value={x.observacion}
                  maxLength={MAX_OBS_ITEM}
                  onChange={(e) => cambiarObservacion(x.producto.id, e.target.value)}
                  placeholder="Ej. concentración, presentación, indicaciones"
                />
              </div>
            </li>
          ))}
        </ul>
        <aside className="md-tarjeta md-resumen">
          <h2>Resumen</h2>
          <p className="md-resumen-fila"><span>Productos</span><strong>{items.length}</strong></p>
          <p className="md-resumen-fila"><span>Unidades</span><strong>{totalUnidades}</strong></p>
          <p className="md-resumen-fila md-resumen-total"><span>Total estimado</span><strong>{soles(totalEstimado)}</strong></p>
          <p className="md-nota">
            Precio de tu lista. QBD confirma el precio final{hayPrecioPorConsultar ? ' y el de los productos "Consultar"' : ''}.
          </p>
          <a href="/medicos/confirmar" className="md-btn md-btn-ancho md-btn-verde">Continuar con el pedido</a>
          <a href="/medicos" className="md-btn md-btn-ancho md-btn-fantasma">Seguir agregando</a>
          <GuardarFrecuente lineas={items.map((x) => ({ productoId: x.producto.id, nombre: x.producto.producto, cantidad: x.cantidad, observacion: x.observacion }))} />
        </aside>
      </div>
    </>
  )
}

/* ------------------------------ Confirmar pedido ------------------------------ */
const DOC_VALIDO = /^[0-9A-Za-z]{8,12}$/ // AppMedicoReglas.DocumentoValido
const DNI = /^\d{8}$/
const PACIENTE_VACIO = { modo: 'registrado', busqueda: '', elegido: null, dni: '', nombre: '' }

/** Lo que falta corregir antes de enviar, o null si está bien (el paciente es opcional). */
function errorPaciente(p, puedeBuscar) {
  if (p.modo === 'registrado' && puedeBuscar) {
    return !p.elegido && p.busqueda.trim() ? 'Elige al paciente de la lista, o borra la búsqueda si el pedido no lleva paciente.' : null
  }
  const dni = p.dni.trim()
  const nombre = p.nombre.trim()
  if (dni && !DOC_VALIDO.test(dni)) return 'El documento del paciente debe tener entre 8 y 12 letras o números (DNI: 8 dígitos).'
  if (nombre && !dni) return 'Ingresa el DNI del paciente.'
  if (dni && !nombre) return 'Ingresa el nombre del paciente (puedes buscarlo con su DNI).'
  return null
}

export function Confirmar() {
  const { medico, items, totalEstimado, vaciar, avisar, confirmar, sugerido } = useMedico()
  const [sedes, setSedes] = useState([])
  const [sedeId, setSedeId] = useState(sugerido?.sedeId ?? medico?.sedeId ?? null)
  const [verTodasSedes, setVerTodasSedes] = useState(false)
  const [paciente, setPaciente] = useState(() => (sugerido?.paciente ? { ...PACIENTE_VACIO, modo: 'nuevo', ...sugerido.paciente } : PACIENTE_VACIO))
  const [observacion, setObservacion] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    api
      .sedes()
      .then((lista) => {
        setSedes(lista)
        setSedeId((actual) =>
          actual != null && lista.some((x) => x.id === actual) ? actual : lista.find((x) => x.registrado)?.id ?? lista[0]?.id ?? null,
        )
      })
      .catch((e) => setError(e.message))
  }, [])

  if (items.length === 0) {
    return (
      <div className="md-vacio md-tarjeta">
        <h1>No hay productos para pedir</h1>
        <a href="/medicos" className="md-btn">Ir al catálogo</a>
      </div>
    )
  }

  const registradas = sedes.filter((x) => x.registrado)
  const visibles = verTodasSedes || registradas.length === 0 ? sedes : registradas
  const sedeActual = sedes.find((x) => x.id === sedeId)
  const conBusqueda = medico?.buscarPacientes === true
  const sedePropia = sedeActual?.registrado === true
  const cambiarPaciente = (cambio) => setPaciente((p) => ({ ...p, ...cambio }))

  function elegirSede(id) {
    if (id === sedeId) return
    setSedeId(id)
    cambiarPaciente({ elegido: null }) // cada sede tiene sus pacientes
  }

  function enviar(e) {
    e.preventDefault()
    const buscarEnSede = conBusqueda && sedePropia
    const errorDePaciente = errorPaciente(paciente, buscarEnSede)
    if (errorDePaciente) return setError(errorDePaciente)
    const registrado = buscarEnSede && paciente.modo === 'registrado'
    setError(null)
    const unidades = items.reduce((s, x) => s + x.cantidad, 0)
    const nombre = registrado ? paciente.elegido?.nombre : paciente.nombre.trim()
    confirmar(
      '¿Enviar el pedido?',
      [`${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}`, `total estimado ${soles(totalEstimado)}`, sedeActual && `sede ${nombrePropio(sedeActual.nombre)}`, nombre && `paciente ${nombrePropio(nombre)}`].filter(Boolean).join(' · '),
      () => crear(registrado),
      { aceptar: 'Sí, enviar', cancelar: 'Revisar', verde: true },
    )
  }

  async function crear(registrado) {
    setEnviando(true)
    try {
      const pedido = await api.crearPedido({
        sedeId,
        pacienteId: registrado ? paciente.elegido?.id ?? null : null,
        pacienteNombre: registrado ? null : paciente.nombre.trim() || null,
        pacienteDni: registrado ? null : paciente.dni.trim() || null,
        observacion: observacion.trim() || null,
        items: items.map((x) => ({ productoId: x.producto.id, cantidad: x.cantidad, observacion: x.observacion.trim() || null })),
      })
      vaciar()
      ir(`/medicos/pedido?id=${pedido.id}`)
      const wa = enlaceWhatsappSede(pedido, medico)
      if (wa) {
        confirmar(
          '¡Pedido enviado!',
          `Tu pedido #${pedido.id} llegó a QBD. Avisa también a la sede ${pedido.sede ?? ''} por WhatsApp: el mensaje ya está escrito, solo toca enviar.`,
          () => window.open(wa, '_blank', 'noopener'),
          { aceptar: 'Abrir WhatsApp', cancelar: 'Ahora no', verde: true, tono: 'exito' },
        )
      } else {
        avisar('¡Pedido enviado!', `Tu pedido #${pedido.id} llegó a QBD. Puedes ver su estado en "Mis pedidos".`, { tono: 'exito' })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <section className="md-encabezado md-encabezado-pasos">
        <div>
          <a href="/medicos/carrito" className="md-volver-claro"><Icono d="M15 6l-6 6 6 6" tamano={16} /> Volver al carrito</a>
          <h1>Confirmar pedido</h1>
          <span>Revisa los datos y envíalo a QBD.</span>
        </div>
        <ol className="md-pasos" aria-label="Pasos del pedido">
          <li className="hecho"><b><Icono d={Ico.check} tamano={14} /></b>Carrito</li>
          <li className="actual"><b>2</b>Confirmar</li>
          <li><b>3</b>Enviado</li>
        </ol>
      </section>
      <div className="md-confirmar-grid">
        <div>
          {sedes.length > 1 && (
            <section className="md-tarjeta md-seccion md-paso">
              <h2><span className="md-paso-num">1</span>Sede <small>La sede de QBD que preparará tu pedido</small></h2>
              <div className="md-sedes-opciones" role="radiogroup" aria-label="Sede">
                {visibles.map((x) => (
                  <button key={x.id} type="button" role="radio" className={`md-sede-opcion ${x.id === sedeId ? 'activo' : ''}`} aria-checked={x.id === sedeId} onClick={() => elegirSede(x.id)}>
                    <span className="md-sede-opcion-icono"><Icono d={Ico.sede} tamano={20} /></span>
                    <span className="md-sede-opcion-texto">
                      <strong>{nombrePropio(x.nombre)}</strong>
                      <small>{x.registrado ? 'Tu sede' : 'Otra sede'}</small>
                    </span>
                    <span className="md-radio" aria-hidden="true" />
                  </button>
                ))}
              </div>
              {registradas.length > 0 && registradas.length < sedes.length && (
                <button type="button" className="md-enlace" onClick={() => setVerTodasSedes((v) => !v)}>
                  {verTodasSedes ? 'Ver solo mis sedes' : 'Ver todas las sedes'}
                </button>
              )}
            </section>
          )}

          <section className="md-tarjeta md-seccion md-paso">
            <h2><span className="md-paso-num">{sedes.length > 1 ? 2 : 1}</span>Paciente <small>Opcional</small></h2>
            {sugerido?.paciente && paciente.dni === sugerido.paciente.dni && paciente.nombre === sugerido.paciente.nombre && (
              <div className="md-sugerido">
                <span>Es el paciente del pedido #{sugerido.pedidoId}. ¿Es para otra persona?</span>
                <button type="button" className="md-enlace" onClick={() => setPaciente(PACIENTE_VACIO)}>Cambiar paciente</button>
              </div>
            )}
            {conBusqueda ? (
              <PacientePedido valor={paciente} alCambiar={cambiarPaciente} sedeId={sedeId} sedeNombre={sedeActual?.nombre} sedePropia={sedePropia} />
            ) : (
              <div className="campo-fila">
                <div className="campo">
                  <label htmlFor="md-pac-nombre">Nombre del paciente</label>
                  <input id="md-pac-nombre" value={paciente.nombre} maxLength={150} onChange={(e) => cambiarPaciente({ nombre: e.target.value })} />
                </div>
                <div className="campo">
                  <label htmlFor="md-pac-dni">DNI / CE / pasaporte</label>
                  <input id="md-pac-dni" value={paciente.dni} maxLength={12} onChange={(e) => cambiarPaciente({ dni: e.target.value.replace(/\s/g, '') })} />
                </div>
              </div>
            )}
          </section>

          <section className="md-tarjeta md-seccion md-paso">
            <h2><span className="md-paso-num">{sedes.length > 1 ? 3 : 2}</span>Observación <small>Opcional</small></h2>
            <div className="campo">
              <label htmlFor="md-obs" className="sr-only">Observación del pedido</label>
              <textarea id="md-obs" rows={3} maxLength={1000} value={observacion} onChange={(e) => setObservacion(e.target.value)} placeholder="Indicaciones para QBD sobre este pedido" />
            </div>
          </section>
        </div>

        <aside className="md-tarjeta md-resumen2">
          <div className="md-resumen2-cab">
            <h2>Resumen del pedido</h2>
            <span>{items.reduce((s, x) => s + x.cantidad, 0)} {items.reduce((s, x) => s + x.cantidad, 0) === 1 ? 'unidad' : 'unidades'}</span>
          </div>
          <ul className="md-resumen2-items">
            {items.map((x) => (
              <li key={x.producto.id}>
                <span className="md-resumen2-cant">{x.cantidad}×</span>
                <span className="md-resumen2-nombre">{x.producto.producto}</span>
                <strong>{x.producto.precio == null ? 'Consultar' : soles(x.producto.precio * x.cantidad)}</strong>
              </li>
            ))}
          </ul>
          {sedeActual && (
            <p className="md-resumen2-dato"><Icono d={Ico.sede} tamano={16} /> Sede {nombrePropio(sedeActual.nombre)}</p>
          )}
          <div className="md-resumen2-total"><span>Total estimado</span><strong>{soles(totalEstimado)}</strong></div>
          <MensajeError texto={error} />
          <button type="submit" className="md-btn md-btn-ancho md-btn-verde md-btn-enviar" disabled={enviando}>
            {enviando ? 'Enviando…' : <>Enviar pedido <Icono d="M5 12h14M13 6l6 6-6 6" tamano={18} /></>}
          </button>
          <a href="/medicos/carrito" className="md-resumen2-editar">Editar productos</a>
          <p className="md-nota">El precio final lo confirma QBD al preparar tu pedido.</p>
        </aside>
      </div>
    </form>
  )
}

/** Paciente del pedido: uno ya registrado en la sede o uno nuevo, con su DNI consultado en RENIEC. */
function PacientePedido({ valor, alCambiar, sedeId, sedeNombre, sedePropia }) {
  const enRegistrados = valor.modo === 'registrado' && sedePropia
  return (
    <div className="md-pila">
      {sedePropia ? (
        <div className="md-segmento" role="radiogroup" aria-label="Paciente">
          <button type="button" role="radio" aria-checked={enRegistrados} className={enRegistrados ? 'activo' : ''} onClick={() => alCambiar({ modo: 'registrado' })}>Ya registrado</button>
          <button type="button" role="radio" aria-checked={!enRegistrados} className={!enRegistrados ? 'activo' : ''} onClick={() => alCambiar({ modo: 'nuevo' })}>Nuevo paciente</button>
        </div>
      ) : sedeNombre === undefined ? null : (
        <p className="md-nota">No estás registrado en {sedeNombre}, por eso no se muestran sus pacientes. Ingresa los datos del paciente aquí.</p>
      )}
      {enRegistrados && sedeId !== null ? (
        <PacienteRegistrado valor={valor} alCambiar={alCambiar} sedeId={sedeId} sedeNombre={sedeNombre} />
      ) : (
        <PacienteNuevo valor={valor} alCambiar={alCambiar} sedeId={sedeId} />
      )}
    </div>
  )
}

function PacienteRegistrado({ valor, alCambiar, sedeId, sedeNombre }) {
  const [resultados, setResultados] = useState(null)
  const [reniec, setReniec] = useState(null) // { dni, nombre } si el DNI no está en la sede
  const [buscando, setBuscando] = useState(false)
  const [error, setError] = useState(null)
  const texto = valor.busqueda.trim()
  const doc = texto.replace(/\s/g, '')
  const esDoc = /\d/.test(texto)
  const buscable = esDoc ? DOC_VALIDO.test(doc) : doc.length >= 3
  const consulta = useRef(0)

  // Al cambiar lo escrito se limpian los resultados anteriores
  useEffect(() => {
    consulta.current++
    setResultados(null)
    setReniec(null)
    setError(null)
    setBuscando(false)
  }, [texto, sedeId])

  async function buscar() {
    if (!buscable || buscando) return
    const id = ++consulta.current
    setError(null)
    setReniec(null)
    setResultados(null)
    setBuscando(true)
    try {
      if (DNI.test(doc)) {
        // DNI: primero en los pacientes de la sede; si no está, RENIEC
        const res = await api.consultarDni(sedeId, doc)
        if (id !== consulta.current) return
        if (res.paciente) alCambiar({ elegido: res.paciente })
        else setReniec({ dni: doc, nombre: res.nombre })
      } else {
        const lista = await api.buscarPacientes(sedeId, esDoc ? doc : texto)
        if (id === consulta.current) setResultados(lista)
      }
    } catch (e) {
      if (id === consulta.current) setError(e.message)
    } finally {
      if (id === consulta.current) setBuscando(false)
    }
  }

  if (valor.elegido) {
    return (
      <div className="md-paciente md-paciente-elegido">
        <DatosPaciente p={valor.elegido} />
        <button type="button" className="md-enlace" onClick={() => alCambiar({ elegido: null, busqueda: '' })}>Cambiar</button>
      </div>
    )
  }

  const ayuda = texto && !buscable
    ? (esDoc ? 'Escribe el DNI completo (8 dígitos).' : 'Escribe al menos 3 letras.')
    : texto ? null : 'Escribe el DNI o el nombre y toca «Buscar».'

  return (
    <div className="md-pila">
      <div className="campo">
        <label htmlFor="md-pac-buscar">{sedeNombre ? `Pacientes de ${nombrePropio(sedeNombre)}` : 'Pacientes de tu sede'}</label>
        <div className="md-con-boton">
          <input
            id="md-pac-buscar"
            value={valor.busqueda}
            maxLength={80}
            onChange={(e) => alCambiar({ busqueda: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault() // no envía el pedido
                buscar()
              }
            }}
            placeholder="DNI o nombre del paciente"
            autoComplete="off"
          />
          <button type="button" className="md-btn md-btn-buscar" onClick={buscar} disabled={!buscable || buscando}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            {buscando ? 'Buscando…' : DNI.test(doc) ? 'Buscar DNI en RENIEC' : 'Buscar'}
          </button>
        </div>
        {ayuda && <small className="md-suave">{ayuda}</small>}
      </div>
      <MensajeError texto={error} />
      {reniec && (
        <div className="md-reniec">
          <span className="md-reniec-sello">RENIEC</span>
          <div>
            <strong>{nombrePropio(reniec.nombre)}</strong>
            <small>DNI {reniec.dni} · No está registrado en {sedeNombre ? nombrePropio(sedeNombre) : 'la sede'}</small>
          </div>
          <button type="button" className="md-btn md-btn-chico" onClick={() => alCambiar({ modo: 'nuevo', dni: reniec.dni, nombre: reniec.nombre })}>
            Usar este paciente
          </button>
        </div>
      )}
      {resultados?.length > 0 && (
        <ul className="md-pacientes">
          {resultados.map((p) => (
            <li key={p.id}>
              <button type="button" className="md-paciente" onClick={() => alCambiar({ elegido: p })}>
                <DatosPaciente p={p} />
                <span aria-hidden="true">›</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {resultados?.length >= 15 && <p className="md-nota">Se muestran los primeros 15. Escribe más del nombre para afinar.</p>}
      {resultados?.length === 0 && (
        <p className="md-nota">
          No encontramos a ese paciente en la sede.{' '}
          <button
            type="button"
            className="md-enlace"
            onClick={() => alCambiar(esDoc ? { modo: 'nuevo', dni: doc, nombre: '' } : { modo: 'nuevo', nombre: texto })}
          >
            Ingresarlo como nuevo paciente
          </button>
        </p>
      )}
    </div>
  )
}

function PacienteNuevo({ valor, alCambiar, sedeId }) {
  const [consultando, setConsultando] = useState(false)
  const [error, setError] = useState(null)
  const [verificado, setVerificado] = useState(null) // DNI cuyo nombre vino de RENIEC
  const dniActual = useRef(valor.dni)
  dniActual.current = valor.dni

  async function consultar() {
    const dni = valor.dni
    setError(null)
    setConsultando(true)
    try {
      const res = await api.consultarDni(sedeId, dni)
      if (dniActual.current !== dni) return
      if (res.paciente) {
        alCambiar({ modo: 'registrado', elegido: res.paciente })
      } else {
        alCambiar({ nombre: res.nombre })
        setVerificado(dni)
      }
    } catch (e) {
      if (dniActual.current === dni) setError(e.message)
    } finally {
      setConsultando(false)
    }
  }

  return (
    <div className="md-pila">
      <div className="campo">
        <label htmlFor="md-pac-dni">DNI / CE / pasaporte</label>
        <div className="md-con-boton">
          <input
            id="md-pac-dni"
            value={valor.dni}
            maxLength={12}
            onChange={(e) => {
              setError(null)
              alCambiar({ dni: e.target.value.replace(/\s/g, '') })
            }}
            placeholder="Ej. 45678912"
            autoComplete="off"
          />
          <button type="button" className="md-btn md-btn-fantasma" onClick={consultar} disabled={!DNI.test(valor.dni) || consultando}>
            {consultando ? 'Consultando…' : 'Consultar DNI'}
          </button>
        </div>
      </div>
      <MensajeError texto={error} />
      <div className="campo">
        <label htmlFor="md-pac-nombre">Nombre del paciente</label>
        <input id="md-pac-nombre" value={valor.nombre} maxLength={150} onChange={(e) => alCambiar({ nombre: e.target.value })} placeholder="Nombres y apellidos" />
        {verificado && verificado === valor.dni && <small className="md-ok">✓ Nombre según RENIEC</small>}
      </div>
    </div>
  )
}

function DatosPaciente({ p }) {
  return (
    <span className="md-paciente-datos">
      <strong>{nombrePropio(p.nombre)}</strong>
      {p.documento && <small className="md-suave">Doc. {p.documento}</small>}
    </span>
  )
}
