/** S/ 1,234.50 — null es "Consultar" (producto sin precio en la Lista A). */
export function soles(valor) {
  if (valor === null || valor === undefined) return 'Consultar'
  return `S/ ${Number(valor).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** "SANTIAGO CASTAÑEDA URBINA" → "Santiago Castañeda Urbina". */
export function nombrePropio(texto) {
  return (texto ?? '')
    .trim()
    .toLowerCase()
    .replace(/(^|\s)\S/g, (l) => l.toUpperCase())
}

export function saludo() {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

/** El backend guarda las fechas en hora de Lima sin zona horaria: se muestran tal cual. */
export function fecha(iso) {
  if (!iso) return ''
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso)
  if (!m) return iso
  const [, a, mes, d, h, min] = m
  return `${d}/${mes}/${a} ${h}:${min}`
}

/** "CMP 091379" o "Código CL0001". */
export function identificacion(p) {
  return `${p?.tipo === 'CLINICA' ? 'Código' : 'CMP'} ${p?.cmp ?? ''}`.trim()
}

export function iniciales(nombre) {
  const partes = (nombre ?? '').trim().split(/\s+/).filter(Boolean)
  return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase() || 'QBD'
}

export const ESTADOS = {
  PENDIENTE: { color: '#d97706', texto: 'Pendiente' },
  RECIBIDO: { color: '#0076be', texto: 'Recibido' },
  'EN PROCESO': { color: '#6d28d9', texto: 'En proceso' },
  LISTO: { color: '#0aa846', texto: 'Listo' },
  ENTREGADO: { color: '#15803d', texto: 'Entregado' },
  ANULADO: { color: '#94a3b8', texto: 'Anulado' },
}

export const colorEstado = (e) => ESTADOS[e]?.color ?? '#5a7186'

/** Aviso del pedido para la sede, sin datos del paciente (son de salud). */
export function mensajePedido(pedido, medico) {
  return [
    `*Nuevo pedido #${pedido.id}* desde la web QBD Médicos`,
    medico ? `Médico: ${medico.nombre} (${identificacion(medico)})` : null,
    pedido.sede ? `Sede: ${pedido.sede}` : null,
    '',
    ...(pedido.detalles ?? []).map((d) => `• ${d.cantidad} x ${d.producto}`),
    '',
    `Total estimado: ${soles(pedido.total)}`,
    'Revísalo en el sistema: Pedidos de Médicos.',
  ]
    .filter((x) => x !== null)
    .join('\n')
}

export function enlaceWhatsappSede(pedido, medico) {
  if (!pedido?.sedeWhatsapp) return null
  return `https://wa.me/${pedido.sedeWhatsapp}?text=${encodeURIComponent(mensajePedido(pedido, medico))}`
}
