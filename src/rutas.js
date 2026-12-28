// Rutas de la web, sin #: /sedes, /medicos/pedidos, /medicos/pedido?id=12
// El build crea un archivo por página (vite.config.js), así que recargar o abrir un enlace directo funciona
// en cualquier hosting estático. Si agregas una página, agrégala también en PAGINAS de vite.config.js.
import { useEffect, useState } from 'react'

const CAMBIO = 'qbd-ruta'

/** Enlaces antiguos (#/sedes, #/especialidad/x, #/medicos/pedido/12) a su dirección nueva. */
function pasarHashARuta() {
  if (!window.location.hash.startsWith('#/')) return
  const nueva = window.location.hash
    .slice(1)
    .replace(/^\/especialidad\//, '/especialidades/')
    .replace(/^\/medicos\/pedido\/(\d+)/, '/medicos/pedido?id=$1')
  window.history.replaceState(null, '', nueva.replace(/^\/+/, '/'))
}

function leerRuta() {
  const camino = window.location.pathname.replace(/(\/index)?\.html$/, '')
  const partes = camino.split('/').filter(Boolean)
  return { pagina: partes[0] || 'inicio', id: partes[1], partes, query: Object.fromEntries(new URLSearchParams(window.location.search)) }
}

/** Va a otra página sin recargar. Ej.: ir('/medicos/pedidos') */
export function ir(destino) {
  if (destino !== window.location.pathname + window.location.search) window.history.pushState(null, '', destino)
  window.dispatchEvent(new Event(CAMBIO))
}

export function useRuta() {
  const [ruta, setRuta] = useState(() => {
    pasarHashARuta()
    return leerRuta()
  })
  useEffect(() => {
    const cambio = () => {
      setRuta(leerRuta())
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    const hash = () => {
      if (!window.location.hash.startsWith('#/')) return
      pasarHashARuta()
      cambio()
    }
    // Los enlaces internos (<a href="/sedes">) cambian de página sin recargar; Ctrl+clic y demás siguen normales
    const clic = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      const a = e.target.closest?.('a[href]')
      if (!a || !a.getAttribute('href').startsWith('/') || a.origin !== window.location.origin) return
      if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return
      e.preventDefault()
      ir(a.pathname + a.search)
    }
    window.addEventListener(CAMBIO, cambio)
    window.addEventListener('popstate', cambio)
    window.addEventListener('hashchange', hash)
    document.addEventListener('click', clic)
    return () => {
      window.removeEventListener(CAMBIO, cambio)
      window.removeEventListener('popstate', cambio)
      window.removeEventListener('hashchange', hash)
      document.removeEventListener('click', clic)
    }
  }, [])
  return ruta
}
