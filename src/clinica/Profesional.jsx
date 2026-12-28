import { useEffect, useState } from 'react'
import { ir } from '../rutas.js'
import { useMedico } from '../medicos/sesion.jsx'
import { Avatar, FormContrasena, MensajeError } from '../medicos/Portal.jsx'
import { nombrePropio } from '../medicos/formato.js'
import { useSedes } from '../sedes.js'
import { clinicaApi } from './api.js'
import { useClinica } from './sesion.jsx'
import { Historia, Receta } from './Historia.jsx'
import {
  citaAbierta, conSegundos, DIAS, ElegirHora, Espera, EstadoCita, fechaCorta, fechaLarga, hora12, hoy, masDias, nombreLugar, useDatos, Ventana,
} from './comun.jsx'

// Clínica para el médico (dentro de su portal) y para su asistente.
const PESTANAS = [
  ['agenda', 'Agenda', ['agenda'], true],
  ['historias', 'Pacientes', ['historias', 'historia', 'receta'], true],
  ['horario', 'Horario', ['horario'], true],
  ['asistentes', 'Asistentes', ['asistentes'], false], // solo el médico
]
export const esDeClinica = (sub) => PESTANAS.some(([, , subs]) => subs.includes(sub))

function Pestanas({ sub, asistente, children }) {
  return (
    <nav className="cl-tabs" aria-label="Clínica">
      {PESTANAS.filter((p) => !asistente || p[3]).map(([r, t, subs]) => (
        <a key={r} href={`/medicos/${r}`} className={subs.includes(sub) ? 'activo' : ''}>{r === 'historias' && !asistente ? 'Historias clínicas' : t}</a>
      ))}
      {children}
    </nav>
  )
}

export function SeccionClinica({ ruta }) {
  const sub = ruta.partes[1]
  let pagina
  switch (sub) {
    case 'historias': pagina = <Pacientes esMedico />; break
    case 'historia': pagina = <Historia key={ruta.query.id} id={Number(ruta.query.id)} citaId={Number(ruta.query.cita) || null} />; break
    case 'receta': pagina = <Receta key={ruta.query.paciente} pacienteId={Number(ruta.query.paciente)} atencionId={Number(ruta.query.atencion) || null} />; break
    case 'horario': pagina = <Horario />; break
    case 'asistentes': pagina = <Asistentes />; break
    default: pagina = <Agenda esMedico />
  }
  return (
    <div className="md">
      <div className="contenedor md-cuerpo"><Pestanas sub={sub} />{pagina}</div>
    </div>
  )
}

/** Portal del asistente: agenda, pacientes y horario de su médico. Nada de historias clínicas. */
export function AsistenteEnPortal({ ruta }) {
  const { asistente, entrarAsistente, cerrarAsistente } = useClinica()
  const { avisar } = useMedico()
  const sub = ruta.partes[1] ?? ''
  const cambiar = async (actual, nueva) => entrarAsistente(await clinicaApi.contrasenaAsistente(actual, nueva))
  if (asistente.debeCambiarContrasena) {
    return (
      <div className="md"><div className="contenedor md-cuerpo">
        <FormContrasena titulo="Crea tu contraseña" intro="Te dieron una contraseña temporal. Para continuar, crea una propia." etiquetaActual="Contraseña temporal" cambiar={cambiar}
          pie={<button type="button" className="md-enlace md-centro" onClick={cerrarAsistente}>Cerrar sesión</button>} />
      </div></div>
    )
  }
  return (
    <div className="md">
      <div className="contenedor md-cuerpo">
        <div className="cl-quien">
          <Avatar nombre={asistente.nombre} tamano={44} />
          <div><strong>{nombrePropio(asistente.nombre)}</strong><small>Asistente de {nombrePropio(asistente.medico)}</small></div>
        </div>
        <Pestanas sub={esDeClinica(sub) ? sub : sub === 'contrasena' ? '' : 'agenda'} asistente>
          <a href="/medicos/contrasena" className={sub === 'contrasena' ? 'activo' : ''}>Contraseña</a>
          <button type="button" className="cl-salir" onClick={cerrarAsistente}>Cerrar sesión</button>
        </Pestanas>
        {sub === 'historias' ? <Pacientes />
          : sub === 'horario' ? <Horario />
            : sub === 'contrasena' ? (
              <FormContrasena titulo="Cambiar contraseña" preguntar cambiar={cambiar} alTerminar={() => {
                ir('/medicos/agenda')
                avisar('Contraseña actualizada', 'Usa tu contraseña nueva la próxima vez que ingreses.', { tono: 'exito' })
              }} />
            ) : <Agenda />}
      </div>
    </div>
  )
}

/* ------------------------------ Agenda ------------------------------ */
function Agenda({ esMedico = false }) {
  const { confirmar, avisar } = useMedico()
  const [desde, setDesde] = useState(hoy)
  const [dias, setDias] = useState(7)
  const [nueva, setNueva] = useState(false)
  const [cancelar, setCancelar] = useState(null)
  const d = useDatos(() => clinicaApi.citas(desde, masDias(desde, dias - 1)), [desde, dias])

  async function cambiar(c, estado, respuesta) {
    try {
      const nuevaCita = await clinicaApi.estadoCita(c.id, estado, respuesta)
      d.poner(d.datos.map((x) => (x.id === c.id ? nuevaCita : x)))
      return true
    } catch (e) {
      avisar('No se pudo cambiar la cita', e.message)
      return false
    }
  }

  const porDia = Object.entries(Object.groupBy ? Object.groupBy(d.datos ?? [], (c) => c.fecha) : agrupar(d.datos ?? []))
  return (
    <>
      <div className="md-cabecera">
        <div><h1>Agenda de citas</h1><p className="md-suave">Del {fechaCorta(desde)} al {fechaCorta(masDias(desde, dias - 1))}</p></div>
        <button type="button" className="md-btn md-btn-verde" onClick={() => setNueva(true)}>+ Nueva cita</button>
      </div>
      <div className="md-tarjeta cl-fila">
        <button type="button" className="md-btn md-btn-fantasma md-btn-chico" onClick={() => setDesde(masDias(desde, -dias))}>← Anterior</button>
        <button type="button" className="md-btn md-btn-fantasma md-btn-chico" onClick={() => setDesde(hoy())}>Hoy</button>
        <button type="button" className="md-btn md-btn-fantasma md-btn-chico" onClick={() => setDesde(masDias(desde, dias))}>Siguiente →</button>
        <input type="date" aria-label="Ir a la fecha" value={desde} onChange={(e) => e.target.value && setDesde(e.target.value)} />
        <div className="md-segmento cl-derecha">
          {[[1, 'Día'], [7, 'Semana'], [31, 'Mes']].map(([n, t]) => <button key={n} type="button" aria-pressed={dias === n} className={dias === n ? 'activo' : ''} onClick={() => setDias(n)}>{t}</button>)}
        </div>
      </div>
      <Espera d={d} />
      {d.datos?.length === 0 && (
        <div className="md-tarjeta md-vacio" style={{ marginTop: 16 }}>
          <strong>No hay citas en estas fechas</strong>
          <p className="md-suave">Para recibir reservas por la web, revisa tu <a href="/medicos/horario">horario de atención</a>.</p>
        </div>
      )}
      {porDia.map(([f, citas]) => (
        <section key={f}>
          <h2 className="cl-dia-grupo">{fechaLarga(f)}{f === hoy() && ' · Hoy'}</h2>
          <div className="cl-pila">
            {citas.map((c) => {
              const yaToca = c.fecha <= hoy()
              return (
                <article key={c.id} className="md-tarjeta cl-cita">
                  <div className="cl-cita-hora">{hora12(c.hora)}<small>{c.duracionMin} min</small></div>
                  <div>
                    <div className="cl-fila"><strong>{nombrePropio(c.paciente)}</strong><EstadoCita estado={c.estado} />{c.esGeneral && <span className="md-familia">Consulta general</span>}</div>
                    <p className="md-suave">Doc. {c.documento}{c.telefono && <> · <a href={`tel:${c.telefono}`}>{c.telefono}</a></>} · {nombreLugar(c.lugar)}</p>
                    {c.motivo && <p className="cl-texto">{c.motivo}</p>}
                    {c.respuesta && <p className="md-suave">Mensaje: {c.respuesta}</p>}
                  </div>
                  <div className="cl-cita-botones">
                    {c.estado === 'RESERVADA' && <button type="button" className="md-btn md-btn-chico" onClick={() => cambiar(c, 'CONFIRMADA')}>Confirmar</button>}
                    {citaAbierta(c) && yaToca && esMedico && <a className="md-btn md-btn-chico md-btn-verde" href={`/medicos/historia?id=${c.pacienteId}&cita=${c.id}`}>Atender</a>}
                    {citaAbierta(c) && yaToca && (
                      <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => confirmar('¿Marcar que no asistió?', `${nombrePropio(c.paciente)}, ${hora12(c.hora)}. Después no se puede cambiar.`, () => cambiar(c, 'NO ASISTIO'), { aceptar: 'No asistió' })}>No asistió</button>
                    )}
                    {citaAbierta(c) && <button type="button" className="md-btn md-btn-chico md-btn-fantasma md-btn-peligro-texto" onClick={() => setCancelar(c)}>Cancelar</button>}
                    {!citaAbierta(c) && c.estado !== 'CANCELADA' && esMedico && <a className="md-btn md-btn-chico md-btn-fantasma" href={`/medicos/historia?id=${c.pacienteId}`}>Ver historia</a>}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ))}
      {nueva && <NuevaCita alCerrar={() => setNueva(false)} alCrear={(c) => { setNueva(false); setDesde(c.fecha); d.recargar(); avisar('Cita registrada', `${nombrePropio(c.paciente)}: ${fechaLarga(c.fecha)}, ${hora12(c.hora)}.`, { tono: 'exito' }) }} />}
      {cancelar && <Cancelar c={cancelar} alCerrar={() => setCancelar(null)} alAceptar={async (m) => { if (await cambiar(cancelar, 'CANCELADA', m)) setCancelar(null) }} />}
    </>
  )
}
const agrupar = (l) => l.reduce((o, c) => ({ ...o, [c.fecha]: [...(o[c.fecha] ?? []), c] }), {})

function Cancelar({ c, alCerrar, alAceptar }) {
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)
  return (
    <Ventana titulo="¿Cancelar esta cita?" alCerrar={alCerrar}>
      <p>{nombrePropio(c.paciente)}, {fechaLarga(c.fecha)}, {hora12(c.hora)}. La hora quedará libre y no se puede deshacer.</p>
      <div className="campo">
        <label htmlFor="cl-motivo-c">Motivo (el paciente lo verá)</label>
        <textarea id="cl-motivo-c" rows="3" maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus />
      </div>
      {c.telefono && <p className="md-nota">La web no envía avisos: comunícale el cambio al {c.telefono}.</p>}
      <div className="cl-acciones">
        <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button>
        <button type="button" className="md-btn md-btn-peligro" disabled={!motivo.trim() || enviando} onClick={async () => { setEnviando(true); await alAceptar(motivo); setEnviando(false) }}>Sí, cancelar</button>
      </div>
    </Ventana>
  )
}

function NuevaCita({ alCerrar, alCrear }) {
  const [f, setF] = useState({ documento: '', nombre: '', telefono: '', motivo: '' })
  const [conocido, setConocido] = useState(false)
  const [hora, setHora] = useState(null)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const horas = useDatos(() => clinicaApi.misHoras({ dias: 31 }))
  const cambiar = (e) => setF((x) => ({ ...x, [e.target.name]: e.target.value }))

  async function buscar() {
    if (f.documento.trim().length < 8) return
    try {
      const { nombre } = await clinicaApi.nombrePorDocumento(f.documento)
      setConocido(!!nombre)
      if (nombre) setF((x) => ({ ...x, nombre: nombrePropio(nombre) }))
    } catch { /* se escribe a mano */ }
  }
  async function enviar(e) {
    e.preventDefault()
    if (!f.documento.trim() || !f.nombre.trim()) return setError('Escribe el documento y el nombre del paciente.')
    if (!hora) return setError('Elige el día y la hora.')
    setError(null)
    setEnviando(true)
    try {
      alCrear(await clinicaApi.reservarPara({ ...f, fecha: hora.fecha, hora: hora.hora, sedeId: hora.sedeId }))
    } catch (err) {
      setError(err.message)
      setHora(null)
      horas.recargar()
    } finally {
      setEnviando(false)
    }
  }
  return (
    <Ventana titulo="Nueva cita" alCerrar={alCerrar} ancha>
      <form className="cl-pila" onSubmit={enviar} noValidate>
        <div className="campo-fila">
          <div className="campo"><label htmlFor="nc-doc">DNI o carné</label><input id="nc-doc" name="documento" value={f.documento} maxLength={12} onChange={(e) => { cambiar(e); setConocido(false) }} onBlur={buscar} autoFocus /></div>
          <div className="campo"><label htmlFor="nc-tel">Celular</label><input id="nc-tel" name="telefono" type="tel" value={f.telefono} maxLength={20} onChange={cambiar} /></div>
        </div>
        <div className="campo"><label htmlFor="nc-nom">Nombre completo</label><input id="nc-nom" name="nombre" value={f.nombre} maxLength={200} readOnly={conocido} onChange={cambiar} />{conocido && <span className="md-ok">✓ Paciente ya registrado</span>}</div>
        <div className="campo"><label htmlFor="nc-mot">Motivo (opcional)</label><input id="nc-mot" name="motivo" value={f.motivo} maxLength={500} onChange={cambiar} /></div>
        <Espera d={horas} texto="Buscando horas libres…" />
        {horas.datos && <ElegirHora dias={horas.datos} valor={hora} alElegir={setHora} vacio="No hay horas libres. Agrega turnos en Horario." />}
        <MensajeError texto={error} />
        <div className="cl-acciones">
          <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Volver</button>
          <button type="submit" className="md-btn md-btn-verde" disabled={enviando}>{enviando ? 'Guardando…' : 'Registrar cita'}</button>
        </div>
      </form>
    </Ventana>
  )
}

/* ------------------------------ Horario ------------------------------ */
const DURACIONES = [15, 20, 30, 40, 45, 60]
let sig = 1

function Horario() {
  const { confirmar, avisar } = useMedico()
  const sedes = useSedes()
  const d = useDatos(() => clinicaApi.agenda())
  const [f, setF] = useState(null)
  const [libre, setLibre] = useState('')
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const cargar = (a) => setF({ ...a, horario: a.horario.map((t) => ({ ...t, desde: t.desde.slice(0, 5), hasta: t.hasta.slice(0, 5), k: sig++ })) })
  useEffect(() => { if (d.datos) cargar(d.datos) }, [d.datos])
  if (!f) return <Espera d={d} />

  const turno = (k, cambio) => setF((x) => ({ ...x, horario: x.horario.map((t) => (t.k === k ? { ...t, ...cambio } : t)) }))
  const agregar = (dia) => setF((x) => {
    const previos = x.horario.filter((t) => t.diaSemana === dia)
    const ultimo = x.horario[x.horario.length - 1]
    const [desde, hasta] = previos.length ? ['15:00', '19:00'] : ['09:00', '13:00']
    return { ...x, horario: [...x.horario, { k: sig++, diaSemana: dia, desde, hasta, sedeId: ultimo?.sedeId ?? null }] }
  })

  function enviar(e) {
    e.preventDefault()
    if (f.horario.some((t) => !t.desde || !t.hasta)) return setError('Completa la hora de inicio y de fin de cada turno.')
    setError(null)
    confirmar('¿Guardar el horario?', f.activa ? 'Los pacientes verán estas horas en la web. Las citas ya reservadas se mantienen.' : 'No recibirás reservas por la web. Las citas ya reservadas se mantienen.', guardar, { aceptar: 'Guardar' })
  }
  async function guardar() {
    setGuardando(true)
    try {
      cargar(await clinicaApi.guardarAgenda({
        activa: f.activa, duracionMin: f.duracionMin, bloqueos: f.bloqueos,
        horario: f.horario.map((t) => ({ diaSemana: t.diaSemana, desde: conSegundos(t.desde), hasta: conSegundos(t.hasta), sedeId: t.sedeId })),
      }))
      avisar('Horario guardado', f.activa ? 'Ya se puede reservar en esas horas.' : 'Las reservas por la web están cerradas.', { tono: 'exito' })
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="cl-pila" onSubmit={enviar} noValidate>
      <div><h1>Horario de atención</h1><p className="md-suave">Las horas libres para reservar salen de aquí.</p></div>
      <section className="md-tarjeta cl-pila">
        <label className="cl-interruptor">
          <input type="checkbox" checked={f.activa} onChange={(e) => setF({ ...f, activa: e.target.checked })} />
          <span>Recibir reservas por la web<small>Si está apagado, solo se registran citas desde la agenda.</small></span>
        </label>
        <div className="campo" style={{ maxWidth: 260 }}>
          <label htmlFor="ho-dur">Duración de cada consulta</label>
          <select id="ho-dur" value={f.duracionMin} onChange={(e) => setF({ ...f, duracionMin: Number(e.target.value) })}>{DURACIONES.map((n) => <option key={n} value={n}>{n} minutos</option>)}</select>
        </div>
      </section>
      <section className="md-tarjeta">
        <h2>Turnos de la semana</h2>
        <div className="cl-horario">
          {[1, 2, 3, 4, 5, 6, 0].map((dia) => {
            const turnos = f.horario.filter((t) => t.diaSemana === dia)
            return (
              <div key={dia} className="cl-horario-dia">
                <strong>{DIAS[dia]}</strong>
                <div>
                  {turnos.length === 0 && <span className="md-suave">No atiende · </span>}
                  {turnos.map((t) => (
                    <div key={t.k} className="cl-turno">
                      <input type="time" aria-label={`${DIAS[dia]}, desde`} value={t.desde} onChange={(e) => turno(t.k, { desde: e.target.value })} />
                      <span>a</span>
                      <input type="time" aria-label={`${DIAS[dia]}, hasta`} value={t.hasta} onChange={(e) => turno(t.k, { hasta: e.target.value })} />
                      <select aria-label="Lugar" value={t.sedeId ?? ''} onChange={(e) => turno(t.k, { sedeId: Number(e.target.value) || null })}>
                        <option value="">Mi consultorio</option>
                        {sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                        {t.sedeId && !sedes.some((s) => s.id === t.sedeId) && <option value={t.sedeId}>Sede {t.sedeId}</option>}
                      </select>
                      <button type="button" className="md-enlace md-enlace-peligro" onClick={() => setF({ ...f, horario: f.horario.filter((x) => x.k !== t.k) })}>Quitar</button>
                    </div>
                  ))}
                  <button type="button" className="md-enlace" onClick={() => agregar(dia)}>+ Agregar turno</button>
                </div>
              </div>
            )
          })}
        </div>
      </section>
      <section className="md-tarjeta cl-pila">
        <div><h2>Días que no atiendes</h2><p className="md-suave">Vacaciones, feriados o permisos.</p></div>
        <div className="cl-fila">
          <input type="date" aria-label="Día sin atención" min={hoy()} value={libre} onChange={(e) => setLibre(e.target.value)} />
          <button type="button" className="md-btn md-btn-fantasma md-btn-chico" disabled={!libre || f.bloqueos.includes(libre)} onClick={() => { setF({ ...f, bloqueos: [...f.bloqueos, libre].sort() }); setLibre('') }}>Agregar día</button>
        </div>
        <div className="cl-chips">
          {f.bloqueos.map((b) => <button key={b} type="button" className="md-chip" title="Quitar" aria-label={`Quitar ${fechaCorta(b)}`} onClick={() => setF({ ...f, bloqueos: f.bloqueos.filter((x) => x !== b) })}>{fechaCorta(b)} ×</button>)}
        </div>
      </section>
      <MensajeError texto={error} />
      <div className="cl-acciones"><button type="submit" className="md-btn" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar horario'}</button></div>
    </form>
  )
}

/* ------------------------------ Pacientes ------------------------------ */
function Pacientes({ esMedico = false }) {
  const { confirmar, avisar } = useMedico()
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setBusqueda(texto.trim()), 350)
    return () => clearTimeout(t)
  }, [texto])
  const d = useDatos(() => clinicaApi.pacientes(busqueda), [busqueda])

  const verificar = (p) => confirmar('¿Viste su documento de identidad?', `Desde ahora la cuenta web de ${nombrePropio(p.nombre)} (Doc. ${p.documento}) podrá ver su historia clínica. Confírmalo solo si comprobaste que es esa persona.`, async () => {
    try {
      await clinicaApi.verificar(p.id)
      d.recargar()
    } catch (e) {
      avisar('No se pudo verificar', e.message)
    }
  }, { aceptar: 'Sí, lo comprobé' })

  return (
    <>
      <div className="md-cabecera">
        <div><h1>{esMedico ? 'Historias clínicas' : 'Pacientes'}</h1><p className="md-suave">Pacientes con cita o atención en esta consulta. Para agregar uno, regístrale una cita en la Agenda.</p></div>
        <input type="search" aria-label="Buscar paciente" placeholder="Nombre o documento…" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </div>
      <Espera d={d} />
      {d.datos?.length === 0 && <div className="md-tarjeta md-vacio">{busqueda ? 'Nadie coincide con esa búsqueda.' : 'Aún no hay pacientes.'}</div>}
      <div className="cl-pila">
        {(d.datos ?? []).map((p) => (
          <article key={p.id} className="md-tarjeta cl-fila">
            <Avatar nombre={p.nombre} tamano={42} />
            <div>
              <strong>{nombrePropio(p.nombre)}</strong>
              <p className="md-suave">Doc. {p.documento}{p.telefono && ` · ${p.telefono}`}{p.ultimaCita && ` · Última cita: ${fechaCorta(p.ultimaCita)}`}</p>
            </div>
            <div className="cl-derecha">
              {p.verificado ? <span className="md-ok">✓ Identidad verificada</span>
                : p.tieneCuenta ? <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => verificar(p)}>Verificar identidad</button>
                  : <span className="md-suave">Sin cuenta web</span>}
              {esMedico && <a className="md-btn md-btn-chico" href={`/medicos/historia?id=${p.id}`}>Ver historia</a>}
            </div>
          </article>
        ))}
      </div>
    </>
  )
}

/* ------------------------------ Asistentes ------------------------------ */
function Asistentes() {
  const { confirmar, avisar } = useMedico()
  const d = useDatos(() => clinicaApi.asistentes())
  const [f, setF] = useState({ documento: '', nombre: '', telefono: '' })
  const [clave, setClave] = useState(null)
  const [error, setError] = useState(null)
  const cambiar = (e) => setF((x) => ({ ...x, [e.target.name]: e.target.value }))

  const hacer = async (accion) => {
    try {
      const r = await accion()
      if (r?.contrasenaTemporal) setClave(r.contrasenaTemporal)
      d.recargar()
      return true
    } catch (e) {
      avisar('No se pudo completar', e.message)
      return false
    }
  }
  function crear(e) {
    e.preventDefault()
    if (!f.documento.trim() || !f.nombre.trim()) return setError('Escribe el documento y el nombre.')
    setError(null)
    confirmar('¿Dar acceso a esta persona?', `${f.nombre} podrá ver y cambiar tus citas, tu horario y los datos de contacto de tus pacientes. No verá historias clínicas ni recetas.`, async () => {
      if (await hacer(() => clinicaApi.crearAsistente(f))) setF({ documento: '', nombre: '', telefono: '' })
    }, { aceptar: 'Dar acceso' })
  }

  return (
    <>
      <h1>Mis asistentes</h1>
      <p className="md-suave md-titulo">Manejan tu agenda. No ven historias clínicas ni recetas.</p>
      <div className="md-dos-columnas">
        <div className="cl-pila">
          <Espera d={d} />
          {d.datos?.length === 0 && <div className="md-tarjeta md-vacio">Todavía no tienes asistentes.</div>}
          {(d.datos ?? []).map((a) => (
            <article key={a.id} className="md-tarjeta cl-fila">
              <Avatar nombre={a.nombre} tamano={42} />
              <div><strong>{nombrePropio(a.nombre)}</strong><p className="md-suave">Doc. {a.documento} · {a.activo ? (a.ultimoIngreso ? `Último ingreso: ${fechaCorta(a.ultimoIngreso)}` : 'Aún no ingresa') : 'Sin acceso'}</p></div>
              <div className="cl-derecha">
                {a.activo && <button type="button" className="md-btn md-btn-chico md-btn-fantasma" onClick={() => confirmar('¿Crear otra contraseña temporal?', `La contraseña actual de ${nombrePropio(a.nombre)} dejará de funcionar.`, () => hacer(() => clinicaApi.restablecerAsistente(a.id)), { aceptar: 'Sí, crear' })}>Nueva contraseña</button>}
                <button type="button" className={`md-btn md-btn-chico md-btn-fantasma ${a.activo ? 'md-btn-peligro-texto' : ''}`} onClick={() => confirmar(a.activo ? '¿Quitar el acceso?' : '¿Devolver el acceso?', a.activo ? `Se cerrará la sesión de ${nombrePropio(a.nombre)}. Puedes devolverle el acceso después.` : `${nombrePropio(a.nombre)} volverá a manejar tu agenda.`, () => hacer(() => clinicaApi.activarAsistente(a.id, !a.activo)), { aceptar: a.activo ? 'Quitar acceso' : 'Devolver acceso', destructivo: a.activo })}>{a.activo ? 'Quitar acceso' : 'Devolver acceso'}</button>
              </div>
            </article>
          ))}
        </div>
        <form className="md-tarjeta cl-pila" onSubmit={crear} noValidate>
          <h2>Agregar asistente</h2>
          <div className="campo"><label htmlFor="as-doc">DNI o carné</label><input id="as-doc" name="documento" maxLength={12} value={f.documento} onChange={cambiar} /></div>
          <div className="campo"><label htmlFor="as-nom">Nombre completo</label><input id="as-nom" name="nombre" maxLength={200} value={f.nombre} onChange={cambiar} /></div>
          <div className="campo"><label htmlFor="as-tel">Celular (opcional)</label><input id="as-tel" name="telefono" type="tel" maxLength={20} value={f.telefono} onChange={cambiar} /></div>
          <MensajeError texto={error} />
          <button type="submit" className="md-btn">Dar acceso</button>
        </form>
      </div>
      {clave && (
        <Ventana titulo="Contraseña temporal" alCerrar={() => setClave(null)}>
          <p>Entrégasela a tu asistente. Se muestra solo una vez; al ingresar creará la suya.</p>
          <div className="cl-clave">{clave}</div>
          <p className="md-nota">Ingresa en Portal de médicos, opción «Asistente», con su documento.</p>
          <button type="button" className="md-btn" onClick={() => setClave(null)}>Ya la anoté</button>
        </Ventana>
      )}
    </>
  )
}
