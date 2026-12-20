/** Claves de localStorage compartidas entre pestañas (RF-06). */
export const ULTIMA_ACTIVIDAD_KEY = 'ultimaActividad';
/** Se escribe al cerrar sesión para que las demás pestañas también la cierren: "<timestamp>|<motivo>". */
export const CIERRE_SESION_KEY = 'cierreSesion';
/** RN-13 · Username recordado ("Recordar mi usuario"). Nunca se guarda la contraseña. */
export const USUARIO_RECORDADO_KEY = 'usuarioRecordado';

/** RF-06 · Minutos de inactividad que aplica el backend (llegan en el login y en cada renovación). */
export const INACTIVIDAD_MINUTOS_KEY = 'inactividadMinutos';

/** Límite de inactividad en ms: el del backend si ya se recibió; si no, el de environment. */
export function limiteInactividadMs(porDefectoMinutos: number): number {
  const minutos = Number(localStorage.getItem(INACTIVIDAD_MINUTOS_KEY));
  return (Number.isFinite(minutos) && minutos > 0 ? minutos : porDefectoMinutos) * 60_000;
}

export type MotivoCierre = 'inactividad' | 'expirada' | 'cuenta-eliminada' | '';

/** Avisa a las demás pestañas (evento storage) de que la sesión se cerró. */
export function avisarCierre(motivo: MotivoCierre) {
  localStorage.setItem(CIERRE_SESION_KEY, `${Date.now()}|${motivo}`);
}

/** RN-10 · ¿Pasó el límite desde la última actividad registrada? Sin registro no se considera vencida. */
export function inactividadVencida(limiteMs: number, ahora = Date.now()): boolean {
  const ultima = Number(localStorage.getItem(ULTIMA_ACTIVIDAD_KEY));
  return Number.isFinite(ultima) && ultima > 0 && ahora - ultima >= limiteMs;
}

/** Mensajes del login según el motivo de cierre. */
export const MENSAJES_CIERRE: Record<Exclude<MotivoCierre, ''>, string> = {
  inactividad: 'Tu sesión se cerró por inactividad. Inicia sesión de nuevo.',
  expirada: 'Tu sesión expiró. Inicia sesión de nuevo.',
  'cuenta-eliminada': 'Tu cuenta fue eliminada.',
};
