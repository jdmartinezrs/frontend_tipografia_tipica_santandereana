# RF-03 · Recuperación de contraseña (frontend)

| Campo | Valor |
|---|---|
| Identificador | RF-03 |
| Rama | `feature/frontRecuperacionPassword` |
| Contraparte backend | `feature/backRecuperacionPassword`: `docs/specs/RF-03-recuperacion-password.md` (contrato de la API) |

## 1. Objetivo

Dar al usuario las pantallas para pedir el enlace de recuperación y para establecer una contraseña nueva con ese enlace, usando los endpoints del backend.

## 2. Pantallas y rutas

Ambas van dentro de `/auth`, usan `AuthLayout` y `AuthCard` (las mismas que login y registro) y son públicas.

| Ruta | Pantalla | Título de la pestaña |
|---|---|---|
| `/auth/olvide-password` | Pedir enlace | Recuperar contraseña \| Tipografía Típica |
| `/auth/restablecer-password?token=…` | Nueva contraseña | Nueva contraseña \| Tipografía Típica |

La segunda ruta es la que arma el backend en el correo (`{FRONTEND_URL}/auth/restablecer-password?token=…`).

### 2.1 Login

El texto «¿Olvidaste tu contraseña?» del formulario de login pasa a ser un enlace a `/auth/olvide-password`.

### 2.2 Pedir enlace (`/auth/olvide-password`)

- Campo: correo, obligatorio y con formato de correo.
- Al enviar: `POST /api/auth/password/olvido`.
- Respuesta 202: se reemplaza el formulario por el mensaje genérico del backend (*«Si el correo está registrado…»*), con un enlace «Volver a iniciar sesión». **Nunca** se indica si el correo existe.
- Error de conexión (status 0) u otro error: mensaje de error y el formulario sigue disponible.
- El botón se desactiva mientras se envía (evita solicitudes dobles, que cuentan para el límite de 3).

### 2.3 Nueva contraseña (`/auth/restablecer-password`)

Estados de la pantalla:

| Estado | Cuándo | Qué se ve |
|---|---|---|
| `validando` | Al entrar, mientras responde `POST /api/auth/password/validar` | «Verificando el enlace…» |
| `invalido` | No hay `token` en la URL, o `validar` responde 400 | Mensaje del backend + enlace «Solicitar un enlace nuevo» → `/auth/olvide-password` |
| `formulario` | `validar` responde 204 | Campos «Nueva contraseña» y «Confirmar contraseña» |
| `listo` | `restablecer` responde 204 | «Tu contraseña se cambió…» + enlace «Iniciar sesión» |

Validaciones del formulario (iguales al backend, RN-7): de 8 a 72 caracteres, al menos una letra y un número, y la confirmación debe coincidir.

Si `POST /api/auth/password/restablecer` responde 400 porque el enlace venció mientras el usuario escribía, la pantalla pasa a `invalido`. Si es un error de validación, se muestra el mensaje y se mantiene el formulario.

## 3. Detalles técnicos

- `PasswordRecoveryService` en `features/auth/services/` con `solicitar`, `validar` y `restablecer`.
- `authInterceptor`: los tres endpoints `/auth/password/*` se tratan como públicos (no se envía `Authorization`).
- Mensajes de error: se lee `mensaje` (formato del backend) y, si no hay, `message`.
- El token no se guarda en `localStorage` ni se registra en consola. La política de referrer por defecto del navegador (`strict-origin-when-cross-origin`) ya evita que la URL con el token se envíe a otros sitios.

## 4. Criterios de aceptación (→ pruebas)

| CA | Criterio | Prueba |
|---|---|---|
| F-1 | El servicio llama a los tres endpoints con el cuerpo correcto. | `password-recovery.service.spec.ts` |
| F-2 | La validación de contraseñas exige coincidencia, longitud y letra + número. | `reset-password-page.spec.ts` |
| F-3 | Sin token en la URL la pantalla queda en `invalido` sin llamar al backend. | `reset-password-page.spec.ts` |
| F-4 | Un token rechazado por el backend muestra `invalido`; uno aceptado muestra el formulario. | `reset-password-page.spec.ts` |
| F-5 | Tras restablecer correctamente se muestra `listo`. | `reset-password-page.spec.ts` |
| F-6 | La pantalla de olvido muestra el mensaje genérico tras un 202. | `forgot-password-page.spec.ts` |

## 5. Fuera de alcance

- La plantilla del correo: se genera en el backend (`SmtpEmailService`).
