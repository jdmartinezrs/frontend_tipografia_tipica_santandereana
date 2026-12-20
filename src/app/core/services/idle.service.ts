import { HttpClient } from '@angular/common/http';
import { inject, Injectable, NgZone, signal } from '@angular/core';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../features/auth/services/auth.service';
import { IdleWarningDialog, IdleWarningData, IdleWarningResult } from '../components/idle-warning-dialog';
import { CIERRE_SESION_KEY, limiteInactividadMs, MotivoCierre, ULTIMA_ACTIVIDAD_KEY } from './session-keys';

const EVENTOS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'] as const;
/** Cada cuánto se guarda la hora de actividad (evita escribir en cada movimiento del mouse). */
export const ESCRITURA_MS = 5_000;
/** Cada cuánto, como máximo, se avisa al backend de que el usuario sigue activo (RN-6). */
export const AVISO_BACKEND_MS = 60_000;
const REVISION_MS = 1_000;

/**
 * RF-06 · Cierre de sesión por inactividad en el navegador.
 * La hora de la última interacción se comparte entre pestañas por localStorage. El backend es quien
 * hace cumplir la regla (rechaza tokens de sesiones inactivas); este servicio avisa y cierra a tiempo.
 */
@Injectable({ providedIn: 'root' })
export class IdleService {
  private auth = inject(AuthService);
  private router = inject(Router);
  private http = inject(HttpClient);
  private dialog = inject(Dialog);
  private zone = inject(NgZone);

  readonly warning = signal(false);
  readonly secondsLeft = signal(environment.idleWarningSeconds);

  private running = false;
  private interval?: ReturnType<typeof setInterval>;
  private ultimaEscritura = 0;
  private ultimoAvisoBackend = 0;
  private dialogRef?: DialogRef<IdleWarningResult, IdleWarningDialog>;
  private readonly onActivity = () => this.actividad();
  private readonly onVisibility = () => { if (document.visibilityState === 'visible') this.zone.run(() => this.revisar()); };
  private readonly onStorage = (e: StorageEvent) => this.desdeOtraPestana(e);

  /** El mismo tiempo que aplica el backend, para que el aviso siempre salga antes de que este cierre la sesión. */
  get limiteMs() { return limiteInactividadMs(environment.idleMinutes); }
  /** El aviso dura 60 s, o la mitad del límite si este es muy corto. */
  get avisoMs() { return this.limiteMs - Math.min(environment.idleWarningSeconds * 1_000, this.limiteMs / 2); }

  start() {
    if (this.running) return;
    this.running = true;
    this.ultimoAvisoBackend = Date.now();                 // el login o la carga de la página ya fueron actividad
    if (!localStorage.getItem(ULTIMA_ACTIVIDAD_KEY)) this.guardar(Date.now());
    this.zone.runOutsideAngular(() => {
      EVENTOS.forEach((e) => window.addEventListener(e, this.onActivity, { passive: true, capture: true }));
      document.addEventListener('visibilitychange', this.onVisibility);
      window.addEventListener('storage', this.onStorage);
      this.interval = setInterval(() => this.zone.run(() => this.revisar()), REVISION_MS);
    });
    this.revisar();
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    EVENTOS.forEach((e) => window.removeEventListener(e, this.onActivity, { capture: true }));
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('storage', this.onStorage);
    clearInterval(this.interval);
    this.ocultarAviso();
  }

  revisar() {
    if (!this.running) return;
    const inactivo = Date.now() - this.ultimaActividad();
    if (inactivo >= this.limiteMs) { this.expirar(); return; }
    if (inactivo >= this.avisoMs) {
      this.secondsLeft.set(Math.max(1, Math.ceil((this.limiteMs - inactivo) / 1_000)));
      this.mostrarAviso();
    } else if (this.warning()) {
      this.ocultarAviso();                                // otra pestaña registró actividad
    }
  }

  private actividad() {
    if (this.warning() || !this.running) return;          // RN-8: con el aviso abierto solo cuentan sus botones
    this.registrar(false);
  }

  /** Guarda la actividad (como mucho cada 5 s) y avisa al backend (como mucho cada minuto). */
  private registrar(forzar: boolean) {
    const ahora = Date.now();
    if (forzar || ahora - this.ultimaEscritura >= ESCRITURA_MS) this.guardar(ahora);
    if (forzar || ahora - this.ultimoAvisoBackend >= AVISO_BACKEND_MS) {
      this.ultimoAvisoBackend = ahora;
      this.http.post(`${environment.apiUrl}/auth/actividad`, null).subscribe({ error: () => undefined });
    }
  }

  private guardar(ahora: number) {
    localStorage.setItem(ULTIMA_ACTIVIDAD_KEY, String(ahora));
    this.ultimaEscritura = ahora;
  }

  private ultimaActividad(): number {
    const valor = Number(localStorage.getItem(ULTIMA_ACTIVIDAD_KEY));
    return Number.isFinite(valor) && valor > 0 ? valor : Date.now();
  }

  private expirar() {
    this.stop();
    this.auth.logout('inactividad').subscribe(() => this.irAlLogin('inactividad'));
  }

  /** RN-9 · Otra pestaña registró actividad o cerró la sesión. */
  private desdeOtraPestana(e: StorageEvent) {
    if (e.key === ULTIMA_ACTIVIDAD_KEY) { this.zone.run(() => this.revisar()); return; }
    if (e.key === CIERRE_SESION_KEY && e.newValue) {
      const motivo = (e.newValue.split('|')[1] ?? '') as MotivoCierre;
      this.zone.run(() => {
        this.stop();
        this.auth.endSession(motivo, false);
        this.irAlLogin(motivo);
      });
    }
  }

  private irAlLogin(motivo: MotivoCierre) {
    void this.router.navigate(['/auth/login'], motivo ? { queryParams: { motivo } } : {});
  }

  private mostrarAviso() {
    if (this.warning()) return;
    this.warning.set(true);
    this.dialogRef = this.dialog.open<IdleWarningResult, IdleWarningData, IdleWarningDialog>(IdleWarningDialog, {
      data: { secondsLeft: this.secondsLeft.asReadonly() },
      role: 'alertdialog', ariaModal: true, disableClose: true,
      ariaLabelledBy: 'idle-dialog-title', ariaDescribedBy: 'idle-dialog-description',
      panelClass: 'logout-dialog-panel', backdropClass: 'logout-dialog-backdrop',
      width: 'min(28rem, calc(100vw - 2rem))', maxWidth: 'calc(100vw - 2rem)',
      autoFocus: 'first-tabbable', restoreFocus: true,
    });
    this.dialogRef.closed.subscribe((resultado) => {
      this.dialogRef = undefined;
      this.warning.set(false);
      if (resultado === 'seguir') this.registrar(true);
      else if (resultado === 'cerrar') {
        this.stop();
        this.auth.logout().subscribe(() => void this.router.navigateByUrl('/auth/login'));
      }
    });
  }

  private ocultarAviso() {
    this.warning.set(false);
    const ref = this.dialogRef;
    this.dialogRef = undefined;
    ref?.close();
  }
}
