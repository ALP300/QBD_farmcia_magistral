import { useState } from 'react'
import { useMedico } from './sesion.jsx'
import { api } from './api.js'
import { identificacion, iniciales } from './formato.js'
import Catalogo from './Catalogo.jsx'
import { CarritoMedico, Confirmar } from './Carrito.jsx'
import { MisPedidos, DetallePedido } from './Pedidos.jsx'
import { Cuenta, EditarPerfil } from './Cuenta.jsx'
import './medicos.css'

/**
 * Portal para médicos y clínicas: #/medicos, #/medicos/carrito, #/medicos/confirmar, #/medicos/pedidos,
 * #/medicos/pedido/12, #/medicos/cuenta, #/medicos/editar-perfil, #/medicos/contrasena.
 * Usa la misma API que la app QBD Médicos (api/app-medico).
 */
export default function PortalMedicos({ ruta }) {
  const { medico } = useMedico()
  const sub = ruta.partes[1] ?? ''

  if (!medico) return <Login />
  if (medico.debeCambiarContrasena) return <PrimeraContrasena />

  let pagina
  switch (sub) {
    case 'carrito': pagina = <CarritoMedico />; break
    case 'confirmar': pagina = <Confirmar />; break
    case 'pedidos': pagina = <MisPedidos />; break
    case 'pedido': pagina = <DetallePedido id={Number(ruta.partes[2])} />; break
    case 'cuenta': pagina = <Cuenta />; break
    case 'editar-perfil': pagina = <EditarPerfil />; break
    case 'contrasena': pagina = <CambiarContrasena />; break
    default: pagina = <Catalogo />
  }
  return (
    <div className="md">
      <BarraMedico sub={sub} />
      <div className="contenedor md-cuerpo">{pagina}</div>
    </div>
  )
}

function BarraMedico({ sub }) {
  const { medico, totalUnidades } = useMedico()
  const activo = (x) => (x.includes(sub) ? 'activo' : '')
  return (
    <div className="md-barra">
      <div className="contenedor md-barra-grid">
        <a href="#/medicos" className="md-barra-perfil">
          <Avatar nombre={medico.nombre} foto={medico.fotoUrl} tamano={40} />
          <span>
            <strong>{medico.nombre}</strong>
            <small>{identificacion(medico)}{medico.especialidad ? ` · ${medico.especialidad}` : ''}</small>
          </span>
        </a>
        <nav className="md-nav" aria-label="Portal de médicos">
          <a href="#/medicos" className={activo([''])}>Catálogo</a>
          <a href="#/medicos/carrito" className={activo(['carrito', 'confirmar'])}>
            Carrito {totalUnidades > 0 && <span className="md-contador">{totalUnidades}</span>}
          </a>
          <a href="#/medicos/pedidos" className={activo(['pedidos', 'pedido'])}>Mis pedidos</a>
          <a href="#/medicos/cuenta" className={activo(['cuenta', 'editar-perfil', 'contrasena'])}>Mi cuenta</a>
        </nav>
      </div>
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
function Login() {
  const { ingresar } = useMedico()
  const [clinica, setClinica] = useState(false)
  const [cmp, setCmp] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  async function enviar(e) {
    e.preventDefault()
    if (!cmp.trim() || !contrasena) {
      setError(clinica ? 'Ingresa el código de tu clínica y tu contraseña.' : 'Ingresa tu CMP y tu contraseña.')
      return
    }
    setError(null)
    setCargando(true)
    try {
      await ingresar(cmp.toUpperCase(), contrasena)
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  const tipo = (valor) => () => {
    setClinica(valor)
    setError(null)
  }

  return (
    <section className="md-login md-login-foto">
      <img className="md-login-fondo" src="https://images.unsplash.com/photo-1758691463384-771db2f192b3?auto=format&fit=crop&w=1800&q=70" alt="" />
      <span className="md-login-velo" aria-hidden="true" />
      <div className="contenedor md-login-grid">
        <div className="md-login-texto">
          <span className="md-pildora">Portal para médicos y clínicas</span>
          <h1>Haz tus pedidos de fórmulas magistrales <em>en línea</em></h1>
          <p className="md-login-intro">Pide desde tu consultorio, sin llamadas ni recetas en papel.</p>
          <div className="md-login-ventajas">
            {[
              ['M4 6h16M4 12h16M4 18h10', 'Tu catálogo', 'Con el precio de tu lista y tus favoritos.'],
              ['M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0', 'Tus pacientes', 'Registrados en tu sede o búscalos por DNI.'],
              ['M5 12.5l4.2 4.2L19 7', 'Cada pedido', 'Sigue su estado y la respuesta de QBD.'],
            ].map(([d, t, x], n) => (
              <div key={t} className="md-ventaja" style={{ '--i': n }}>
                <span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg></span>
                <strong>{t}</strong>
                <small>{x}</small>
              </div>
            ))}
          </div>
          <p className="md-login-acceso">¿Aún no tienes acceso? <a href="#/contacto">Solicítalo aquí</a></p>
        </div>
        <form className="md-tarjeta md-login-form" onSubmit={enviar} noValidate>
          <img className="md-login-iso" src="img/isotipo-qbd.png" alt="" />
          <h2>{clinica ? '¡Bienvenidos!' : '¡Bienvenido, doctor!'}</h2>
          <p className="md-suave">
            {clinica ? 'Ingresa con el código de tu clínica.' : 'Ingresa con tu CMP.'}
          </p>
          <div className="md-segmento" role="radiogroup" aria-label="Tipo de ingreso">
            <button type="button" role="radio" aria-checked={!clinica} className={!clinica ? 'activo' : ''} onClick={tipo(false)}>Médico</button>
            <button type="button" role="radio" aria-checked={clinica} className={clinica ? 'activo' : ''} onClick={tipo(true)}>Clínica</button>
          </div>
          <MensajeError texto={error} />
          <div className="campo">
            <label htmlFor="md-cmp">{clinica ? 'Código de la clínica' : 'CMP'}</label>
            <input
              id="md-cmp"
              value={cmp}
              onChange={(e) => setCmp(e.target.value)}
              placeholder={clinica ? 'Ej. CL0001' : 'Ej. 091379'}
              autoComplete="username"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </div>
          <CampoContrasena id="md-clave" etiqueta="Contraseña" valor={contrasena} alCambiar={setContrasena} placeholder="Tu contraseña" autoComplete="current-password" />
          <button className="md-btn md-btn-ancho" type="submit" disabled={cargando}>
            {cargando ? 'Ingresando…' : 'Ingresar'}
          </button>
          <p className="md-nota">¿No tienes contraseña o la olvidaste? Pídela a tu representante o a la sede de QBD.</p>
        </form>
      </div>
    </section>
  )
}

/* ------------------------------ Contraseñas ------------------------------ */
const MIN_CONTRASENA = 6 // AppMedicoReglas.MinContrasena

function FormContrasena({ titulo, intro, etiquetaActual = 'Contraseña actual', alTerminar, pie }) {
  const { actualizar } = useMedico()
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetir, setRepetir] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  async function guardar(e) {
    e.preventDefault()
    if (!actual || !nueva) return setError('Completa todos los campos.')
    if (nueva.trim().length < MIN_CONTRASENA) return setError(`La contraseña nueva debe tener al menos ${MIN_CONTRASENA} caracteres.`)
    if (nueva !== repetir) return setError('Las contraseñas nuevas no coinciden.')
    setError(null)
    setCargando(true)
    try {
      actualizar(await api.cambiarContrasena(actual, nueva))
      alTerminar?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <form className="md-tarjeta md-angosto" onSubmit={guardar} noValidate>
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
  const { salir } = useMedico()
  return (
    <div className="contenedor md-cuerpo">
      <FormContrasena
        titulo="Crea tu contraseña"
        intro="QBD te dio una contraseña temporal. Para continuar, crea una contraseña propia."
        etiquetaActual="Contraseña temporal"
        pie={<button type="button" className="md-enlace md-centro" onClick={salir}>Cerrar sesión</button>}
      />
    </div>
  )
}

function CambiarContrasena() {
  const { avisar } = useMedico()
  return (
    <>
      <a href="#/medicos/cuenta" className="md-volver">← Mi cuenta</a>
      <FormContrasena
        titulo="Cambiar contraseña"
        alTerminar={() => {
          window.location.hash = '/medicos/cuenta'
          avisar('Contraseña actualizada', 'Usa tu contraseña nueva la próxima vez que ingreses.', { tono: 'exito' })
        }}
      />
    </>
  )
}
