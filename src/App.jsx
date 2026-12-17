import { TiendaProvider, useRuta } from './tienda.jsx'
import Cabecera from './components/Cabecera.jsx'
import Pie, { WhatsAppFlotante } from './components/Pie.jsx'
// --- Tienda en pausa (la web es por ahora una landing) ---
// import { PanelCarrito, PaginaCarrito, AvisoAgregado } from './components/Carrito.jsx'
// import Tienda from './paginas/Tienda.jsx'
// import Detalle from './paginas/Detalle.jsx'
import Inicio from './paginas/Inicio.jsx'
import { FormulaMagistral, Sedes, Contacto } from './paginas/Informativas.jsx'
// import { Favoritos } from './paginas/Informativas.jsx'
import { SesionMedicoProvider } from './medicos/sesion.jsx'
import PortalMedicos from './medicos/Portal.jsx'

function Pagina({ ruta }) {
  switch (ruta.pagina) {
    // Tienda en pausa: tienda, producto, favoritos y carrito llevan al inicio
    // case 'tienda': return <Tienda ruta={ruta} />
    // case 'producto': return <Detalle id={ruta.id} />
    case 'formula-magistral': return <FormulaMagistral />
    case 'sedes': return <Sedes />
    case 'contacto': return <Contacto />
    // case 'favoritos': return <Favoritos />
    // case 'carrito': return <PaginaCarrito />
    case 'medicos': return <PortalMedicos ruta={ruta} />
    default: return <Inicio />
  }
}

export default function App() {
  const ruta = useRuta()
  return (
    <TiendaProvider>
      <SesionMedicoProvider>
      <a href="#contenido" className="saltar" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus() }}>
        Saltar al contenido
      </a>
      <Cabecera ruta={ruta} />
      <main id="contenido" tabIndex={-1}>
        <Pagina ruta={ruta} />
      </main>
      <Pie />
      {/* Tienda en pausa: <PanelCarrito /> <AvisoAgregado /> */}
      {ruta.pagina !== 'medicos' && <WhatsAppFlotante />}
      </SesionMedicoProvider>
    </TiendaProvider>
  )
}
