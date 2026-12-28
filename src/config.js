// =====================================================================
//  DATOS DE QBD — EDITA SOLO ESTE ARCHIVO
//  Todo lo que está entre [CORCHETES] es un marcador pendiente.
//  Reemplázalo por el dato real y guarda: la web se actualiza sola.
// =====================================================================

export const EMPRESA = {
  nombre: 'QBD Farmacia Magistral',
  // Dirección de la web publicada, ej. 'https://www.midominio.pe'. Se usa para Google (sitemap) y al compartir el enlace.
  sitioWeb: 'https://qbdfm.com',
  // WhatsApp en formato internacional, solo dígitos. Ej. Perú: '51987654321'
  whatsapp: '51952202143',
  // Como se muestra en pantalla. Ej: '987 654 321'
  whatsappVisible: '+51 952 202 143',
  telefono: '+51 952 202 143',
  correo: '', // vacío = no se muestra en la web
  // Químico Farmacéutico responsable y su colegiatura (C.Q.F.P.)
  qfResponsable: '[NOMBRE DEL Q.F. RESPONSABLE]',
  cqfp: '[N° C.Q.F.P.]',
  // Autorización sanitaria del establecimiento (DIGEMID / DIRESA)
  registroSanitario: '[N° AUTORIZACIÓN SANITARIA]',
  ruc: '[RUC]',
  razonSocial: '[RAZÓN SOCIAL]',
  // Enlaces (deja '' si no tienes alguna red: no se muestra)
  facebook: 'https://www.facebook.com/QBDFarmaciaMagistral',
  instagram: '',
  tiktok: '',
  libroReclamaciones: '', // URL del Libro de Reclamaciones virtual
  // Textos de la tienda
  coberturaEnvio: '[ZONAS DE ENVÍO]', // ej. 'Puno, Juliaca y alrededores'
  mediosPago: '[MEDIOS DE PAGO]', // ej. 'Yape, Plin, transferencia y efectivo'
  plazoPreparacion: '[PLAZO DE PREPARACIÓN]', // ej. '24 a 48 horas'
}

// Fotos y video reales de QBD (sección «Conoce nuestro laboratorio» del inicio).
// Pon los archivos en public/img/ y agrégalos aquí. Mientras esté vacío, la sección no aparece.
export const LABORATORIO_QBD = {
  fotos: [], // ej. [{ src: 'img/laboratorio-1.jpg', texto: 'Área de pesado' }]
  video: '', // 'img/laboratorio.mp4' o un enlace de YouTube
}

// Sedes. Los datos salen del sistema (Administración > Sede): nombre, dirección, teléfono y horario
// se leen de la API al abrir la web (ver src/sedes.js), y las sedes nuevas aparecen solas.
// Esta lista solo pone la foto y la ciudad (por el id de la sede en el sistema), el orden,
// y sirve de respaldo mientras la API responde o si no está disponible.
// Foto: código de Unsplash o ruta propia (ej. 'img/sede-central.jpg'). Mejor una foto real de la sede.
export const SEDES = [
  {
    id: 15,
    nombre: 'Sede Central',
    ciudad: 'Lima',
    direccion: 'Jr. Guardia civil sur, Urb. Villa Alegre, Surco. - LIMA',
    telefono: '995575050',
    foto: 'photo-1789108978116-2763682414a4',
    principal: true,
  },
  {
    id: 1,
    nombre: 'Sede Lima',
    ciudad: 'Lima',
    direccion: 'SANTIAGO DE SURCO - LIMA',
    telefono: '',
    foto: 'photo-1576091358783-a212ec293ff3',
  },
  {
    id: 3,
    nombre: 'Sede Puno',
    ciudad: 'Puno',
    direccion: 'Jr. Tacna Nro. 802 - PUNO',
    telefono: '995996009',
    foto: 'photo-1631217868264-e5b90bb7e133',
  },
  {
    id: 2,
    nombre: 'Sede Juliaca',
    ciudad: 'Juliaca',
    direccion: 'Jr. Ica 159 JULIACA - PUNO',
    telefono: '995996006',
    foto: 'photo-1696861308115-54a5e5a134b0',
  },
  {
    id: 4,
    nombre: 'Sede Tacna',
    ciudad: 'Tacna',
    direccion: 'ASOC. LAS PALMERAS Mz. A LtE 2 - TACNA',
    telefono: '940423958',
    foto: 'photo-1631217871099-88310a909a32',
  },
  {
    id: 12,
    nombre: 'Sede Sicuani',
    ciudad: 'Sicuani',
    direccion: 'Av. Manuel Callo Nro. 222, SICUANI - CUSCO',
    telefono: '984369646',
    foto: 'photo-1582719471384-894fbb16e074',
  },
]

// Devuelve true si el valor sigue siendo un marcador [ASÍ].
export const esMarcador = (v) => !v || /^\[.*\]$/.test(String(v).trim())

// Enlace de WhatsApp con mensaje. Si el número aún es marcador, devuelve null.
export function enlaceWhatsApp(mensaje = '') {
  const num = String(EMPRESA.whatsapp).replace(/\D/g, '')
  if (esMarcador(EMPRESA.whatsapp) || num.length < 9) return null
  const q = mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''
  return `https://wa.me/${num}${q}`
}
