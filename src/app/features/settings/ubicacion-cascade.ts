import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { SelectOption } from '../../shared/components/select-field/select-field';
import { apiErrorMessage } from '../auth/services/password-recovery.service';
import { Pais, UbicacionesService } from './services/ubicaciones.service';

export interface UbicacionControls {
  pais: FormControl<string>;
  departamento: FormControl<string>;
  ciudad: FormControl<string>;
}

export interface UbicacionInicial {
  pais: string;
  departamento: string;
  ciudad: string;
}

/**
 * Desplegables en cascada país → departamento → ciudad (RF-04), compartidos por Settings y Registro.
 * Al cambiar un nivel se vacían y recargan los dependientes; los dependientes quedan deshabilitados
 * hasta elegir su nivel superior.
 */
export class UbicacionCascade {
  readonly paises = signal<SelectOption[]>([]);
  readonly paisesRaw = signal<Pais[]>([]);
  readonly departamentos = signal<SelectOption[]>([]);
  readonly ciudades = signal<SelectOption[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(private service: UbicacionesService, private c: UbicacionControls, destroyRef: DestroyRef) {
    c.departamento.disable({ emitEvent: false });
    c.ciudad.disable({ emitEvent: false });
    c.pais.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((pais) => {
      c.departamento.reset(''); c.ciudad.reset('');
      this.departamentos.set([]); this.ciudades.set([]);
      c.ciudad.disable({ emitEvent: false });
      if (pais) this.loadDepartamentos(pais); else c.departamento.disable({ emitEvent: false });
    });
    c.departamento.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((dep) => {
      c.ciudad.reset(''); this.ciudades.set([]);
      if (dep && c.pais.value) this.loadCiudades(c.pais.value, dep); else c.ciudad.disable({ emitEvent: false });
    });
  }

  /** Carga los países y, si se indica, precarga una ubicación sin disparar el reinicio en cascada. */
  load(inicial?: UbicacionInicial | null, onPaises?: (paises: Pais[]) => void) {
    this.error.set('');
    this.loading.set(true);
    this.service.paises().subscribe({
      next: (paises) => {
        this.paisesRaw.set(paises);
        this.paises.set(paises.map((p) => ({ value: p.iso2, label: p.nombre })));
        this.loading.set(false);
        onPaises?.(paises);
        if (!inicial) return;
        this.c.pais.setValue(inicial.pais, { emitEvent: false });
        this.loadDepartamentos(inicial.pais, inicial.departamento, () =>
          this.loadCiudades(inicial.pais, inicial.departamento, inicial.ciudad));
      },
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  private loadDepartamentos(pais: string, selected?: string, then?: () => void) {
    this.loading.set(true);
    this.service.departamentos(pais).subscribe({
      next: (deps) => {
        if (this.c.pais.value !== pais) return;                   // respuesta tardía de un país anterior
        this.departamentos.set(deps.map((d) => ({ value: d.iso, label: d.nombre })));
        this.c.departamento.enable({ emitEvent: false });
        if (selected) this.c.departamento.setValue(selected, { emitEvent: false });
        this.loading.set(false);
        then?.();
      },
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  private loadCiudades(pais: string, departamento: string, selected?: string) {
    this.loading.set(true);
    this.service.ciudades(pais, departamento).subscribe({
      next: (ciudades) => {
        if (this.c.departamento.value !== departamento) return;
        this.ciudades.set(ciudades.map((x) => ({ value: String(x.id), label: x.nombre })));
        this.c.ciudad.enable({ emitEvent: false });
        if (selected) this.c.ciudad.setValue(selected, { emitEvent: false });
        this.c.ciudad.parent?.updateValueAndValidity({ emitEvent: false });
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  private fail(e: HttpErrorResponse) {
    this.loading.set(false);
    this.error.set(apiErrorMessage(e, 'No se pudieron cargar las ubicaciones.'));
  }
}
