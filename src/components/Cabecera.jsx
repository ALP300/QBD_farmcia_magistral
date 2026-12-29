import { useState, useEffect, useRef } from 'react'
// --- Tienda en pausa (la web es por ahora una landing) ---
// import { CATEGORIAS, soles } from '../data/catalogo.js'
// import { useTienda, ir } from '../tienda.jsx'
// import { ICONOS_CATEGORIA } from './Producto.jsx'
// import { IcoBuscar, IcoCarrito, IcoFavorito, IcoMenu, IcoCerrar, IcoMas, IcoReceta, IcoUsuario } from './Iconos.jsx'
import { IcoMenu, IcoCerrar, IcoReceta, IcoUsuario } from './Iconos.jsx'
import { useMedico } from '../medicos/sesion.jsx'
import { Avatar } from '../medicos/Portal.jsx'
import { useClinica } from '../clinica/sesion.jsx'
import { Campana } from '../medicos/Avisos.jsx'
import { identificacion, nombrePropio } from '../medicos/formato.js'

/* Logo a color (fondo claro) o en blanco y verde (sobre la cabecera azul) */
export function Logo({ blanco = false }) {
  return (
    <a href="/" className="logo" aria-label="QBD Farmacia Magistral, ir al inicio">
      <img src={blanco ? 'img/logo-qbd-blanco.png' : 'img/logo-qbd.png'} alt="QBD Farmacia Magistral" width="236" height="89" />
    </a>
  )
}

/* Menú del portal cuando el médico ya ingresó */
const ENLACES_MEDICO = [
  ['medicos', 'Catálogo', ['']],
  ['medicos/pedidos', 'Mis pedidos', ['pedidos', 'pedido']],
  ['medicos/frecuentes', 'Frecuentes', ['frecuentes']],
  ['medicos/pacientes', 'Pacientes', ['pacientes']],
  ['medicos/agenda', 'Clínica', ['agenda', 'historias', 'historia', 'receta', 'horario', 'asistentes']],
  ['medicos/cuenta', 'Mi perfil', ['cuenta', 'editar-perfil', 'contrasena']],
]

const IcoCarrito = (p) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M2.5 3h2.6l2.4 11.4a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 7H6" />
  </svg>
)

/** Menú que se cierra con Escape o al hacer clic fuera. */
function useDesplegable() {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = (e) => { if (!caja.current?.contains(e.target)) setAbierto(false) }
    const esc = (e) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', esc) }
  }, [abierto])
  return [abierto, setAbierto, caja]
}

/** Botón del perfil del médico con su menú desplegable */
function MenuPerfil({ medico, cerrarSesion }) {
  const [abierto, setAbierto, caja] = useDesplegable()
  const nombre = nombrePropio(medico.nombre)
  const cerrar = () => setAbierto(false)
  return (
    <div className="perfil-menu" ref={caja}>
      <button type="button" className={`perfil-boton ${abierto ? 'abierto' : ''}`} aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
        <Avatar nombre={medico.nombre} foto={medico.fotoUrl} tamano={36} />
        <span className="perfil-boton-nombre">{nombre.split(' ')[0]}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {abierto && (
        <div className="perfil-panel" role="menu">
          <div className="perfil-panel-cab">
            <Avatar nombre={medico.nombre} foto={medico.fotoUrl} tamano={52} />
            <div>
              <strong>{nombre}</strong>
              <small>{identificacion(medico)}</small>
              {medico.especialidad && <span className="perfil-especialidad">{nombrePropio(medico.especialidad)}</span>}
            </div>
          </div>
          <a role="menuitem" href="/medicos/cuenta" onClick={cerrar}>Mi perfil</a>
          <a role="menuitem" href="/medicos/editar-perfil" onClick={cerrar}>Editar perfil</a>
          <a role="menuitem" href="/medicos/contrasena" onClick={cerrar}>Cambiar contraseña</a>
          <a role="menuitem" href="/" onClick={cerrar}>Ir al sitio de QBD</a>
          <button role="menuitem" type="button" className="perfil-salir" onClick={() => { cerrar(); cerrarSesion() }}>Cerrar sesión</button>
        </div>
      )}
    </div>
  )
}

const ENLACES = [
  ['', 'Inicio'],
  ['formula-magistral', 'Fórmula magistral'],
  ['clinica', 'Clínica'],
  ['sedes', 'Sedes'],
  ['contacto', 'Contacto'],
]

/** Botón de cuenta según quién ingresó. null: nadie, se muestra «Iniciar sesión». */
function accesoDe({ medico, asistente, paciente }, enClinica) {
  const delPaciente = paciente && ['/clinica/citas', nombrePropio(paciente.nombre).split(' ')[0], 'Mi cuenta de paciente']
  if (enClinica && delPaciente) return delPaciente
  if (medico) return ['/medicos', 'Portal de médicos', 'Portal de médicos']
  if (asistente) return ['/medicos', 'Mi consultorio', 'Agenda del consultorio']
  return delPaciente || null
}

/** «Iniciar sesión»: pacientes y profesionales entran por pantallas distintas. */
const INGRESOS = [
  ['/clinica/ingresar', 'Soy paciente', 'Mis citas, recetas e historial'],
  ['/medicos', 'Soy profesional de salud', 'Médicos, clínicas y asistentes'],
]
function MenuIngreso() {
  const [abierto, setAbierto, caja] = useDesplegable()
  return (
    <div className="perfil-menu" ref={caja}>
      <button type="button" className="accion-medico" aria-label="Iniciar sesión" aria-haspopup="menu" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
        <IcoUsuario width={18} height={18} />
        <span>Iniciar sesión</span>
      </button>
      {abierto && (
        <div className="perfil-panel ingreso-panel" role="menu">
          {INGRESOS.map(([r, t, x]) => (
            <a key={r} role="menuitem" href={r} onClick={() => setAbierto(false)}><strong>{t}</strong><small>{x}</small></a>
          ))}
        </div>
      )}
    </div>
  )
}

/** Cabecera de la landing: menú, «Cotizar receta» y acceso al portal de médicos. Sin buscador, favoritos ni carrito. */
export default function Cabecera({ ruta }) {
  const { medico, cerrarSesion, totalUnidades } = useMedico()
  const { paciente, asistente } = useClinica()
  const acceso = accesoDe({ medico, asistente, paciente }, ruta.pagina === 'clinica')
  const [menu, setMenu] = useState(false)
  // Dentro del portal, con sesión: la cabecera es la del médico
  const modoMedico = ruta.pagina === 'medicos' && medico && !medico.debeCambiarContrasena
  const sub = ruta.partes?.[1] ?? ''

  useEffect(() => {
    setMenu(false)
  }, [ruta.pagina, ruta.id])

  const actual = ruta.pagina === 'inicio' ? '' : ruta.pagina

  // Cabecera más compacta y con sombra al bajar por la página
  const [compacta, setCompacta] = useState(false)
  useEffect(() => {
    const alBajar = () => setCompacta(window.scrollY > 40)
    alBajar()
    window.addEventListener('scroll', alBajar, { passive: true })
    return () => window.removeEventListener('scroll', alBajar)
  }, [])

  return (
    <header className={`cabecera cabecera-blanca ${compacta ? 'compacta' : ''} ${modoMedico ? 'cabecera-medico' : ''}`}>
      <div className="contenedor cabecera-grid cabecera-landing">
        <button className="icono-btn solo-movil menu-movil" type="button" aria-label="Abrir menú" onClick={() => setMenu(true)}>
          <IcoMenu />
        </button>

        <div className="cabecera-logo"><Logo /></div>

        <nav className="nav-principal" aria-label="Principal">
          <ul>
            {modoMedico
              ? ENLACES_MEDICO.map(([r, t, subs]) => (
                  <li key={t}><a href={`/${r}`} className={subs.includes(sub) ? 'activo' : ''}>{t}</a></li>
                ))
              : ENLACES.map(([r, t]) => (
                  <li key={t}><a href={`/${r}`} className={actual === r ? 'activo' : ''}>{t}</a></li>
                ))}
          </ul>
        </nav>

        {modoMedico ? (
          <div className="cabecera-acciones">
            <a href="/medicos/carrito" className={`accion-carrito ${['carrito', 'confirmar'].includes(sub) ? 'activo' : ''}`} aria-label={`Carrito, ${totalUnidades} productos`} title="Carrito">
              <IcoCarrito />
              {totalUnidades > 0 && <span className="accion-carrito-num">{totalUnidades}</span>}
            </a>
            <Campana key={medico.cmp} cmp={medico.cmp} />
            <MenuPerfil medico={medico} cerrarSesion={cerrarSesion} />
          </div>
        ) : (
        <div className="cabecera-acciones">
          <a href="/formula-magistral" className="accion-cotizar">
            <IcoReceta width={18} height={18} />
            <span>Cotizar receta</span>
          </a>
          {acceso ? (
            <a href={acceso[0]} className="accion-medico" title={acceso[2]} aria-label={acceso[1]}>
              <IcoUsuario width={18} height={18} />
              <span>{acceso[1]}</span>
            </a>
          ) : <MenuIngreso />}
        </div>
        )}
      </div>

      {/* Menú lateral en celular */}
      <div className={`cajon-fondo ${menu ? 'visible' : ''}`} onClick={() => setMenu(false)} aria-hidden="true" />
      <aside className={`cajon cajon-izq ${menu ? 'abierto' : ''}`} aria-label="Menú" aria-hidden={!menu}>
        <div className="cajon-cabeza">
          <Logo />
          <button className="icono-btn" type="button" aria-label="Cerrar menú" onClick={() => setMenu(false)}>
            <IcoCerrar />
          </button>
        </div>
        {modoMedico ? (
          <>
            <div className="cajon-perfil">
              <Avatar nombre={medico.nombre} foto={medico.fotoUrl} tamano={48} />
              <div>
                <strong>{nombrePropio(medico.nombre)}</strong>
                <small>{identificacion(medico)}</small>
              </div>
            </div>
            <ul className="cajon-lista">
              {ENLACES_MEDICO.map(([r, t]) => (
                <li key={t}><a href={`/${r}`}>{t}</a></li>
              ))}
              <li><a href="/medicos/carrito">Carrito{totalUnidades > 0 ? ` (${totalUnidades})` : ''}</a></li>
              <li><a href="/">Ir al sitio de QBD</a></li>
              <li><button type="button" className="cajon-salir" onClick={() => { setMenu(false); cerrarSesion() }}>Cerrar sesión</button></li>
            </ul>
          </>
        ) : (
          <ul className="cajon-lista">
            {ENLACES.map(([r, t]) => (
              <li key={t}><a href={`/${r}`}>{t}</a></li>
            ))}
            {acceso && <li><a href={acceso[0]}>{acceso[1]}</a></li>}
            {!acceso && <li className="cajon-ingreso">Iniciar sesión</li>}
            {!acceso && INGRESOS.map(([r, t]) => <li key={r}><a href={r}>{t}</a></li>)}
          </ul>
        )}
      </aside>
    </header>
  )
}

// =====================================================================
//  VERSIÓN TIENDA (en pausa): buscador, favoritos, carrito y menú de
//  categorías. Para volver a la tienda, descomenta esto y quita la
//  cabecera de arriba.
// =====================================================================
// const IcoBolsa = (p) => (
//   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
//     <path d="M5 9h14l-1.2 10.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z" />
//     <path d="M9 9V7a3 3 0 0 1 6 0v2M9.5 13v4M14.5 13v4" />
//   </svg>
// )
//
// const enlaceCategoria = (c) => (c.id === 'formulas' ? '/formula-magistral' : `/tienda?cat=${c.id}`)
//
// export default function Cabecera({ ruta }) {
//   const { cantidad, subtotal, favoritos, setCarritoAbierto } = useTienda()
//   const { medico } = useMedico()
//   const [q, setQ] = useState(ruta.query.q ?? '')
//   const [menu, setMenu] = useState(false)
//   // Al elegir una opción del submenú se cierra, aunque el mouse siga encima (se vuelve a abrir al salir y entrar)
//   const [submenuCerrado, setSubmenuCerrado] = useState(false)
//   const cerrarSubmenu = (e) => {
//     if (!e.target.closest('a')) return
//     setSubmenuCerrado(true)
//     e.target.closest('a').blur()
//   }
//
//   useEffect(() => {
//     setMenu(false)
//     setCarritoAbierto(false)
//   }, [setCarritoAbierto, ruta.pagina, ruta.id, ruta.query.cat, ruta.query.q])
//
//   const buscar = (e) => {
//     e.preventDefault()
//     ir(q.trim() ? `/tienda?q=${encodeURIComponent(q.trim())}` : '/tienda')
//   }
//
//   const enTienda = ruta.pagina === 'tienda' || ruta.pagina === 'producto'
//
//   return (
//     <header className="cabecera">
//       <div className="contenedor cabecera-grid">
//         <button className="icono-btn icono-claro solo-movil menu-movil" type="button" aria-label="Abrir menú" onClick={() => setMenu(true)}>
//           <IcoMenu />
//         </button>
//
//         <div className="cabecera-logo"><Logo blanco /></div>
//
//         <form className="buscador" role="search" onSubmit={buscar}>
//           <label htmlFor="buscar-q" className="sr-only">Buscar productos</label>
//           <input id="buscar-q" type="search" placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />
//           <button type="submit" aria-label="Buscar">
//             <IcoBuscar width={20} height={20} />
//           </button>
//         </form>
//
//         <div className="cabecera-acciones">
//           <a href="/medicos" className="accion-medico" title="Pedidos para médicos y clínicas">
//             <IcoUsuario width={18} height={18} />
//             <span>{medico ? 'Mis pedidos (médico)' : 'Soy médico'}</span>
//           </a>
//           <a href="/formula-magistral" className="accion-texto">
//             <IcoReceta width={20} height={20} className="solo-movil" />
//             <span>Cotizar receta</span>
//           </a>
//           <a href="/favoritos" className="icono-btn icono-claro" aria-label={`Favoritos (${favoritos.length})`}>
//             <IcoFavorito width={26} height={26} />
//             {favoritos.length > 0 && <span className="contador">{favoritos.length}</span>}
//           </a>
//           <button type="button" className="carrito-btn" onClick={() => setCarritoAbierto(true)} aria-label={`Carrito, ${cantidad} productos, ${soles(subtotal)}`}>
//             <span className="icono-btn icono-claro">
//               <IcoCarrito width={26} height={26} />
//               <span className="contador">{cantidad}</span>
//             </span>
//             <strong className="carrito-total">{soles(subtotal)}</strong>
//           </button>
//           <a href="/tienda" className="boton-tienda">
//             <span className="boton-tienda-circulo"><IcoBolsa width={22} height={22} /></span>
//             <span className="boton-tienda-texto">Tienda</span>
//           </a>
//         </div>
//
//         <nav className="nav-principal" aria-label="Principal">
//           <ul>
//             <li className={`nav-desplegable ${submenuCerrado ? 'cerrado' : ''}`} onMouseLeave={() => setSubmenuCerrado(false)} onFocus={() => setSubmenuCerrado(false)}>
//               <a href="/tienda" className={enTienda && !ruta.query.ofertas ? 'activo' : ''}>
//                 Tienda <IcoMas width={14} height={14} className="nav-mas" />
//               </a>
//               <ul className="submenu" onClick={cerrarSubmenu}>
//                 {CATEGORIAS.map((c) => {
//                   const I = ICONOS_CATEGORIA[c.icono]
//                   return (
//                     <li key={c.id}>
//                       <a href={enlaceCategoria(c)}><I width={18} height={18} /> {c.nombre}</a>
//                     </li>
//                   )
//                 })}
//               </ul>
//             </li>
//             <li className={`nav-desplegable ${submenuCerrado ? 'cerrado' : ''}`} onMouseLeave={() => setSubmenuCerrado(false)} onFocus={() => setSubmenuCerrado(false)}>
//               <a href="/formula-magistral" className={ruta.pagina === 'formula-magistral' ? 'activo' : ''}>
//                 Fórmula magistral <IcoMas width={14} height={14} className="nav-mas" />
//               </a>
//               <ul className="submenu" onClick={cerrarSubmenu}>
//                 <li><a href="/formula-magistral">¿Qué es una fórmula magistral?</a></li>
//                 <li><a href="/formula-magistral">Cotizar mi receta</a></li>
//                 <li><a href="/tienda?cat=veterinaria">Veterinaria</a></li>
//               </ul>
//             </li>
//             <li><a href="/tienda?ofertas=1" className={ruta.query.ofertas ? 'activo' : ''}>Ofertas</a></li>
//             <li><a href="/sedes" className={ruta.pagina === 'sedes' ? 'activo' : ''}>Sedes</a></li>
//             <li><a href="/contacto" className={ruta.pagina === 'contacto' ? 'activo' : ''}>Contacto</a></li>
//           </ul>
//         </nav>
//       </div>
//
//       {/* Menú lateral en celular */}
//       <div className={`cajon-fondo ${menu ? 'visible' : ''}`} onClick={() => setMenu(false)} aria-hidden="true" />
//       <aside className={`cajon cajon-izq ${menu ? 'abierto' : ''}`} aria-label="Menú" aria-hidden={!menu}>
//         <div className="cajon-cabeza">
//           <Logo />
//           <button className="icono-btn" type="button" aria-label="Cerrar menú" onClick={() => setMenu(false)}>
//             <IcoCerrar />
//           </button>
//         </div>
//         <ul className="cajon-lista">
//           <li><a href="/">Inicio</a></li>
//           <li><a href="/tienda">Tienda</a></li>
//           <li><a href="/formula-magistral">Fórmula magistral</a></li>
//           <li><a href="/tienda?ofertas=1">Ofertas</a></li>
//           <li><a href="/sedes">Sedes</a></li>
//           <li><a href="/contacto">Contacto</a></li>
//           <li><a href="/medicos">{medico ? 'Portal de médicos' : 'Soy médico o clínica'}</a></li>
//         </ul>
//         <p className="cajon-titulo">Categorías</p>
//         <ul className="cajon-lista cajon-cats">
//           {CATEGORIAS.map((c) => {
//             const I = ICONOS_CATEGORIA[c.icono]
//             return (
//               <li key={c.id}><a href={enlaceCategoria(c)}><I width={20} height={20} /> {c.nombre}</a></li>
//             )
//           })}
//         </ul>
//       </aside>
//     </header>
//   )
// }
