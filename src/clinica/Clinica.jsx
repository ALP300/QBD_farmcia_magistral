import { useEffect, useMemo, useState } from 'react'
import { ir } from '../rutas.js'
import { useMedico } from '../medicos/sesion.jsx'
import { Avatar, CampoContrasena, FormContrasena, MensajeError } from '../medicos/Portal.jsx'
import { ESTADOS, nombrePropio } from '../medicos/formato.js'
import '../medicos/medicos.css'
import { clinicaApi } from './api.js'
import { useClinica } from './sesion.jsx'
import { useSedes } from '../sedes.js'
import { Atenciones, citaAbierta, detalleFormula, ElegirHora, Espera, EstadoCita, fechaCorta, fechaLarga, hora12, hoy, nombreLugar, useDatos, Ventana, VerReceta } from './comun.jsx'

/**
 * Clínica para pacientes: /clinica (médicos), /clinica/reservar?cmp= (sin cmp: consulta general),
 * /clinica/ingresar, /clinica/registro, /clinica/citas, /clinica/pedido, /clinica/historial y /clinica/cuenta.
 */
export default function Clinica({ ruta }) {
  const { paciente, entrarPaciente, cerrarPaciente } = useClinica()
  const sub = ruta.partes[1] ?? ''
  const volver = destinoSeguro(ruta.query.volver, sub)
  const cambiar = async (actual, nueva) => entrarPaciente(await clinicaApi.contrasenaPaciente(actual, nueva))

  if (paciente?.debeCambiarContrasena) {
    return <Marco><FormContrasena titulo="Crea tu contraseña" intro="QBD te dio una contraseña temporal. Para continuar, crea una propia." etiquetaActual="Contraseña temporal" cambiar={cambiar}
      pie={<button type="button" className="md-enlace md-centro" onClick={cerrarPaciente}>Cerrar sesión</button>} /></Marco>
  }
  if (sub === '') return <Medicos paciente={paciente} />
  if (sub === 'reservar') return <Marco sub={sub}><Reservar key={ruta.query.cmp ?? ''} cmp={ruta.query.cmp} /></Marco>
  if (!paciente) return <Marco>{sub === 'registro' ? <Registro volver={volver} /> : <Ingresar volver={volver} />}</Marco>
  return (
    <Marco sub={sub}>
      {sub === 'pedido' ? <Pedido /> : sub === 'historial' ? <Historial /> : sub === 'cuenta' ? <Cuenta cambiar={cambiar} /> : <MisCitas />}
    </Marco>
  )
}

/** Solo se vuelve a páginas de la propia clínica. */
const destinoSeguro = (v, sub) =>
  typeof v === 'string' && /^\/clinica(\/|$)/.test(v) ? v : ['pedido', 'historial', 'cuenta'].includes(sub) ? `/clinica/${sub}` : '/clinica/citas'

const PESTANAS = [['', 'Reservar'], ['citas', 'Mis citas'], ['pedido', 'Hacer pedido'], ['historial', 'Mi historial'], ['cuenta', 'Mi cuenta']]
function Pestanas({ sub }) {
  const { paciente, cerrarPaciente } = useClinica()
  if (!paciente) return null
  const actual = sub === 'reservar' ? '' : PESTANAS.some(([r]) => r === sub) ? sub : 'citas'
  return (
    <nav className="cl-tabs" aria-label="Mi clínica">
      {PESTANAS.map(([r, t]) => <a key={t} href={`/clinica${r && `/${r}`}`} className={actual === r ? 'activo' : ''}>{t}</a>)}
      <button type="button" className="cl-salir" onClick={cerrarPaciente}>Cerrar sesión</button>
    </nav>
  )
}
function Marco({ sub, children }) {
  return <div className="md"><div className="contenedor md-cuerpo">{sub !== undefined && <Pestanas sub={sub} />}{children}</div></div>
}

/* ------------------------------ Médicos ------------------------------ */
const lugares = (m) => (m.sedes.some((s) => s == null) ? m.consultorio || 'Atiende en su consultorio' : 'Atiende en sedes de QBD')

function Medicos({ paciente }) {
  const d = useDatos(() => clinicaApi.medicos())
  return (
    <>
      <section className="cl-hero">
        <div className="contenedor">
          <span className="md-pildora">Clínica QBD</span>
          <h1>Reserva tu consulta dermatológica</h1>
          <p>Elige a tu médico o toma la primera hora disponible. No necesitas crear una cuenta para reservar.</p>
          <div className="cl-fila">
            {!paciente && <a className="btn btn-verde" href="/clinica/registro?volver=/clinica">Crear mi cuenta</a>}
            <a className={`btn ${paciente ? 'btn-verde' : 'btn-blanco'}`} href="/clinica/pedido">Pedir mi receta</a>
          </div>
          {!paciente && <p className="cl-hero-ingreso">¿Ya tienes cuenta? <a href="/medicos?tipo=paciente">Inicia sesión</a></p>}
        </div>
      </section>
      <Marco sub="">
        <Espera d={d} texto="Buscando médicos disponibles…" />
        {d.datos?.length === 0 && (
          <div className="md-tarjeta md-vacio"><strong>Por ahora no hay médicos con reservas abiertas</strong><p className="md-suave">Escríbenos y te ayudamos a encontrar una consulta.</p><a className="md-btn" href="/contacto">Contactar a QBD</a></div>
        )}
        {d.datos?.length > 0 && (
          <>
            <div className="md-tarjeta cl-general">
              <div><h2>Consulta general</h2><p className="md-suave">Eliges el día y la hora, y te atiende un médico disponible.</p></div>
              <a className="md-btn md-btn-verde" href="/clinica/reservar">Ver horas disponibles</a>
            </div>
            <h2>Elige a tu médico</h2>
            <p className="md-suave md-titulo">Tu consulta será siempre con el médico que elijas.</p>
            <div className="cl-medicos">
              {d.datos.map((m) => (
                <article key={m.cmp} className="md-tarjeta cl-medico">
                  <div className="cl-fila"><Avatar nombre={m.nombre} foto={m.fotoUrl} tamano={60} /><div><h3>{nombrePropio(m.nombre)}</h3><span className="md-suave">{nombrePropio(m.especialidad)}</span></div></div>
                  {m.presentacion && <p className="md-suave">{m.presentacion}</p>}
                  <p className="md-suave">{lugares(m)}</p>
                  <a className="md-btn md-btn-ancho" href={`/clinica/reservar?cmp=${encodeURIComponent(m.cmp)}`}>Reservar</a>
                </article>
              ))}
            </div>
          </>
        )}
      </Marco>
    </>
  )
}

/* ------------------------------ Reservar ------------------------------ */
const PENDIENTE = 'qbd-reserva-pendiente'
/** Lo elegido antes de ingresar se recupera al volver (solo esta pestaña). */
function leerPendiente(cmp) {
  try {
    const r = JSON.parse(sessionStorage.getItem(PENDIENTE))
    sessionStorage.removeItem(PENDIENTE)
    return r && (r.cmp ?? null) === (cmp ?? null) ? r : null
  } catch {
    return null
  }
}

function Reservar({ cmp }) {
  const { paciente } = useClinica()
  const { confirmar, avisar } = useMedico()
  const [previa] = useState(() => leerPendiente(cmp))
  const [hora, setHora] = useState(previa?.hora ?? null)
  const [motivo, setMotivo] = useState(previa?.motivo ?? '')
  const [lugar, setLugar] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [datos, setDatos] = useState({ documento: '', nombre: '', telefono: '', acepta: false }) // sin cuenta
  const [lista, setLista] = useState(null)
  const medicos = useDatos(() => clinicaApi.medicos())
  const horas = useDatos(() => clinicaApi.horas({ cmp, dias: 31 }), [cmp])
  const medico = medicos.datos?.find((m) => m.cmp === cmp)
  const todos = useMemo(() => [...new Set((horas.datos ?? []).flatMap((d) => d.horas.map((h) => h.lugar)))], [horas.datos])
  const dias = useMemo(() => (horas.datos ?? []).map((d) => ({ ...d, horas: d.horas.filter((h) => !lugar || h.lugar === lugar) })).filter((d) => d.horas.length), [horas.datos, lugar])
  const quien = cmp ? nombrePropio(medico?.nombre ?? '') || 'el médico elegido' : 'un médico disponible'

  function enviar(e) {
    e.preventDefault()
    if (!hora) return setError('Elige el día y la hora.')
    setError(null)
    if (!paciente) {
      if (!datos.documento.trim() || !datos.nombre.trim() || !datos.telefono.trim()) return setError('Escribe tu documento, tu nombre y tu celular.')
      if (!datos.acepta) return setError('Para reservar debes aceptar el uso de tus datos.')
    }
    confirmar('¿Reservar esta cita?', `${fechaLarga(hora.fecha)}, ${hora12(hora.hora)}, con ${quien}. ${nombreLugar(hora.lugar)}.${paciente ? '' : ` Te llamaremos al ${datos.telefono.trim()}.`}`, reservar, { aceptar: 'Sí, reservar', verde: true })
  }
  function ingresar() {
    try { sessionStorage.setItem(PENDIENTE, JSON.stringify({ cmp: cmp ?? null, hora, motivo })) } catch { /* tendrá que elegir otra vez */ }
    ir(`/clinica/ingresar?volver=${encodeURIComponent(`/clinica/reservar${cmp ? `?cmp=${cmp}` : ''}`)}`)
  }
  async function reservar() {
    setEnviando(true)
    try {
      const cita = { cmp: cmp ?? null, fecha: hora.fecha, hora: hora.hora, sedeId: hora.sedeId, motivo }
      if (!paciente) {
        setLista(await clinicaApi.reservarSinCuenta({ ...cita, ...datos }))
        return window.scrollTo({ top: 0, behavior: 'instant' })
      }
      const c = await clinicaApi.reservar(cita)
      ir('/clinica/citas')
      avisar('Cita reservada', `${fechaLarga(c.fecha)}, ${hora12(c.hora)}, con ${nombrePropio(c.medico)}. El consultorio la confirmará; revisa el estado en Mis citas.`, { tono: 'exito' })
    } catch (err) {
      setError(err.message)
      setHora(null)
      horas.recargar()
      setEnviando(false)
    }
  }

  if (lista) {
    return (
      <section className="md-tarjeta md-angosto">
        <h1>Tu cita está reservada</h1>
        <p><strong>{fechaLarga(lista.fecha)}, {hora12(lista.hora)}</strong><br />Con {nombrePropio(lista.medico)}<br />{nombreLugar(lista.lugar)}</p>
        <p>Te llamaremos al <strong>{datos.telefono.trim()}</strong> para confirmarla. Lleva tu documento a la consulta.</p>
        <p className="md-nota">Toma una captura de esta pantalla. Para cambiar o cancelar tu cita, <a href="/contacto">escríbenos</a>.</p>
        <a className="md-btn md-btn-ancho" href="/clinica">Listo</a>
      </section>
    )
  }
  const poner = (k) => (e) => setDatos((x) => ({ ...x, [k]: e.target.value }))
  return (
    <form className="cl-pila" onSubmit={enviar} noValidate>
      <a href="/clinica" className="md-volver">← Médicos</a>
      <div className="cl-quien">
        {medico && <Avatar nombre={medico.nombre} foto={medico.fotoUrl} tamano={56} />}
        <div><h1>{cmp ? `Consulta con ${quien}` : 'Consulta general'}</h1><p className="md-suave">{cmp ? nombrePropio(medico?.especialidad) : 'Te asignamos un médico disponible a la hora que elijas.'}</p></div>
      </div>
      <section className="md-tarjeta cl-pila">
        <h2>Elige día y hora</h2>
        <Espera d={horas} texto="Buscando horas libres…" />
        {todos.length > 1 && <div className="campo" style={{ maxWidth: 320 }}><label htmlFor="rs-lugar">Lugar</label><select id="rs-lugar" value={lugar} onChange={(e) => { setLugar(e.target.value); setHora(null) }}><option value="">Todos</option>{todos.map((l) => <option key={l} value={l}>{nombreLugar(l)}</option>)}</select></div>}
        {horas.datos && <ElegirHora dias={dias} valor={hora} alElegir={setHora} vacio="No hay horas libres en los próximos días." />}
        {cmp && medico?.consultorio && hora && hora.sedeId == null && <p className="md-suave">Consultorio: {medico.consultorio}</p>}
      </section>
      <section className="md-tarjeta campo"><label htmlFor="rs-motivo">¿Por qué consultas? (opcional)</label><textarea id="rs-motivo" rows="2" maxLength={500} placeholder="Ej.: manchas en el rostro" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></section>
      {!paciente && (
        <section className="md-tarjeta cl-pila">
          <div><h2>Tus datos</h2><p className="md-suave">No necesitas crear una cuenta. ¿Ya tienes una? <button type="button" className="md-enlace" onClick={ingresar}>Inicia sesión</button></p></div>
          <div className="cl-datos">
            <div className="campo"><label htmlFor="rs-doc">DNI o carné</label><input id="rs-doc" value={datos.documento} maxLength={12} onChange={poner('documento')} /></div>
            <div className="campo"><label htmlFor="rs-nom">Nombre completo</label><input id="rs-nom" value={datos.nombre} maxLength={200} autoComplete="name" onChange={poner('nombre')} /></div>
            <div className="campo"><label htmlFor="rs-tel">Celular</label><input id="rs-tel" type="tel" value={datos.telefono} maxLength={20} autoComplete="tel" onChange={poner('telefono')} /></div>
          </div>
          <Consentimiento valor={datos.acepta} alCambiar={(v) => setDatos((x) => ({ ...x, acepta: v }))} />
        </section>
      )}
      <MensajeError texto={error} />
      <div className="cl-acciones"><button type="submit" className="md-btn md-btn-verde" disabled={enviando}>{enviando ? 'Reservando…' : 'Reservar cita'}</button></div>
    </form>
  )
}

/* ------------------------------ Ingreso y registro ------------------------------ */
function Consentimiento({ valor, alCambiar }) {
  return (
    <label className="cl-acepto">
      <input type="checkbox" checked={valor} onChange={(e) => alCambiar(e.target.checked)} />
      <span>Acepto que QBD Farmacia Magistral y el médico que me atienda guarden y usen mis datos personales y de salud para gestionar mis citas, mi historia clínica y mis recetas (Ley N.° 29733). Puedo pedir que los corrijan o eliminen en cualquier sede.</span>
    </label>
  )
}

function Ingresar({ volver }) {
  const { entrarPaciente } = useClinica()
  const [doc, setDoc] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  async function enviar(e) {
    e.preventDefault()
    if (!doc.trim() || !clave) return setError('Ingresa tu documento y tu contraseña.')
    setError(null)
    setCargando(true)
    try {
      entrarPaciente(await clinicaApi.loginPaciente(doc.trim(), clave))
      ir(volver)
    } catch (err) {
      setError(err.message)
      setCargando(false)
    }
  }
  return (
    <form className="md-tarjeta md-angosto" onSubmit={enviar} noValidate>
      <h1>Ingresa a tu cuenta</h1>
      <p className="md-suave">Para reservar, ver tus citas y tu historial.</p>
      <MensajeError texto={error} />
      <div className="campo"><label htmlFor="in-doc">DNI o carné</label><input id="in-doc" value={doc} maxLength={12} autoComplete="username" onChange={(e) => setDoc(e.target.value)} /></div>
      <CampoContrasena id="in-clave" etiqueta="Contraseña" valor={clave} alCambiar={setClave} autoComplete="current-password" />
      <button type="submit" className="md-btn md-btn-ancho" disabled={cargando}>{cargando ? 'Ingresando…' : 'Ingresar'}</button>
      <p>¿Es tu primera vez? <a href={`/clinica/registro?volver=${encodeURIComponent(volver)}`}>Crea tu cuenta</a></p>
      <p className="md-nota">¿Olvidaste tu contraseña? Pide una nueva en una sede de QBD con tu documento. ¿Eres médico? <a href="/medicos">Ingresa al portal</a>.</p>
    </form>
  )
}

function Registro({ volver }) {
  const { entrarPaciente } = useClinica()
  const [f, setF] = useState({ documento: '', nombre: '', fechaNacimiento: '', telefono: '', correo: '', contrasena: '', repetir: '', acepta: false })
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const poner = (k) => (v) => setF((x) => ({ ...x, [k]: v }))
  const campo = (k, t, props = {}) => <div className="campo"><label htmlFor={`rg-${k}`}>{t}</label><input id={`rg-${k}`} value={f[k]} onChange={(e) => poner(k)(e.target.value)} {...props} /></div>
  async function enviar(e) {
    e.preventDefault()
    if (f.contrasena !== f.repetir) return setError('Las contraseñas no coinciden.')
    if (!f.acepta) return setError('Para registrarte debes aceptar el uso de tus datos.')
    setError(null)
    setCargando(true)
    try {
      const { repetir, ...d } = f
      entrarPaciente(await clinicaApi.registrar({ ...d, fechaNacimiento: f.fechaNacimiento || null }))
      ir(volver)
    } catch (err) {
      setError(err.message)
      setCargando(false)
    }
  }
  return (
    <form className="md-tarjeta md-angosto" onSubmit={enviar} noValidate>
      <h1>Crea tu cuenta</h1>
      {campo('documento', 'DNI o carné', { maxLength: 12, autoComplete: 'username' })}
      {campo('nombre', 'Nombre completo', { maxLength: 200, autoComplete: 'name' })}
      {campo('fechaNacimiento', 'Fecha de nacimiento', { type: 'date', max: hoy(), autoComplete: 'bday' })}
      {campo('telefono', 'Celular', { type: 'tel', maxLength: 20, autoComplete: 'tel' })}
      {campo('correo', 'Correo (opcional)', { type: 'email', maxLength: 120, autoComplete: 'email' })}
      <CampoContrasena id="rg-clave" etiqueta="Contraseña (mínimo 6 caracteres)" valor={f.contrasena} alCambiar={poner('contrasena')} autoComplete="new-password" />
      <CampoContrasena id="rg-rep" etiqueta="Repite la contraseña" valor={f.repetir} alCambiar={poner('repetir')} autoComplete="new-password" />
      <Consentimiento valor={f.acepta} alCambiar={poner('acepta')} />
      <MensajeError texto={error} />
      <button type="submit" className="md-btn md-btn-ancho md-btn-verde" disabled={cargando}>{cargando ? 'Creando…' : 'Crear cuenta'}</button>
      <p>¿Ya tienes cuenta? <a href={`/clinica/ingresar?volver=${encodeURIComponent(volver)}`}>Ingresa</a></p>
    </form>
  )
}

/* ------------------------------ Mis citas ------------------------------ */
function MisCitas() {
  const { confirmar, avisar } = useMedico()
  const d = useDatos(() => clinicaApi.misCitas())
  const cancelar = (c) => confirmar('¿Cancelar tu cita?', `${fechaLarga(c.fecha)}, ${hora12(c.hora)}, con ${nombrePropio(c.medico)}. Otra persona podrá tomar esa hora.`, async () => {
    try {
      const nueva = await clinicaApi.cancelarCita(c.id)
      d.poner(d.datos.map((x) => (x.id === c.id ? nueva : x)))
    } catch (e) {
      avisar('No se pudo cancelar', e.message)
    }
  }, { aceptar: 'Sí, cancelar', cancelar: 'Volver', destructivo: true })
  const lista = d.datos ?? []
  const proximas = lista.filter((c) => citaAbierta(c) && c.fecha >= hoy()).reverse()
  const anteriores = lista.filter((c) => !proximas.includes(c))
  const fila = (c) => (
    <article key={c.id} className="md-tarjeta cl-cita">
      <div className="cl-cita-hora">{fechaCorta(c.fecha).slice(0, 5)}<small>{hora12(c.hora)}</small></div>
      <div>
        <div className="cl-fila"><strong>{nombrePropio(c.medico)}</strong><EstadoCita estado={c.estado} /></div>
        <p className="md-suave">{fechaLarga(c.fecha)} · {nombreLugar(c.lugar)}</p>
        {c.motivo && <p className="cl-texto">{c.motivo}</p>}
        {c.respuesta && <p className="md-respuesta">{c.respuesta}</p>}
      </div>
      <div className="cl-cita-botones">{proximas.includes(c) && <button type="button" className="md-btn md-btn-chico md-btn-fantasma md-btn-peligro-texto" onClick={() => cancelar(c)}>Cancelar</button>}</div>
    </article>
  )
  return (
    <>
      <div className="md-cabecera"><h1>Mis citas</h1><a className="md-btn md-btn-verde" href="/clinica">+ Reservar</a></div>
      <Espera d={d} />
      {d.datos?.length === 0 && <div className="md-tarjeta md-vacio"><strong>Aún no tienes citas</strong><a className="md-btn" href="/clinica">Reservar mi consulta</a></div>}
      {proximas.length > 0 && <><h2 className="cl-dia-grupo">Próximas</h2><div className="cl-pila">{proximas.map(fila)}</div></>}
      {anteriores.length > 0 && <><h2 className="cl-dia-grupo">Anteriores</h2><div className="cl-pila">{anteriores.map(fila)}</div></>}
    </>
  )
}

/* ------------------------------ Hacer pedido ------------------------------ */
/** El paciente pide que QBD prepare una receta de su médico, o cotiza una de otro lado. */
function Pedido() {
  const { paciente } = useClinica()
  useVerificacion()
  return (
    <div className="cl-pila">
      <div><h1>Hacer pedido</h1><p className="md-suave">QBD prepara tu receta en la sede que elijas.</p></div>
      {paciente.verificado ? <RecetasPorPedir /> : (
        <section className="md-tarjeta"><h2>Recetas de tu médico en QBD</h2><p className="md-suave">Aparecerán aquí cuando verifiquemos tu identidad: muestra tu documento en tu consulta o en una sede de QBD.</p></section>
      )}
      <section className="md-tarjeta cl-general">
        <div><h2>¿Tienes una receta de otro médico?</h2><p className="md-suave">Envíanos la receta y te damos el precio por WhatsApp.</p></div>
        <a className="md-btn md-btn-verde" href="/formula-magistral">Cotizar mi receta</a>
      </section>
    </div>
  )
}

function RecetasPorPedir() {
  const d = useDatos(() => clinicaApi.miHistoria())
  const { avisar } = useMedico()
  const [pedir, setPedir] = useState(null)
  if (!d.datos) return <Espera d={d} />
  const recetas = d.datos.recetas.filter((r) => !r.anulada)
  return (
    <section className="md-tarjeta cl-pila">
      <h2>Recetas de tu médico en QBD</h2>
      {recetas.length === 0 && <p className="md-suave">Todavía no tienes recetas. Cuando tu médico te recete en QBD, podrás pedirla aquí.</p>}
      <ul className="cl-historia">
        {recetas.map((r) => {
          const pedida = r.pedidoMedicoId && r.pedidoEstado !== 'ANULADO'
          return (
            <li key={r.id}>
              <div className="cl-fila">
                <strong>Receta N° {r.id} · {fechaCorta(r.fecha)}</strong><span className="md-suave">{nombrePropio(r.medico)}</span>
                <span className="cl-derecha">
                  {pedida ? <span className="md-ok">Pedido #{r.pedidoMedicoId}: {ESTADOS[r.pedidoEstado]?.texto ?? r.pedidoEstado}</span>
                    : <button type="button" className="md-btn md-btn-chico md-btn-verde" onClick={() => setPedir(r)}>Pedir a QBD</button>}
                </span>
              </div>
              {r.items.map((i, n) => <p key={n} className="cl-texto">{i.descripcion}<br /><span className="md-suave">{detalleFormula(i)}</span></p>)}
            </li>
          )
        })}
      </ul>
      {pedir && <PedirReceta r={pedir} alCerrar={() => setPedir(null)} alPedir={(n) => {
        setPedir(null)
        d.recargar()
        avisar('Pedido enviado', `Tu pedido es el #${n.pedidoMedicoId}. QBD te llamará para confirmar el precio y la entrega.`, { tono: 'exito' })
      }} />}
    </section>
  )
}

function PedirReceta({ r, alCerrar, alPedir }) {
  const { paciente } = useClinica()
  const sedes = useSedes()
  const [sede, setSede] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  async function enviar(e) {
    e.preventDefault()
    if (!sede) return setError('Elige la sede.')
    setError(null)
    setEnviando(true)
    try {
      alPedir(await clinicaApi.pedirReceta(r.id, sede))
    } catch (err) {
      setError(err.message)
      setEnviando(false)
    }
  }
  return (
    <Ventana titulo="¿Pedir esta receta a QBD?" alCerrar={alCerrar}>
      <form className="cl-pila" onSubmit={enviar} noValidate>
        <p>Receta N° {r.id}, con {r.items.length} {r.items.length === 1 ? 'fórmula' : 'fórmulas'}. Todavía no pagas nada: te llamaremos al <strong>{paciente.telefono}</strong> para confirmar el precio y la entrega.</p>
        <div className="campo"><label htmlFor="pr-sede">Sede donde la recoges</label><select id="pr-sede" value={sede} onChange={(e) => setSede(e.target.value)}><option value="">Elige una sede…</option>{sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></div>
        <MensajeError texto={error} />
        <div className="cl-acciones"><button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button><button type="submit" className="md-btn md-btn-verde" disabled={enviando}>{enviando ? 'Enviando…' : 'Sí, pedir'}</button></div>
      </form>
    </Ventana>
  )
}

/* ------------------------------ Historial ------------------------------ */
/** Vuelve a consultar el perfil: puede que lo hayan verificado recién. */
function useVerificacion() {
  const { paciente, setPaciente } = useClinica()
  useEffect(() => { if (!paciente.verificado) clinicaApi.perfil().then(setPaciente).catch(() => {}) }, [paciente.verificado, setPaciente])
}
function Historial() {
  const { paciente } = useClinica()
  useVerificacion()
  if (!paciente.verificado) {
    return (
      <div className="md-tarjeta md-vacio">
        <h1>Falta verificar tu identidad</h1>
        <p className="md-suave" style={{ maxWidth: 480 }}>Tu historial es privado. Para activarlo, muestra tu documento en tu próxima consulta o en una sede de QBD. Mientras tanto puedes reservar y ver tus citas.</p>
        <a className="md-btn" href="/clinica/citas">Ver mis citas</a>
      </div>
    )
  }
  return <HistorialVerificado />
}
function HistorialVerificado() {
  const d = useDatos(() => clinicaApi.miHistoria())
  const [ver, setVer] = useState(null)
  const h = d.datos
  if (!h) return <Espera d={d} />
  return (
    <div className="cl-pila">
      <h1>Mi historial clínico</h1>
      <section className="md-tarjeta">
        <p className="cl-texto"><b>Alergias:</b> {h.alergias || 'Sin registrar'}</p>
        <p className="cl-texto"><b>Antecedentes:</b> {h.antecedentes || 'Sin registrar'}</p>
        <p className="md-suave">Si algo no es correcto, dilo en tu próxima consulta.</p>
      </section>
      <section className="md-tarjeta cl-pila"><h2>Atenciones</h2><Atenciones lista={h.atenciones} /></section>
      <section className="md-tarjeta cl-pila">
        <h2>Recetas</h2>
        {h.recetas.length === 0 && <p className="md-suave">Todavía no tienes recetas.</p>}
        <ul className="cl-historia">
          {h.recetas.map((r) => (
            <li key={r.id}>
              <div className="cl-fila"><strong>N° {r.id} · {fechaCorta(r.fecha)}</strong><span className="md-suave">{nombrePropio(r.medico)}</span>{r.anulada && <EstadoCita estado="Anulada" />}<span className="cl-derecha"><button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => setVer(r)}>Ver o imprimir</button></span></div>
              {r.items.map((i, n) => <p key={n} className="cl-texto">{i.descripcion}<br /><span className="md-suave">{detalleFormula(i)}</span></p>)}
            </li>
          ))}
        </ul>
      </section>
      {ver && <VerReceta receta={ver} alCerrar={() => setVer(null)} />}
    </div>
  )
}

/* ------------------------------ Cuenta ------------------------------ */
function Cuenta({ cambiar }) {
  const { paciente: p, setPaciente } = useClinica()
  const { avisar } = useMedico()
  const [f, setF] = useState({ telefono: p.telefono ?? '', correo: p.correo ?? '' })
  const [error, setError] = useState(null)
  async function guardar(e) {
    e.preventDefault()
    setError(null)
    try {
      setPaciente(await clinicaApi.editarPerfil(f))
      avisar('Datos guardados', 'Tus datos de contacto están al día.', { tono: 'exito' })
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <div className="cl-pila">
      <form className="md-tarjeta md-angosto" style={{ width: '100%' }} onSubmit={guardar} noValidate>
        <h1>Mi cuenta</h1>
        <p><strong>{nombrePropio(p.nombre)}</strong><br /><span className="md-suave">Doc. {p.documento}{p.fechaNacimiento && ` · Nac. ${fechaCorta(p.fechaNacimiento)}`}</span></p>
        <p className={p.verificado ? 'md-ok' : 'md-nota'}>{p.verificado ? '✓ Identidad verificada' : 'Identidad por verificar: muestra tu documento en tu consulta o en una sede.'}</p>
        <div className="campo"><label htmlFor="cu-tel">Celular</label><input id="cu-tel" type="tel" maxLength={20} value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} /></div>
        <div className="campo"><label htmlFor="cu-cor">Correo</label><input id="cu-cor" type="email" maxLength={120} value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} /></div>
        <MensajeError texto={error} />
        <button type="submit" className="md-btn md-btn-ancho">Guardar</button>
      </form>
      <FormContrasena titulo="Cambiar contraseña" preguntar cambiar={cambiar} alTerminar={() => { ir('/clinica/citas'); avisar('Contraseña actualizada', 'Usa tu contraseña nueva la próxima vez que ingreses.', { tono: 'exito' }) }} />
    </div>
  )
}
