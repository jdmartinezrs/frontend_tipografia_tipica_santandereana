import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppButton } from '../../../../shared/components/app-button/app-button';
import { FormField } from '../../../../shared/components/form-field/form-field';
import { SelectField, SelectOption } from '../../../../shared/components/select-field/select-field';
import { LocationsService } from '../../services/locations.service';
import { UbicacionesService } from '../../../settings/services/ubicaciones.service';
import { POLITICA_RUTA } from '../../../legal/politica';
import { UbicacionCascade } from '../../../settings/ubicacion-cascade';
import { TIPOS_CLIENTE } from '../../../settings/pages/settings-page/settings-page';

export interface RegisterValue {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  dialCode: string;
  phone: string;
  tipoCliente: string;
  password: string;
  confirmPassword: string;
  pais: string;
  departamento: string;
  ciudad: string;
  aceptaTratamiento: boolean;
}

const matchesPassword: ValidatorFn = (control) =>
  control.parent && control.value !== control.parent.get('password')?.value
    ? { mismatch: true }
    : null;

@Component({
  selector: 'app-register-form',
  imports: [ReactiveFormsModule, RouterLink, FormField, SelectField, AppButton],
  templateUrl: './register-form.html',
})
export class RegisterForm {
  private fb = inject(NonNullableFormBuilder);
  private locations = inject(LocationsService);

  submitted = output<RegisterValue>();
  submitting = input(false);

  form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', Validators.maxLength(100)],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    username: ['', [Validators.required, Validators.maxLength(50)]],
    dialCode: ['+57'],
    phone: ['', [Validators.maxLength(20), Validators.pattern(/^\d{0,12}$/)]],
    tipoCliente: ['PERSONA', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
    confirmPassword: ['', [Validators.required, matchesPassword]],
    // RF-04: ubicación obligatoria en el registro (cascada país → departamento → ciudad).
    pais: ['', Validators.required],
    departamento: [{ value: '', disabled: true }, Validators.required],
    ciudad: [{ value: '', disabled: true }, Validators.required],
    // RNF-01 RN-1 · Autorización obligatoria, sin marcar por defecto.
    aceptaTratamiento: [false, Validators.requiredTrue],
  });
  readonly politicaRuta = POLITICA_RUTA;

  readonly cascade = new UbicacionCascade(inject(UbicacionesService), this.form.controls, inject(DestroyRef));

  dialOptions = signal<SelectOption[]>(this.locations.countries.map((country) => ({
    value: country.dialCode,
    label: `${country.code} ${country.dialCode}`,
  })));

  readonly tiposCliente = TIPOS_CLIENTE;

  constructor() {
    // Una persona necesita apellidos; empresas y agencias no (misma regla que el backend).
    const { tipoCliente, lastName } = this.form.controls;
    tipoCliente.valueChanges.pipe(takeUntilDestroyed()).subscribe((tipo) => {
      lastName.setValidators(tipo === 'PERSONA' ? [Validators.required, Validators.maxLength(100)] : [Validators.maxLength(100)]);
      lastName.updateValueAndValidity({ emitEvent: false });
    });
    lastName.addValidators(Validators.required);
    // Colombia por defecto; los indicativos salen de la misma lista de países de la API.
    this.cascade.load(null, (paises) => {
      const seen = new Set<string>();
      const options = paises
        .filter((p) => p.indicativo && !seen.has(p.indicativo) && seen.add(p.indicativo))
        .map((p) => ({ value: p.indicativo!, label: `${p.iso2} ${p.indicativo}` }));
      if (options.length) this.dialOptions.set(options);
      if (paises.some((p) => p.iso2 === 'CO') && !this.form.controls.pais.value) this.form.controls.pais.setValue('CO');
    });
    this.form.controls.pais.valueChanges.pipe(takeUntilDestroyed()).subscribe((iso2) => {
      const indicativo = this.cascade.paisesRaw().find((p) => p.iso2 === iso2)?.indicativo;
      if (indicativo && !this.form.controls.phone.value) this.form.controls.dialCode.setValue(indicativo);
    });
    const { password, confirmPassword } = this.form.controls;
    password.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => confirmPassword.updateValueAndValidity());
  }

  onSubmit() {
    // Los desplegables deshabilitados no cuentan en la validez del formulario: se exige la ciudad explícitamente.
    if (this.form.invalid || !this.form.controls.ciudad.value) {
      this.form.controls.departamento.markAsTouched();
      this.form.controls.ciudad.markAsTouched();
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(this.form.getRawValue());
  }
}
