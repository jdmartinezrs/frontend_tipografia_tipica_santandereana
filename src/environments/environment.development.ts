export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api',
  /** RF-06 · Respaldo: el tiempo real llega del backend (app.auth.idle-minutes) al iniciar sesión. */
  idleMinutes: 15,
  /** RF-06 · Segundos de aviso "¿Sigues ahí?" antes del cierre. */
  idleWarningSeconds: 60,
  previewsOrigin: 'https://atkxtafoqthwokzfafen.supabase.co',
};
