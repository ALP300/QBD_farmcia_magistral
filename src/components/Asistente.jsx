import { useEffect, useRef, useState } from 'react'
import { EMPRESA, enlaceWhatsApp, esMarcador } from '../config.js'
import { sedesActuales } from '../sedes.js'
import { API_URL } from '../medicos/api.js'

const si = (v) => (esMarcador(v) ? null : v)

/* Respuestas fijas: salen de config.js y nunca inventan un dato que falta. */
const TEMAS = [
  {
    claves: /veterinari|mascota|perro|gato/,
    responder: () => 'No preparamos fórmulas veterinarias.',
  },
  {
    claves: /envio|envian|delivery|domicilio/,
    responder: () => (si(EMPRESA.coberturaEnvio) ? `Sí, coordinamos entregas a ${EMPRESA.coberturaEnvio}.` : 'Coordinamos la entrega al cotizar tu receta: puedes recogerla en una sede o pedir delivery.'),
    enlace: ['Cotizar mi receta', '/formula-magistral'],
  },
  {
    claves: /yape|plin|tarjeta|\bpag(o|ar)\b/,
    responder: () => (si(EMPRESA.mediosPago) ? `Aceptamos ${EMPRESA.mediosPago}.` : 'Te confirmamos los medios de pago al cotizar.'),
    enlace: ['Cotizar mi receta', '/formula-magistral'],
  },
  {
    pregunta: '¿Cómo cotizo mi receta?',
    claves: /cotiz|precio|cuesta|costo|cuanto (vale|sale)|presupuesto/,
    responder: () => 'Entra a «Cotizar receta», completa tus datos y envía la foto de tu receta por WhatsApp. Un químico farmacéutico la revisa y te confirma el precio y la fecha. También puedes llevarla a una sede.',
    enlace: ['Cotizar mi receta', '/formula-magistral'],
  },
  {
    pregunta: '¿Dónde están?',
    claves: /sede|donde (est|qued|se ub)|direccion|ubica|horario|que hora|abren|atienden|telefono/,
    responder: () => {
      const sedes = sedesActuales()
      const datos = sedes.map((s) => [s.nombre, s.direccion, s.telefono, s.horario?.join(', ')].filter(Boolean).join(' · '))
      return `Tenemos ${sedes.length} sedes:\n${datos.join('\n')}${sedes.some((s) => !s.horario?.length) ? '\nConfirma el horario con nosotros antes de venir.' : ''}`
    },
    enlace: ['Ver sedes', '/sedes'],
  },
  {
    pregunta: '¿Qué es una fórmula magistral?',
    claves: /que es|formula magistral|magistral|significa/,
    responder: () => 'Es un medicamento preparado de forma individual para ti, con la dosis, la forma y la base que indica la receta de tu médico.',
    enlace: ['Conocer más', '/formula-magistral'],
  },
  {
    pregunta: 'Soy médico, ¿cómo ingreso?',
    claves: /\b(soy )?(medico|doctor|doctora|clinica)\b|portal|acceso|contrasena|cmp/,
    responder: () => 'Entra a «Iniciar sesión», arriba a la derecha, elige «Soy profesional de salud» y usa tu CMP o el código de tu clínica. Si aún no tienes acceso, solicítalo con el formulario.',
    enlace: ['Solicitar acceso', '/acceso-medicos'],
  },
  {
    claves: /receta/,
    responder: () => 'Sí, necesitas receta. Preparamos a partir de la receta de un médico, odontólogo u obstetra.',
    enlace: ['Cotizar mi receta', '/formula-magistral'],
  },
  {
    claves: /demora|tarda|plazo|cuando (esta|estara)|dias/,
    responder: () => `Depende de la fórmula; al cotizar te confirmamos la fecha.${si(EMPRESA.plazoPreparacion) ? ` Plazo habitual: ${EMPRESA.plazoPreparacion}.` : ''}`,
    enlace: ['Cotizar mi receta', '/formula-magistral'],
  },
]
const SALUD = /dosis|cuanto (tomo|debo tomar)|puedo tomar|me duele|dolor|embaraz|alergi|sintoma|efecto|diagnos/
const EMERGENCIA = /emergencia|intoxic|sobredosis|no (puede|puedo) respirar|convulsi/
const normal = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function respuestaFija(texto) {
  const t = normal(texto)
  if (EMERGENCIA.test(t)) return { texto: 'Si es una emergencia, llama ahora al 106 (SAMU) o ve a emergencias.' }
  if (SALUD.test(t)) return { texto: 'No puedo dar indicaciones médicas. Consulta a tu médico o al químico farmacéutico de QBD.', enlace: ['Contacto', '/contacto'] }
  const tema = TEMAS.find((x) => x.claves.test(t))
  return tema ? { texto: tema.responder(), enlace: tema.enlace } : null
}

let sinIA = false // el servidor no tiene el asistente: no se vuelve a intentar en esta visita

/** Respuesta de la IA del backend (api/web/asistente), o null si no está disponible. */
async function preguntarIA(mensajes) {
  if (sinIA) return null
  const control = new AbortController()
  const t = setTimeout(() => control.abort(), 20000)
  try {
    const res = await fetch(`${API_URL}/web/asistente`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: mensajes.filter((m) => !m.fija).slice(-10).map((m) => ({ role: m.de === 'yo' ? 'user' : 'assistant', content: m.texto })) }),
      signal: control.signal,
    })
    if ([401, 404, 405, 503].includes(res.status)) sinIA = true
    return res.ok ? (await res.json())?.respuesta || null : null
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

export default function Asistente() {
  const [abierto, setAbierto] = useState(false)
  const [mensajes, setMensajes] = useState([])
  const [texto, setTexto] = useState('')
  const [pensando, setPensando] = useState(false)
  const lista = useRef(null)
  const entrada = useRef(null)
  const boton = useRef(null)

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight })
  }, [mensajes, pensando, abierto])
  useEffect(() => {
    if (!abierto) return
    entrada.current?.focus({ preventScroll: true })
    const esc = (e) => e.key === 'Escape' && cerrar()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [abierto])

  function cerrar() {
    setAbierto(false)
    boton.current?.focus({ preventScroll: true })
  }

  const elegir = (tema) =>
    setMensajes((m) => [...m, { de: 'yo', texto: tema.pregunta, fija: true }, { de: 'qbd', texto: tema.responder(), enlace: tema.enlace, fija: true }])

  async function enviar(e) {
    e.preventDefault()
    const t = texto.trim()
    if (!t || pensando) return
    const nuevos = [...mensajes, { de: 'yo', texto: t }]
    setMensajes(nuevos)
    setTexto('')
    // Las emergencias se responden al instante, sin esperar a la IA
    const urgente = EMERGENCIA.test(normal(t))
    let respuesta = null
    if (!urgente) {
      setPensando(true)
      respuesta = await preguntarIA(nuevos)
      setPensando(false)
    }
    const r = respuesta
      ? { texto: respuesta }
      : { ...(respuestaFija(t) ?? { texto: 'No tengo esa respuesta. Escríbenos y una persona de QBD te ayuda.', enlace: ['Contacto', '/contacto'] }), fija: true }
    setMensajes((m) => [...m, { de: 'qbd', ...r }])
  }

  const wa = enlaceWhatsApp('Hola QBD, tengo una consulta.')
  return (
    <>
      <button ref={boton} type="button" className={`asis-boton ${abierto ? 'abierto' : ''}`} onClick={() => (abierto ? cerrar() : setAbierto(true))} aria-expanded={abierto} aria-label={abierto ? 'Cerrar asistente' : 'Abrir asistente'} title="Asistente QBD">
        <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {abierto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 11h.01M12 11h.01M16 11h.01" />}
        </svg>
      </button>
      {abierto && (
        <section className="asis-panel" role="dialog" aria-label="Asistente QBD">
          <header>
            <img src="img/isotipo-qbd.png" alt="" />
            <div><strong>Asistente QBD</strong><small>Respuestas automáticas</small></div>
            <button type="button" onClick={cerrar} aria-label="Cerrar asistente">✕</button>
          </header>
          <div className="asis-lista" ref={lista} aria-live="polite">
            <p className="asis-msj qbd">¡Hola! Te ayudo con sedes, recetas y cómo pedir. No doy consejos médicos.</p>
            {mensajes.map((m, n) => (
              <div key={n} className={`asis-msj ${m.de}`}>
                {m.texto}
                {m.enlace && <a href={m.enlace[1]} onClick={() => window.innerWidth < 640 && setAbierto(false)}>{m.enlace[0]} →</a>}
              </div>
            ))}
            {pensando && <p className="asis-msj qbd asis-pensando" aria-label="Escribiendo"><i /><i /><i /></p>}
            {!pensando && (
              <div className="asis-temas">
                {TEMAS.filter((t) => t.pregunta && !mensajes.some((m) => m.texto === t.pregunta)).map((t) => (
                  <button key={t.pregunta} type="button" onClick={() => elegir(t)}>{t.pregunta}</button>
                ))}
                {wa && <a href={wa} target="_blank" rel="noopener">Hablar con una persona</a>}
              </div>
            )}
          </div>
          <form onSubmit={enviar}>
            <label htmlFor="asis-texto" className="sr-only">Tu pregunta</label>
            <input ref={entrada} id="asis-texto" value={texto} maxLength={400} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe tu pregunta" autoComplete="off" />
            <button type="submit" disabled={!texto.trim() || pensando} aria-label="Enviar">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </form>
          <p className="asis-nota">No escribas datos personales ni de tu salud.</p>
        </section>
      )}
    </>
  )
}
