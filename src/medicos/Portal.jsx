import { ir } from '../rutas.js'
import { useState } from 'react'
import { useMedico } from './sesion.jsx'
import { api } from './api.js'
import { iniciales } from './formato.js'
import Catalogo from './Catalogo.jsx'
import { CarritoMedico, Confirmar } from './Carrito.jsx'
import { MisPedidos, DetallePedido } from './Pedidos.jsx'
import { Cuenta, EditarPerfil } from './Cuenta.jsx'
import { Frecuentes, Pacientes } from './Repetir.jsx'
import { AsistenteEnPortal, SeccionClinica, esDeClinica } from '../clinica/Profesional.jsx'
import { useClinica } from '../clinica/sesion.jsx'
import { clinicaApi } from '../clinica/api.js'
import './medicos.css'

/**
 * Portal para médicos y clínicas: /medicos, /medicos/carrito, /medicos/confirmar, /medicos/pedidos,
 * /medicos/pedido?id=12, /medicos/frecuentes, /medicos/pacientes, /medicos/cuenta, /medicos/editar-perfil, /medicos/contrasena.
 * Usa la misma API que la app QBD Médicos (api/app-medico).
 * Clínica (src/clinica): /medicos/agenda, /historias, /historia?id=, /receta?paciente=, /horario y /asistentes.
 * El asistente de un médico entra por aquí mismo y solo ve agenda, pacientes y horario.
 */
export default function PortalMedicos({ ruta }) {
  const { medico } = useMedico()
  const { asistente } = useClinica()
  const sub = ruta.partes[1] ?? ''

  if (!medico && asistente) return <AsistenteEnPortal ruta={ruta} />
  if (!medico) return <Login paciente={ruta.query.tipo === 'paciente'} />
  if (medico.debeCambiarContrasena) return <PrimeraContrasena />

  if (esDeClinica(sub)) return <SeccionClinica ruta={ruta} />

  let pagina
  switch (sub) {
    case 'carrito': pagina = <CarritoMedico />; break
    case 'confirmar': pagina = <Confirmar />; break
    case 'pedidos': pagina = <MisPedidos />; break
    case 'pedido': pagina = <DetallePedido id={Number(ruta.query.id)} />; break
    case 'frecuentes': pagina = <Frecuentes />; break
    case 'pacientes': pagina = <Pacientes />; break
    case 'cuenta': pagina = <Cuenta />; break
    case 'editar-perfil': pagina = <EditarPerfil />; break
    case 'contrasena': pagina = <CambiarContrasena />; break
    default: pagina = <Catalogo />
  }
  return (
    <div className="md">
      <div className="contenedor md-cuerpo">{pagina}</div>
    </div>
  )
}

export function Avatar({ nombre, foto, tamano = 56 }) {
  const [fallo, setFallo] = useState(null)
  const estilo = { width: tamano, height: tamano, fontSize: tamano * 0.38 }
  if (foto && fallo !== foto) {
    return <img className="md-avatar" src={foto} alt="" style={estilo} onError={() => setFallo(foto)} />
  }
  return <span className="md-avatar md-avatar-letras" style={estilo} aria-hidden="true">{iniciales(nombre)}</span>
}

export function MensajeError({ texto }) {
  if (!texto) return null
  return <p className="md-error" role="alert">{texto}</p>
}

export function CampoContrasena({ id, etiqueta, valor, alCambiar, ...resto }) {
  const [ver, setVer] = useState(false)
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <div className="md-clave">
        <input id={id} type={ver ? 'text' : 'password'} value={valor} onChange={(e) => alCambiar(e.target.value)} {...resto} />
        <button type="button" className="md-ojo" onClick={() => setVer((v) => !v)} title={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {ver && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>
    </div>
  )
}

/* ------------------------------ Login ------------------------------ */
const TEXTOS_INGRESO = {
  medico: {
    pildora: 'Portal para médicos y clínicas',
    titulo: <>Haz tus pedidos de fórmulas magistrales <em>en línea</em></>,
    intro: 'Pide desde tu consultorio, sin llamadas ni recetas en papel.',
    ventajas: [
      ['M4 6h16M4 12h16M4 18h10', 'Tu catálogo', 'Con el precio de tu lista y tus favoritos.'],
      ['M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0', 'Tus pacientes', 'Registrados en tu sede o búscalos por DNI.'],
      ['M5 12.5l4.2 4.2L19 7', 'Cada pedido', 'Sigue su estado y la respuesta de QBD.'],
    ],
  },
  paciente: {
    pildora: 'Clínica QBD para pacientes',
    titulo: <>Separa tu consulta y pide tu receta <em>en línea</em></>,
    intro: 'Elige a tu médico o toma la primera hora disponible.',
    ventajas: [
      ['M5 5h14v15H5zM5 10h14M9 3v4M15 3v4', 'Tu consulta', 'Con el médico que elijas o a nivel general.'],
      ['M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8', 'Tu pedido', 'QBD prepara tu receta en la sede que elijas.'],
      ['M6 3h9l4 4v14H6zM9 12h6M9 16h6', 'Tu historial', 'Tus atenciones y recetas, siempre a mano.'],
    ],
  },
}

/** Fondo con foto, textos a la izquierda y la tarjeta (`children`) a la derecha: ingreso y registro. */
export function MarcoIngreso({ textos, acceso, clase = '', children }) {
  return (
    <section className={`md-login md-login-foto ${clase}`}>
      <img className="md-login-fondo" src="https://images.unsplash.com/photo-1758691463384-771db2f192b3?auto=format&fit=crop&w=1800&q=70" alt="" />
      <span className="md-login-velo" aria-hidden="true" />
      <div className="contenedor md-login-grid">
        <div className="md-login-texto">
          <span className="md-pildora">{textos.pildora}</span>
          <h1>{textos.titulo}</h1>
          <p className="md-login-intro">{textos.intro}</p>
          <div className="md-login-ventajas">
            {textos.ventajas.map(([d, t, x], n) => (
              <div key={t} className="md-ventaja" style={{ '--i': n }}>
                <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg></span>
                <strong>{t}</strong>
                <small>{x}</small>
              </div>
            ))}
          </div>
          <p className="md-login-acceso">{acceso}</p>
        </div>
        {children}
      </div>
    </section>
  )
}

/** Ingreso de profesionales (/medicos) o, con `paciente`, el de pacientes (/clinica/ingresar). Son pantallas separadas. */
export function Login({ paciente = false, volver = '/clinica' }) {
  const { ingresar } = useMedico()
  const { ingresarAsistente, entrarPaciente } = useClinica()
  const [modo, setModo] = useState('medico')
  const clinica = !paciente && modo === 'clinica'
  const asistente = !paciente && modo === 'asistente'
  const conDocumento = asistente || paciente
  const textos = TEXTOS_INGRESO[paciente ? 'paciente' : 'medico']
  const [cmp, setCmp] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  async function enviar(e) {
    e.preventDefault()
    if (!cmp.trim() || !contrasena) {
      setError(conDocumento ? 'Ingresa tu documento y tu contraseña.' : clinica ? 'Ingresa el código de tu clínica y tu contraseña.' : 'Ingresa tu CMP y tu contraseña.')
      return
    }
    setError(null)
    setCargando(true)
    try {
      if (paciente) {
        entrarPaciente(await clinicaApi.loginPaciente(cmp.trim(), contrasena))
        return ir(volver)
      }
      await (asistente ? ingresarAsistente : ingresar)(cmp.trim().toUpperCase(), contrasena)
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  const tipo = (valor) => () => {
    setModo(valor)
    setCmp('')
    setError(null)
  }

  return (
    <MarcoIngreso textos={textos} acceso={paciente ? <>¿Quieres ver las horas antes de ingresar? <a href="/clinica">Mira los médicos disponibles</a></> : <>¿Aún no tienes acceso? <a href="/acceso-medicos">Solicítalo aquí</a></>}>
      <form className="md-tarjeta md-login-form" onSubmit={enviar} noValidate>
        <img className="md-login-iso" src="img/isotipo-qbd.png" alt="" />
        <h2>{paciente ? 'Ingreso de pacientes' : 'Ingreso de profesionales'}</h2>
        <p className="md-suave">
          {paciente ? 'Mira tus citas, tus recetas y tu historial.' : 'Elige cómo quieres ingresar.'}
        </p>
        {!paciente && <div className="md-segmento" role="radiogroup" aria-label="Tipo de ingreso">
          <button type="button" role="radio" aria-checked={modo === 'medico'} className={modo === 'medico' ? 'activo' : ''} onClick={tipo('medico')}>Médico</button>
          <button type="button" role="radio" aria-checked={clinica} className={clinica ? 'activo' : ''} onClick={tipo('clinica')}>Clínica</button>
          <button type="button" role="radio" aria-checked={asistente} className={asistente ? 'activo' : ''} onClick={tipo('asistente')}>Asistente</button>
        </div>}
        <MensajeError texto={error} />
        <div className="campo">
          <label htmlFor="md-cmp">{clinica ? 'Código de la clínica' : conDocumento ? 'DNI o carné' : 'CMP'}</label>
          <input
            id="md-cmp"
            value={cmp}
            onChange={(e) => setCmp(e.target.value)}
            placeholder={clinica ? 'Ej. CL0001' : conDocumento ? 'Ej. 45678912' : 'Ej. 091379'}
            autoComplete="username"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </div>
        <CampoContrasena id="md-clave" etiqueta="Contraseña" valor={contrasena} alCambiar={setContrasena} placeholder="Tu contraseña" autoComplete="current-password" />
        <button className="md-btn md-btn-ancho" type="submit" disabled={cargando}>
          {cargando ? 'Ingresando…' : 'Ingresar'}
        </button>
        <p className="md-nota">{paciente ? '¿Olvidaste tu contraseña? Pide una nueva en una sede de QBD con tu documento.' : asistente ? '¿No tienes contraseña o la olvidaste? Pídela al médico con quien trabajas.' : '¿No tienes contraseña o la olvidaste? Pídela a tu representante o a la sede de QBD.'}</p>
        {paciente
          ? <a className="md-btn md-btn-fantasma md-btn-ancho" href="/clinica/registro?volver=/clinica">Es mi primera vez: crear cuenta</a>
          : null}
        <p className="md-login-otro">{paciente ? <>¿Eres médico, clínica o asistente? <a href="/medicos">Ingresa aquí</a></> : <>¿Eres paciente? <a href="/clinica/ingresar">Ingresa aquí</a></>}</p>
      </form>
    </MarcoIngreso>
  )
}

/* ------------------------------ Contraseñas ------------------------------ */
const MIN_CONTRASENA = 6 // AppMedicoReglas.MinContrasena

/** `cambiar(actual, nueva)`: por defecto la del médico; asistentes y pacientes pasan la suya. */
export function FormContrasena({ titulo, intro, etiquetaActual = 'Contraseña actual', alTerminar, pie, preguntar = false, cambiar }) {
  const { actualizar, confirmar } = useMedico()
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetir, setRepetir] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  function enviar(e) {
    e.preventDefault()
    if (!actual || !nueva) return setError('Completa todos los campos.')
    if (nueva.trim().length < MIN_CONTRASENA) return setError(`La contraseña nueva debe tener al menos ${MIN_CONTRASENA} caracteres.`)
    if (nueva !== repetir) return setError('Las contraseñas nuevas no coinciden.')
    setError(null)
    if (!preguntar) return guardar()
    confirmar('¿Cambiar tu contraseña?', 'La contraseña actual dejará de funcionar.', guardar, { aceptar: 'Sí, cambiar' })
  }

  async function guardar() {
    setCargando(true)
    try {
      if (cambiar) await cambiar(actual, nueva)
      else actualizar(await api.cambiarContrasena(actual, nueva))
      alTerminar?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <form className="md-tarjeta md-angosto" onSubmit={enviar} noValidate>
      <h2>{titulo}</h2>
      {intro && <p className="md-suave">{intro}</p>}
      <MensajeError texto={error} />
      <CampoContrasena id="md-actual" etiqueta={etiquetaActual} valor={actual} alCambiar={setActual} autoComplete="current-password" />
      <CampoContrasena id="md-nueva" etiqueta="Contraseña nueva" valor={nueva} alCambiar={setNueva} autoComplete="new-password" />
      <p className={`md-requisito ${nueva.trim().length >= MIN_CONTRASENA ? 'ok' : ''}`}>Al menos {MIN_CONTRASENA} caracteres</p>
      <CampoContrasena id="md-repetir" etiqueta="Repite la contraseña nueva" valor={repetir} alCambiar={setRepetir} autoComplete="new-password" />
      <p className={`md-requisito ${nueva && nueva === repetir ? 'ok' : ''}`}>Las dos contraseñas coinciden</p>
      <button className="md-btn md-btn-ancho" type="submit" disabled={cargando}>{cargando ? 'Guardando…' : 'Guardar contraseña'}</button>
      {pie}
    </form>
  )
}

function PrimeraContrasena() {
  const { cerrarSesion } = useMedico()
  return (
    <div className="contenedor md-cuerpo">
      <FormContrasena
        titulo="Crea tu contraseña"
        intro="QBD te dio una contraseña temporal. Para continuar, crea una contraseña propia."
        etiquetaActual="Contraseña temporal"
        pie={<button type="button" className="md-enlace md-centro" onClick={cerrarSesion}>Cerrar sesión</button>}
      />
    </div>
  )
}

function CambiarContrasena() {
  const { avisar } = useMedico()
  return (
    <>
      <a href="/medicos/cuenta" className="md-volver">← Mi cuenta</a>
      <FormContrasena
        titulo="Cambiar contraseña"
        preguntar
        alTerminar={() => {
          ir('/medicos/cuenta')
          avisar('Contraseña actualizada', 'Usa tu contraseña nueva la próxima vez que ingreses.', { tono: 'exito' })
        }}
      />
    </>
  )
}
