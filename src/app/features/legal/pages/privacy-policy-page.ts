import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { POLITICA_VERSION, POLITICA_VIGENTE_DESDE } from '../politica';

/**
 * RNF-01 RN-11 · Política de tratamiento de datos personales (pública).
 * PLANTILLA: los datos marcados [PENDIENTE] los completa el responsable y la revisa un abogado antes de producción.
 */
@Component({
  selector: 'app-privacy-policy-page',
  imports: [RouterLink],
  styles: [`
    .contenido h2 { font-size: 1rem; font-weight: 700; margin-bottom: 0.25rem; }
    .contenido ul { list-style: disc; padding-left: 1.25rem; }
    .contenido p + p { margin-top: 0.5rem; }
  `],
  template: `
    <article class="w-full max-w-3xl rounded-[36px] bg-gradient-to-b from-[#FFD556] via-[#E9BC45] to-[#D4A53A] px-7 py-8 text-[#2a1a05] shadow-2xl sm:px-10">
      <h1 class="text-2xl font-bold sm:text-3xl">Política de tratamiento de datos personales</h1>
      <p class="mt-1 text-sm">Versión {{ version }} · vigente desde el {{ vigenteDesde }}</p>

      <div class="contenido mt-6 space-y-5 text-sm leading-6">
        <section>
          <h2>1. Responsable del tratamiento</h2>
          <p>[PENDIENTE: nombre o razón social], identificado con NIT [PENDIENTE], con domicilio en [PENDIENTE: dirección, ciudad],
            correo <strong>[PENDIENTE: correo de contacto]</strong> y teléfono [PENDIENTE], en adelante "Tipografía Típica de Santander".</p>
        </section>
        <section>
          <h2>2. Marco legal</h2>
          <p>Esta política se adopta conforme a la Ley 1581 de 2012, el Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015) y demás normas que los modifiquen o complementen.</p>
        </section>
        <section>
          <h2>3. Datos que recogemos</h2>
          <ul>
            <li>Identificación y contacto: nombres, apellidos, nombre de usuario, correo electrónico y teléfono.</li>
            <li>Ubicación: país, departamento y ciudad.</li>
            <li>Foto de perfil, si decides subirla.</li>
            <li>Datos de uso y seguridad: fecha de registro, inicios de sesión, dirección IP y navegador.</li>
            <li>[PENDIENTE: datos de compras y facturación cuando se habiliten los pagos.]</li>
          </ul>
          <p>No recogemos datos sensibles ni datos de menores de edad. [PENDIENTE: confirmar.]</p>
        </section>
        <section>
          <h2>4. Finalidades</h2>
          <ul>
            <li>Crear y administrar tu cuenta, y permitirte iniciar sesión de forma segura.</li>
            <li>Mostrarte el catálogo y gestionar compras, licencias y descargas de tipografías.</li>
            <li>Enviarte correos necesarios sobre tu cuenta (recuperación de contraseña, avisos de seguridad).</li>
            <li>Atender tus consultas, peticiones y reclamos.</li>
            <li>Cumplir obligaciones legales, contables y tributarias.</li>
            <li>Solo si lo autorizas aparte: enviarte novedades y promociones. Puedes retirar esta autorización cuando quieras desde Configuración.</li>
            <li>[PENDIENTE: otras finalidades reales.]</li>
          </ul>
        </section>
        <section>
          <h2>5. Tus derechos</h2>
          <p>Como titular puedes: conocer, actualizar y rectificar tus datos; pedir prueba de la autorización; ser informado del uso que se les da;
            presentar quejas ante la Superintendencia de Industria y Comercio; revocar la autorización o pedir que se supriman tus datos, salvo que
            exista un deber legal o contractual de conservarlos; y acceder a ellos gratuitamente.</p>
          <p>Desde <strong>Configuración → Privacidad y datos</strong> puedes descargar tus datos, ver tus autorizaciones, gestionar las comunicaciones y eliminar tu cuenta.</p>
        </section>
        <section>
          <h2>6. Consultas y reclamos</h2>
          <p>Escríbenos a [PENDIENTE: correo de contacto]. Las consultas se responden en máximo diez (10) días hábiles y los reclamos en máximo quince (15) días hábiles,
            prorrogables en los términos de la Ley 1581 de 2012.</p>
        </section>
        <section>
          <h2>7. Conservación y seguridad</h2>
          <p>Conservamos tus datos mientras tengas una cuenta y, después, solo el tiempo que exijan las obligaciones legales (por ejemplo, las facturas de compras).
            Las contraseñas se guardan cifradas, las sesiones se cierran tras 15 minutos de inactividad y el acceso está restringido por roles.</p>
        </section>
        <section>
          <h2>8. Encargados y transferencias</h2>
          <p>Usamos proveedores que tratan datos por cuenta nuestra: almacenamiento de archivos (Supabase), envío de correos ([PENDIENTE: proveedor]) y [PENDIENTE: alojamiento].
            [PENDIENTE: indicar si algún proveedor está fuera de Colombia.]</p>
        </section>
        <section>
          <h2>9. Cambios en esta política</h2>
          <p>Si la cambiamos, publicaremos la nueva versión aquí y te pediremos aceptarla la próxima vez que inicies sesión.</p>
        </section>
      </div>

      <p class="mt-8 text-sm"><a routerLink="/auth/login" class="font-semibold text-[#2b1b3d] hover:underline">← Volver</a></p>
    </article>
  `,
})
export class PrivacyPolicyPage {
  readonly version = POLITICA_VERSION;
  readonly vigenteDesde = POLITICA_VIGENTE_DESDE;
}
