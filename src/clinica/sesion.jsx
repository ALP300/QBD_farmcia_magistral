import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ir } from '../rutas.js'
import { useMedico } from '../medicos/sesion.jsx'
import { alVencerClinica, clinicaApi, usarTokenClinica } from './api.js'

const Ctx = createContext(null)

/** Sesión guardada en el navegador de un tipo de cuenta ('paciente' o 'asistente'). */
function useCuenta(tipo) {
  const clave = `qbd-${tipo}-sesion`
  const [cuenta, setCuenta] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem(clave))
      if (s?.token && !(Date.parse(s.expira) <= Date.now())) {
        usarTokenClinica(tipo, s.token)
        return s.cuenta
      }
      localStorage.removeItem(clave)
    } catch {
      /* sin almacenamiento */
    }
    return null
  })
  const salir = useCallback(() => {
    usarTokenClinica(tipo, null)
    setCuenta(null)
    try {
      localStorage.removeItem(clave)
    } catch {
      /* nada */
    }
  }, [clave, tipo])
  /** Recibe lo que devuelven login, registro y cambiar contraseña. */
  const entrar = useCallback((res) => {
    usarTokenClinica(tipo, res.token)
    setCuenta(res[tipo])
    try {
      localStorage.setItem(clave, JSON.stringify({ token: res.token, expira: res.expira, cuenta: res[tipo] }))
    } catch {
      /* dura mientras la pestaña esté abierta */
    }
  }, [clave, tipo])
  useEffect(() => {
    alVencerClinica(tipo, salir)
    return () => alVencerClinica(tipo, null)
  }, [tipo, salir])
  return { cuenta, setCuenta, entrar, salir }
}

/** Sesiones de paciente y de asistente (el médico usa la suya del portal). */
export function SesionClinicaProvider({ children }) {
  const { medico, confirmar } = useMedico()
  const p = useCuenta('paciente')
  const a = useCuenta('asistente')

  // Al abrir: datos al día (verificación, contraseña). Un token revocado cierra la sesión.
  useEffect(() => {
    if (p.cuenta) clinicaApi.perfil().then(p.setCuenta).catch(() => {})
    if (a.cuenta && !medico) clinicaApi.asistente().then(a.setCuenta).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const valor = useMemo(() => {
    const cerrar = (salir, destino) => () =>
      confirmar('¿Cerrar sesión?', 'Tendrás que ingresar de nuevo con tu contraseña.', () => {
        salir()
        ir(destino)
      }, { aceptar: 'Cerrar sesión' })
    return {
      paciente: p.cuenta,
      setPaciente: p.setCuenta,
      entrarPaciente: p.entrar,
      cerrarPaciente: cerrar(p.salir, '/clinica'),
      asistente: a.cuenta,
      entrarAsistente: a.entrar,
      ingresarAsistente: async (documento, contrasena) => a.entrar(await clinicaApi.loginAsistente(documento, contrasena)),
      cerrarAsistente: cerrar(a.salir, '/medicos'),
    }
  }, [p.cuenta, p.setCuenta, p.entrar, p.salir, a.cuenta, a.entrar, a.salir, confirmar])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function useClinica() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useClinica fuera de SesionClinicaProvider')
  return c
}
