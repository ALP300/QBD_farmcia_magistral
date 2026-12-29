import { useCallback, useEffect, useState } from 'react'
import { MensajeError } from '../medicos/Portal.jsx'
import { nombrePropio } from '../medicos/formato.js'
import './clinica.css'

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export { DIAS, MESES }

/** Hoy en Lima, 'AAAA-MM-DD'. */
export const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' })

/** Fecha 'AAAA-MM-DD' más n días. */
export function masDias(f, n) {
  const d = new Date(`${f}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const diaSemana = (f) => new Date(`${f}T12:00:00Z`).getUTCDay()

/** '2026-12-28' → 'Lunes 28 de diciembre' */
export function fechaLarga(f) {
  const [, m, d] = f.split('-').map(Number)
  return `${DIAS[diaSemana(f)]} ${d} de ${MESES[m - 1]}`
}
export const fechaCorta = (f) => (f ? f.slice(0, 10).split('-').reverse().join('/') : '')

/** '15:30:00' → '3:30 p. m.' */
export function hora12(h) {
  const [H, M] = h.split(':').map(Number)
  return `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`
}
/** La API espera la hora con segundos. */
export const conSegundos = (h) => (h.length === 5 ? `${h}:00` : h)

export const ESTADOS_CITA = {
  RESERVADA: ['Por confirmar', '#d97706'],
  CONFIRMADA: ['Confirmada', '#0076be'],
  ATENDIDA: ['Atendida', '#15803d'],
  'NO ASISTIO': ['No asistió', '#94a3b8'],
  CANCELADA: ['Cancelada', '#e5484d'],
}
export const citaAbierta = (c) => c.estado === 'RESERVADA' || c.estado === 'CONFIRMADA'

export function EstadoCita({ estado }) {
  const [texto, color] = ESTADOS_CITA[estado] ?? [estado, '#5a7186']
  return <span className="md-estado" style={{ color, background: `${color}18`, borderColor: `${color}40` }}>{texto}</span>
}

/** Carga datos al abrir y al llamar recargar(). */
export function useDatos(pedir, deps = []) {
  const [estado, setEstado] = useState({ datos: null, error: null, cargando: true })
  const [vez, setVez] = useState(0)
  useEffect(() => {
    let vigente = true
    setEstado((e) => ({ ...e, error: null, cargando: true }))
    pedir()
      .then((datos) => vigente && setEstado({ datos, error: null, cargando: false }))
      .catch((e) => vigente && setEstado((x) => ({ ...x, error: e.message, cargando: false })))
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, vez])
  const recargar = useCallback(() => setVez((v) => v + 1), [])
  return { ...estado, recargar, poner: (datos) => setEstado({ datos, error: null, cargando: false }) }
}

/** Mensaje mientras carga, o si falló. null cuando ya hay datos. */
export function Espera({ d, texto = 'Cargando…' }) {
  if (d.error) return <div className="md-tarjeta md-vacio"><MensajeError texto={d.error} /><button type="button" className="md-btn md-btn-fantasma" onClick={d.recargar}>Reintentar</button></div>
  if (!d.datos) return <p className="md-suave cl-cargando">{texto}</p>
  return null
}

/** Ventana con formulario. */
export function Ventana({ titulo, alCerrar, ancha, children }) {
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [alCerrar])
  return (
    <div className="cl-ventana-fondo">
      <div className={`cl-ventana ${ancha ? 'ancha' : ''}`} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="cl-ventana-cab">
          <h2>{titulo}</h2>
          <button type="button" className="cl-x" aria-label="Cerrar" onClick={alCerrar}>×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Elegir día y hora entre las libres. `dias` es la respuesta de /horas. */
export function ElegirHora({ dias, valor, alElegir, vacio = 'No hay horas libres en estas fechas.' }) {
  const [dia, setDia] = useState(null)
  if (dias.length === 0) return <p className="md-nota">{vacio}</p>
  const actual = dias.find((d) => d.fecha === dia) ?? dias.find((d) => d.fecha === valor?.fecha) ?? dias[0]
  const lugares = [...new Set(actual.horas.map((h) => h.lugar))]
  return (
    <div className="cl-horas">
      <div className="cl-dias" role="group" aria-label="Día">
        {dias.map((d) => (
          <button key={d.fecha} type="button" aria-pressed={d === actual} className={`cl-dia ${d === actual ? 'activo' : ''}`} onClick={() => setDia(d.fecha)}>
            <small>{DIAS[diaSemana(d.fecha)].slice(0, 3)}</small>
            <strong>{Number(d.fecha.slice(8))}</strong>
            <small>{MESES[Number(d.fecha.slice(5, 7)) - 1].slice(0, 3)}</small>
          </button>
        ))}
      </div>
      <p className="cl-dia-titulo">{fechaLarga(actual.fecha)}</p>
      {lugares.map((l) => (
        <div key={l}>
          <p className="md-suave">{nombreLugar(l)}</p>
          <div className="cl-chips">
            {actual.horas.filter((h) => h.lugar === l).map((h) => {
              const activo = valor?.fecha === actual.fecha && valor.hora === h.hora && valor.sedeId === h.sedeId
              return <button key={h.hora} type="button" aria-pressed={activo} className={`md-chip ${activo ? 'activo' : ''}`} onClick={() => alElegir({ fecha: actual.fecha, ...h })}>{hora12(h.hora)}</button>
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
export const nombreLugar = (l) => (l.startsWith('Sede ') ? `Sede ${nombrePropio(l.slice(5))}` : l)

/** Receta lista para leer o imprimir (Guardar como PDF desde el navegador). */
export function VerReceta({ receta: r, alCerrar }) {
  return (
    <Ventana titulo={`Receta N° ${r.id}`} alCerrar={alCerrar} ancha>
      <div className="receta-hoja">
        {r.anulada && <p className="md-error">Receta anulada: no es válida.</p>}
        <header>
          <img src="img/logo-qbd.png" alt="QBD Farmacia Magistral" width="150" />
          <div>
            <strong>{nombrePropio(r.medico)}</strong>
            <span>{r.cmp.startsWith('CL') ? 'Código' : 'CMP'} {r.cmp}</span>
            {r.especialidad && <span>{nombrePropio(r.especialidad)}</span>}
          </div>
        </header>
        <p className="receta-paciente"><span><b>Paciente:</b> {nombrePropio(r.paciente)}</span><span><b>Documento:</b> {r.documento}</span><span><b>Fecha:</b> {fechaCorta(r.fecha)}</span><span><b>N°</b> {r.id}</span></p>
        <ol>
          {r.items.map((i, n) => (
            <li key={n}>
              <strong>{i.descripcion}</strong>
              <span>{detalleFormula(i)}</span>
              {i.indicaciones && <span><b>Modo de uso:</b> {i.indicaciones}</span>}
            </li>
          ))}
        </ol>
        {r.indicaciones && <p className="cl-texto"><b>Indicaciones:</b> {r.indicaciones}</p>}
        <p className="receta-firma">Firma y sello del médico</p>
      </div>
      <div className="cl-acciones no-imprimir">
        <button type="button" className="md-btn md-btn-fantasma" onClick={alCerrar}>Cerrar</button>
        <button type="button" className="md-btn" onClick={() => window.print()}>Imprimir o guardar PDF</button>
      </div>
    </Ventana>
  )
}

export const detalleFormula = (i) =>
  [
    `Cantidad: ${i.cantidad}`,
    i.formaFarmaceutica && nombrePropio(i.formaFarmaceutica),
    i.contenido && `${i.contenido} ${i.um ?? ''}`.trim(),
    i.diagnostico && `Dx: ${i.diagnostico}`,
    i.zonaAplicacion && `Zona: ${i.zonaAplicacion}`,
  ].filter(Boolean).join(' · ')

/** Lista de atenciones de la historia. `acciones(a)` agrega botones (médico). */
export function Atenciones({ lista, acciones }) {
  if (lista.length === 0) return <p className="md-suave">Todavía no hay atenciones registradas.</p>
  return (
    <ul className="cl-historia">
      {lista.map((a) => (
        <li key={a.id}>
          <div className="cl-fila"><strong>{fechaCorta(a.fecha)}</strong><span className="md-suave">{nombrePropio(a.medico)}</span>{acciones?.(a)}</div>
          {[['Motivo', a.motivo], ['Examen', a.examen], ['Diagnóstico', a.diagnostico], ['Indicaciones', a.indicaciones], ['Notas privadas (solo tú)', a.notasPrivadas]]
            .filter(([, v]) => v).map(([t, v]) => <p key={t} className="cl-texto"><b>{t}:</b> {v}</p>)}
        </li>
      ))}
    </ul>
  )
}
