import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { EMPRESA, SEDES, esMarcador } from './src/config.js'
import { ESPECIALIDADES } from './src/data/especialidades.js'

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const SITIO = (EMPRESA.sitioWeb || '').trim().replace(/\/+$/, '')

/** Etiquetas para compartir (WhatsApp, Facebook) y para buscadores. Las que necesitan dirección completa salen si hay EMPRESA.sitioWeb. */
function etiquetas({ titulo, descripcion, ruta = '', imagen }) {
  const t = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="es_PE" />`,
    `<meta property="og:site_name" content="${esc(EMPRESA.nombre)}" />`,
    `<meta property="og:title" content="${esc(titulo)}" />`,
    `<meta property="og:description" content="${esc(descripcion)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ]
  const img = imagen || (SITIO ? `${SITIO}/img/banner-qbd.png` : null)
  if (img) t.push(`<meta property="og:image" content="${esc(img)}" />`)
  if (SITIO) t.push(`<link rel="canonical" href="${SITIO}/${ruta}" />`, `<meta property="og:url" content="${SITIO}/${ruta}" />`)
  return t.join('\n    ')
}

/** Ficha del negocio para Google, solo con los datos ya completos en config.js. */
function ficha() {
  const dato = (v) => (esMarcador(v) ? undefined : v)
  const datos = {
    '@context': 'https://schema.org',
    '@type': 'Pharmacy',
    name: EMPRESA.nombre,
    url: SITIO || undefined,
    telephone: dato(EMPRESA.telefono),
    email: dato(EMPRESA.correo),
    sameAs: [EMPRESA.facebook, EMPRESA.instagram, EMPRESA.tiktok].filter(Boolean),
    department: SEDES.filter((s) => dato(s.direccion)).map((s) => ({
      '@type': 'Pharmacy',
      name: `${EMPRESA.nombre} - ${s.nombre}`,
      telephone: dato(s.telefono),
      address: { '@type': 'PostalAddress', streetAddress: s.direccion, addressLocality: dato(s.ciudad), addressCountry: 'PE' },
    })),
  }
  return `<script type="application/ld+json">${JSON.stringify(datos).replace(/</g, '\\u003c')}</script>`
}

// Páginas de la web: el build crea un archivo por cada una, para que /sedes abra directo sin configurar el hosting.
const PAGINAS = [
  ['formula-magistral', 'Fórmula magistral', 'Qué es una fórmula magistral, cómo se prepara y cómo cotizar tu receta en QBD.'],
  ['sedes', 'Sedes', 'Direcciones, teléfonos y horarios de las sedes de QBD Farmacia Magistral.'],
  ['contacto', 'Contacto', 'Escríbenos por WhatsApp, llámanos o visítanos en una de nuestras sedes.'],
  ['acceso-medicos', 'Solicitar acceso', 'Solicita tu acceso al portal de pedidos de QBD para médicos y clínicas.'],
  ['clinica', 'Clínica', 'Reserva tu consulta dermatológica con un médico de tu elección o con el primero disponible.'],
  ['medicos', 'Portal de médicos', 'Portal de pedidos de QBD para médicos y clínicas.'],
]
// Pantallas que piden iniciar sesión: no van a Google
const PRIVADAS = [
  ...['carrito', 'confirmar', 'pedidos', 'pedido', 'frecuentes', 'pacientes', 'cuenta', 'editar-perfil', 'contrasena',
    'agenda', 'horario', 'historias', 'historia', 'receta', 'asistentes'].map((p) => `medicos/${p}`),
  ...['reservar', 'ingresar', 'registro', 'recuperar', 'nueva-clave', 'citas', 'pedido', 'historial', 'cuenta'].map((p) => `clinica/${p}`),
]

/** Un archivo por página, sitemap.xml y robots.txt. */
function paginasParaGoogle() {
  return {
    name: 'qbd-paginas-para-google',
    enforce: 'post',
    transformIndexHtml(html) {
      const titulo = /<title>([^<]*)<\/title>/.exec(html)[1]
      const descripcion = /name="description"\s+content="([^"]*)"/.exec(html)[1]
      return html.replace('</title>', `</title>\n    <!--seo-->\n    ${etiquetas({ titulo, descripcion })}\n    <!--/seo-->\n    ${ficha()}`)
    },
    generateBundle(_, bundle) {
      const base = String(bundle['index.html'].source)
      const cambiar = (html, patron, nuevo) => {
        if (!patron.test(html)) this.error(`index.html cambió: no se encontró ${patron}`)
        return html.replace(patron, () => nuevo)
      }
      const sinIndexar = (html) => cambiar(html, /<!--seo-->[\s\S]*?<!--\/seo-->/, '<meta name="robots" content="noindex" />')
      const crear = (fileName, source) => this.emitFile({ type: 'asset', fileName, source })
      for (const [ruta, nombre, descripcion] of PAGINAS) {
        const titulo = `${nombre} | ${EMPRESA.nombre}`
        let html = cambiar(base, /<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`)
        html = cambiar(html, /(name="description"\s+content=")[^"]*"/, `name="description" content="${esc(descripcion)}"`)
        html = cambiar(html, /<!--seo-->[\s\S]*?<!--\/seo-->/, etiquetas({ titulo, descripcion, ruta }))
        crear(`${ruta}.html`, html)
        // «medicos» y «clinica» también son carpetas (medicos/pedidos.html): con su index abren igual en cualquier hosting
        if (ruta === 'medicos' || ruta === 'clinica') crear(`${ruta}/index.html`, html)
      }
      for (const p of PRIVADAS) crear(`${p}.html`, sinIndexar(base))
      crear('404.html', sinIndexar(base)) // dirección desconocida: abre el inicio
      for (const e of ESPECIALIDADES) {
        const ruta = `especialidades/${e.id}`
        const titulo = `${e.titulo} | ${EMPRESA.nombre}`
        const descripcion = `${e.intro} Con receta médica.`
        const imagen = `https://images.unsplash.com/${e.foto}?auto=format&fit=crop&w=1200&h=630&q=70`
        // Contenido para buscadores; React lo reemplaza por la página completa
        const contenido = [
          `<main><h1>${esc(e.titulo)}</h1><p>${esc(e.intro)}</p><ul>`,
          ...e.puntos.map(([t, d]) => `<li><strong>${esc(t)}</strong>: ${esc(d)}</li>`),
          `</ul><p>Formas: ${esc(e.formas.join(', '))}.</p>`,
          `<p>${ESPECIALIDADES.filter((x) => x !== e).map((x) => `<a href="/especialidades/${x.id}">${esc(x.nombre)}</a>`).join(' · ')}</p>`,
          `<p><a href="/formula-magistral">Cotizar mi receta</a></p></main>`,
        ].join('')
        let html = cambiar(base, /<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`)
        html = cambiar(html, /(name="description"\s+content=")[^"]*"/, `name="description" content="${esc(descripcion)}"`)
        html = cambiar(html, /<!--seo-->[\s\S]*?<!--\/seo-->/, etiquetas({ titulo, descripcion, ruta, imagen }))
        html = cambiar(html, /<div id="root"><\/div>/, `<div id="root">${contenido}</div>`)
        crear(`${ruta}.html`, html)
      }
      const robots = ['User-agent: *', 'Allow: /']
      if (SITIO) {
        const urls = ['', ...PAGINAS.map(([ruta]) => ruta), ...ESPECIALIDADES.map((e) => `especialidades/${e.id}`)]
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITIO}/${u}</loc></url>`).join('\n')}\n</urlset>\n`,
        })
        robots.push(`Sitemap: ${SITIO}/sitemap.xml`)
      } else {
        this.warn('Falta EMPRESA.sitioWeb en src/config.js: no se generó sitemap.xml.')
      }
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots.join('\n') + '\n' })
    },
  }
}

export default defineConfig({
  plugins: [react(), paginasParaGoogle()],
  // La web va en la raíz del dominio (qbdfm.com)
  base: '/',
})
