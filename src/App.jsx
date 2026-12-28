import { useEffect } from 'react'
import { TiendaProvider } from './tienda.jsx'
import { useRuta } from './rutas.js'
import Cabecera from './components/Cabecera.jsx'
import Pie, { WhatsAppFlotante } from './components/Pie.jsx'
// --- Tienda en pausa (la web es por ahora una landing) ---
// import { PanelCarrito, PaginaCarrito, AvisoAgregado } from './components/Carrito.jsx'
// import Tienda from './paginas/Tienda.jsx'
// import Detalle from './paginas/Detalle.jsx'
import Inicio from './paginas/Inicio.jsx'
import Especialidad from './paginas/Especialidad.jsx'
import AccesoMedicos from './paginas/Acceso.jsx'
import Asistente from './components/Asistente.jsx'
import { ESPECIALIDADES } from './data/especialidades.js'
import { FormulaMagistral, Sedes, Contacto } from './paginas/Informativas.jsx'
// import { Favoritos } from './paginas/Informativas.jsx'
import { SesionMedicoProvider } from './medicos/sesion.jsx'
import PortalMedicos from './medicos/Portal.jsx'
import { SesionClinicaProvider } from './clinica/sesion.jsx'
import Clinica from './clinica/Clinica.jsx'

function Pagina({ ruta }) {
  switch (ruta.pagina) {
    // Tienda en pausa: tienda, producto, favoritos y carrito llevan al inicio
    // case 'tienda': return <Tienda ruta={ruta} />
    // case 'producto': return <Detalle id={ruta.id} />
    case 'formula-magistral': return <FormulaMagistral />
    case 'especialidades': return <Especialidad key={ruta.id} id={ruta.id} />
    case 'acceso-medicos': return <AccesoMedicos />
    case 'sedes': return <Sedes />
    case 'contacto': return <Contacto />
    // case 'favoritos': return <Favoritos />
    // case 'carrito': return <PaginaCarrito />
    case 'medicos': return <PortalMedicos ruta={ruta} />
    case 'clinica': return <Clinica ruta={ruta} />
    default: return <Inicio />
  }
}

const TITULO = 'QBD Farmacia Magistral | Fórmulas magistrales'
const TITULOS = { 'formula-magistral': 'Fórmula magistral', sedes: 'Sedes', contacto: 'Contacto', 'acceso-medicos': 'Solicitar acceso', medicos: 'Portal de médicos', clinica: 'Clínica' }

export default function App() {
  const ruta = useRuta()
  useEffect(() => {
    const t = ruta.pagina === 'especialidades' ? (ESPECIALIDADES.find((e) => e.id === ruta.id) ?? ESPECIALIDADES[0]).titulo : TITULOS[ruta.pagina]
    document.title = t ? `${t} | QBD Farmacia Magistral` : TITULO
  }, [ruta.pagina, ruta.id])
  return (
    <TiendaProvider>
      <SesionMedicoProvider>
      <SesionClinicaProvider>
      <a href="#contenido" className="saltar" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus() }}>
        Saltar al contenido
      </a>
      <Cabecera ruta={ruta} />
      <main id="contenido" tabIndex={-1}>
        <Pagina ruta={ruta} />
      </main>
      <Pie />
      {/* Tienda en pausa: <PanelCarrito /> <AvisoAgregado /> */}
      {ruta.pagina !== 'medicos' && ruta.pagina !== 'clinica' && <WhatsAppFlotante />}
      {ruta.pagina !== 'medicos' && ruta.pagina !== 'clinica' && <Asistente />}
      </SesionClinicaProvider>
      </SesionMedicoProvider>
    </TiendaProvider>
  )
}
