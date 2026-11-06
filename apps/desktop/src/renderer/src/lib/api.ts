// Conexión con la API de Rafitas Games (la misma que usa la app móvil).
// Para usar otra dirección, crea apps/desktop/.env con VITE_API_URL=http://...

const URL_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:5004').replace(/\/+$/, '')

/** Error de la API con su código HTTP (para distinguir 404 / 409). */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function pedir<T>(
  ruta: string,
  opciones: { method?: 'GET' | 'POST'; body?: unknown; signal?: AbortSignal } = {}
): Promise<T> {
  const { method = 'GET', body, signal } = opciones
  let respuesta: Response
  try {
    respuesta = await fetch(`${URL_BASE}${ruta}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new Error(`No se pudo conectar con la API (${URL_BASE}). ¿Está encendida?`)
  }

  let datos: unknown = null
  try {
    datos = await respuesta.json()
  } catch {
    datos = null
  }

  if (!respuesta.ok) {
    let mensaje = `Error HTTP ${respuesta.status}`
    if (datos !== null && typeof datos === 'object') {
      const problema = datos as { detail?: unknown }
      if (typeof problema.detail === 'string') mensaje = problema.detail
    }
    throw new ApiError(mensaje, respuesta.status)
  }

  return datos as T
}

/** Devuelve null cuando la API responde con el código indicado. */
export async function nullSi<T>(status: number, promesa: Promise<T>): Promise<T | null> {
  try {
    return await promesa
  } catch (e) {
    if (e instanceof ApiError && e.status === status) return null
    throw e
  }
}

/** Mensaje legible de cualquier error. */
export function mensajeError(e: unknown, porDefecto: string): string {
  return e instanceof Error && e.message ? e.message : porDefecto
}

/** true si el error viene de cancelar la petición (al salir de la pantalla). */
export function esCancelacion(e: unknown): boolean {
  return e instanceof DOMException && e.name === 'AbortError'
}

/** La API manda fechas en UTC; aquí se muestran en hora local: 18:30 */
export function horaLocal(iso: string): string {
  const f = new Date(iso)
  if (Number.isNaN(f.getTime())) return iso
  return `${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`
}

/**
 * Regla del local: sin jornada (turno) abierta no se registra nada nuevo.
 * Devuelve el mensaje de error, o '' si la jornada está abierta.
 */
export async function revisarJornadaAbierta(): Promise<string> {
  try {
    await pedir('/api/caja/resumen')
    return ''
  } catch (e) {
    if (e instanceof ApiError && e.status === 409)
      return 'Primero abre la jornada en "Caja y cortes" (Apertura de jornada).'
    return mensajeError(e, 'No se pudo revisar la jornada.')
  }
}
