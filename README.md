# Tipografía Típica de Santander · Frontend

Aplicación web de Tipografía Típica de Santander: catálogo de fuentes para clientes y panel de administración. Hecha con **Angular 22** (componentes standalone y signals), **Tailwind CSS 4** y pruebas con **Vitest**.

## Puesta en marcha

Requisitos: Node.js compatible con Angular 22 y el backend corriendo en `http://localhost:8080` (ver su README).

```powershell
npm install
npm start
```

Abre `http://localhost:4200/`. La aplicación se recarga sola al guardar cambios.

| Archivo | Qué configura |
|---|---|
| `src/environments/environment.development.ts` | `apiUrl` del backend local y origen de las vistas previas de Supabase |
| `src/environments/environment.ts` | Lo mismo para producción (`apiUrl` aún debe cambiarse por la URL real) |

El frontend no guarda claves: todas viven en el backend.

## Comandos

| Comando | Para qué |
|---|---|
| `npm start` | Servidor de desarrollo en `http://localhost:4200` |
| `npx ng test --watch=false` | Ejecuta las pruebas una vez (Vitest) |
| `npx ng build` | Compila para producción en `dist/` |
| `npx ng build --configuration development` | Compilación rápida de desarrollo |

## Requisitos implementados

Cada requisito tiene su spec en `docs/specs/` (spec → pruebas → código).

| Requisito | Estado | Spec |
|---|---|---|
| RF-02 · Autenticación y bloqueo | En `develop` | [RF-02](docs/specs/RF-02-autenticacion-bloqueo.md) |
| RF-03 · Recuperación de contraseña | En `develop` | [RF-03](docs/specs/RF-03-recuperacion-password.md) |
| RF-04 · Edición de perfil y ubicación | En `develop` | [RF-04](docs/specs/RF-04-edicion-perfil-cliente.md) |
| RF-05 · Foto de perfil | En `develop` | [RF-05](docs/specs/RF-05-foto-perfil.md) |
| RF-06 · Cierre de sesión por inactividad | En `develop` | [RF-06](docs/specs/RF-06-cierre-inactividad.md) |
| RF-07 · Listado, búsqueda y filtrado de fuentes | En `develop` | [RF-07](docs/specs/RF-07-catalogo-fuentes.md) |
| RF-09 · Detalle de fuente y opciones comerciales | En `develop` | [RF-09](docs/specs/RF-09-detalle-fuente.md) |
| RF-10 · Perfil público del artista | En `develop` | [RF-10](docs/specs/RF-10-perfil-artista.md) |
| RF-12 a RF-15 · Carrito de compras | En `develop` | [RF-12-15](docs/specs/RF-12-15-carrito.md) |
| Fuentes gratuitas | En `develop` | [Fuentes gratuitas](docs/specs/fuentes-gratuitas.md) |
| Cambio de precios de una fuente | En `develop` | [Precios](docs/specs/precios-fuentes.md) |
| RF-16 · Pagos externos seguros | En `develop` | [RF-16](docs/specs/RF-16-pagos.md) |
| RF-17 · Registro y estado de la compra | Backend, sin pantallas nuevas | [RF-17](docs/specs/RF-17-estado-compra.md) |
| RF-19 · Cupones y promociones | En `develop` | [RF-19](docs/specs/RF-19-cupones.md) |
| RF-23 a RF-25 · Mis fuentes, descargas y auditoría | En `feature/frontMisFuentesRF23` | [RF-23-25](docs/specs/RF-23-25-mis-fuentes.md) |
| RNF-01 · Tratamiento de datos personales | En `develop` | [RNF-01](docs/specs/RNF-01-tratamiento-datos.md) |
| Registro y administración de fuentes | En `develop` (anteriores a las specs) | — |

### RF-02 · Autenticación y bloqueo

- **Pantalla:** `/auth/login`. El administrador entra a `/admin/dashboard` y el cliente a `/fuentes`. La sesión se comparte entre pestañas (`localStorage`); "Recordar mi usuario" solo rellena el username la próxima vez (RF-06).
- Muestra el mensaje del backend tal cual: credenciales inválidas (siempre genérico), cuenta bloqueada con los minutos restantes o demasiados intentos (429).
- **Renovación automática** (`core/interceptors/auth.interceptor.ts`): ante un 401 pide tokens nuevos una sola vez, aunque varias peticiones fallen a la vez, y repite la petición. Si no se puede renovar, cierra la sesión local y lleva al login. La renovación se coordina entre pestañas para no reutilizar un token ya rotado.
- Cerrar sesión pide confirmación y revoca la sesión en el backend.

### RF-03 · Recuperación de contraseña

- **Pantallas:** `/auth/olvide-password` (pide el correo) y `/auth/restablecer-password?token=…` (nueva contraseña), enlazadas desde el login.
- El mensaje de envío es el mismo exista o no el correo. El enlace vence a los 10 minutos.

### RF-04 · Edición de perfil y ubicación

- **Pantalla:** `/settings`, botón **Configuración** al pie de la barra lateral (solo clientes).
- Vista de perfil y modo edición. Se envía solo lo que cambia (PATCH); para cambiar el correo se pide la contraseña actual.
- País → departamento → ciudad en cascada desde `/api/ubicaciones` (`features/settings/ubicacion-cascade.ts`, compartido con el registro).
- **Registro** (`/auth/register`): exige la ubicación (Colombia preseleccionada) y el tipo de cliente; los apellidos solo son obligatorios para Persona.
- Aviso de éxito en amarillo de la marca, que desaparece solo a los ~3 segundos.

### RF-05 · Foto de perfil

- En Configuración: subir, cambiar o quitar la foto; se guarda al instante.
- Editor **"Ajusta tu foto"**: arrastrar para mover y deslizador, rueda o teclas +/− para acercar. La vista previa usa el mismo recorte que se sube.
- La foto se reduce en el navegador antes de enviarla, así sirve cualquier imagen que el navegador abra (JPG, PNG, WebP) de hasta 15 MB.
- **Encabezado:** avatar circular (foto o iniciales) en lugar del buscador; enlaza a Configuración y se actualiza al instante.

### RF-06 · Cierre de sesión por inactividad

- `core/services/idle.service.ts`: mouse, teclado, toques, rueda y scroll cuentan como actividad; la hora se comparte entre pestañas.
- **A los 14 minutos** sin actividad aparece **"¿Sigues ahí?"** con cuenta regresiva de 60 s y los botones "Seguir conectado" y "Cerrar sesión".
- **A los 15 minutos** cierra la sesión (también en el backend) y lleva al login con el aviso amarillo "Tu sesión se cerró por inactividad". Todas las pestañas se cierran a la vez.
- Al volver a una pestaña dormida, o al abrir la app con una sesión guardada, si ya pasó el límite cierra la sesión enseguida. Si una acción protegida recibe 401 y no se puede renovar, lleva al login con el motivo.
- El tiempo de inactividad lo envía el backend en el login y en cada renovación (`inactividadMinutos`), así el aviso siempre sale antes del cierre. `idleMinutes` en `environment*.ts` es solo un respaldo. Para probar, basta con bajar `AUTH_IDLE_MINUTES` en el backend.

### RNF-01 · Tratamiento de datos personales

- **Pantalla pública** `/legal/tratamiento-datos`: la Política de tratamiento de datos personales. Es una **plantilla**: los datos marcados `[PENDIENTE]` (responsable, NIT, contacto, proveedores) los completa el responsable y la revisa un abogado.
- **Registro:** casilla obligatoria y sin marcar "Autorizo el tratamiento de mis datos personales…" con enlace a la política.
- **Aceptación de versiones nuevas:** si el usuario no aceptó la versión vigente, al entrar aparece una ventana que no se puede cerrar con "Aceptar y continuar" o "Cerrar sesión".
- **Configuración → Privacidad y datos:** versión y fecha aceptadas, promociones sí o no, "Descargar mis datos" (JSON) y "Eliminar mi cuenta" con la contraseña. Al eliminarla, se cierra la sesión en todas las pestañas y el login muestra "Tu cuenta fue eliminada."
- La versión que muestra la página está en `src/app/features/legal/politica.ts`; debe coincidir con `POLITICA_VERSION` del backend.

### Registro

- **Pantalla:** `/auth/register`, enlazada desde el login: nombres, apellidos, correo, username, ubicación, teléfono con indicativo, tipo de cliente, contraseña, confirmación y la autorización del tratamiento de datos (RNF-01).
- Valida en el formulario (correo, contraseña de mínimo 8 caracteres con letra y número, coincidencia de contraseñas, ubicación completa) y muestra los mensajes del backend, por ejemplo correo o username ya registrados.

### RF-07 · Listado, búsqueda y filtrado de fuentes

- **Pantalla:** `/fuentes`. 12 tarjetas por página, las recién agregadas primero, con navegación Anterior/Siguiente. Cada tarjeta muestra el nombre de su fuente hasta que se escribe un texto de prueba.
- **Búsqueda** por nombre y **filtros** de categoría, artista y precio (desde / hasta), combinables. Se aplican 300 ms después del último cambio y vuelven a la página 1; muestra cuántas fuentes coinciden.
- Un rango de precio inválido (desde mayor que hasta) se avisa sin consultar al servidor.
- Sin coincidencias: "No encontramos fuentes con esos criterios" con el botón **Limpiar filtros**; sin fuentes publicadas: "Aún no hay fuentes publicadas".
- Cada tarjeta carga la vista previa `woff2` desde Supabase y muestra el texto con esa fuente.

### RF-09 · Detalle de fuente y opciones comerciales

- **Pantalla:** `/fuentes/{slug}`, al pulsar una tarjeta del catálogo. Texto de prueba aplicado a todos los pesos, descripción, categoría, formatos y artista.
- **Un solo peso:** una muestra y su precio. **Varios pesos:** oferta de familia completa con su ahorro y casillas para elegir pesos sueltos con el total.
- **Licencias:** al elegir una, su precio extra se suma por cada peso o una vez por la familia.
- **"Añadir al carrito"** agrega los pesos elegidos o la familia con la licencia seleccionada; **"Comprar ahora"** además abre el carrito (RF-12).

### RF-10 · Perfil público del artista

- **Pantalla:** `/artistas/{id}`, al pulsar el nombre del artista en una tarjeta del catálogo o en el detalle de una fuente. Muestra foto (o iniciales), país, biografía y sus fuentes publicadas, con texto de prueba, búsqueda por nombre y paginación.
- **Administración:** `/admin/artistas`. Tabla de 10 artistas por página, los recién agregados primero, con búsqueda, cantidad de fuentes, estado y botones Editar y Activar/Desactivar.
- Ventana **"Agregar artista"** o de edición: nombre, país (con sugerencias), biografía y foto, que se recorta con el mismo editor de la foto de perfil.

### RF-12 a RF-15 · Carrito de compras

- **Pantalla:** `/carrito`, desde el botón del encabezado, que muestra cuántas fuentes lleva el cliente.
- Cada producto muestra la fuente, su precio, sus formatos y su **licencia**, que se cambia ahí mismo. En las familias se pueden ver u ocultar los pesos.
- **"Ya está en tu carrito":** al añadir algo que ya está, una ventana lo avisa en vez de repetirlo. La licencia se cambia en el carrito.
- **Deshacer:** al quitar un producto, un aviso fijo permite recuperarlo durante 8 segundos con los mismos pesos y licencia.
- **Sugerencia en el detalle:** al elegir pesos en `/fuentes/{slug}`, el aviso aparece justo debajo de ellos, con el botón "Llevar la familia".
- **Sugerencia de familia:** si los pesos sueltos cuestan igual o más que la familia, aparece un aviso con el ahorro y el botón "Cambiar a familia".
- **Todos los pesos = familia:** elegir todos los pesos, juntos o uno por uno, se cobra como familia completa; el detalle de la fuente ya muestra ese total.
- **Resumen:** fuentes, licencias, ahorro y total, siempre calculados por el backend; el frontend no suma ni envía precios.
- Un producto que ya no se vende muestra un aviso, no suma e impide pagar.

### RF-16 · Pagos externos seguros

- **"Ir a pagar"** crea la compra en el servidor y lleva a la página de Wompi, donde el cliente paga con tarjeta, PSE o Nequi. La aplicación no tiene ningún campo para datos de tarjeta.
- Si el total cambió desde que se mostró, lo avisa y actualiza el carrito. Con total $0, el botón dice **"Obtener gratis"** y no pasa por la pasarela.
- **Resultado:** `/carrito/resultado` muestra si la compra se confirmó, sigue en proceso o se rechazó, siempre según el servidor. Los pagos en proceso se consultan solos durante un minuto.

### RF-19 · Cupones y promociones

- **Cliente:** en el resumen de `/carrito`, el campo "¿Tienes un cupón?" aplica un código; el servidor calcula el descuento. Si el cupón deja de servir, se avisa ahí mismo y no descuenta.
- **Administración:** `/admin/cupones`. Tabla con descuento, vigencia, usos y estado, y botones Crear, Editar y Activar/Desactivar. Un cupón aplica a todo el carrito o a fuentes elegidas.

### RF-23 a RF-25 · Mis fuentes, descargas y auditoría

- **Pantalla:** `/mis-fuentes`, en el menú del cliente. Muestra solo compras pagadas: fuente, pesos, licencia y fecha, y debajo el historial con referencia, medio de pago, cupón y total.
- **Descargas:** cada archivo por separado o todo en ZIP. Una familia trae los pesos que tenía al comprarla; si después se agregaron otros, se avisa con un enlace a la fuente.
- El resultado de un pago aprobado enlaza a esta pantalla.

### Administración de fuentes (administrador)

- **Pantalla:** `/admin/fuentes`. Tabla de 10 fuentes por página, las recién agregadas primero, con búsqueda, con el mismo diseño que la de artistas, estado (Publicada u Oculta) y botones Editar y Publicar/Ocultar.
- Ventana **"Agregar nueva fuente"** o **"Gestionar fuente"**: datos de la tipografía (nombre, artista, categoría, precio por peso, precio de la familia opcional y descripción) y subida de variantes (TTF, OTF, WOFF o WOFF2) con el resultado por archivo y la opción "Publicar ahora".
- **Precios:** en "Gestionar fuente" se cambia el precio de cada peso, o el mismo para todos, y el de la familia. No hace falta subir archivos. Spec: [precios](docs/specs/precios-fuentes.md).
- **Fuente gratuita:** una casilla que oculta los precios; el cliente ve "Gratis" y solo paga la licencia si no elige la personal. Se puede cambiar después en "Gestionar fuente"; al quitarla se pide un precio para los pesos que no tengan.

### Navegación y permisos

- Sin sesión, cualquier ruta lleva a `/auth/login` y vuelve a la página pedida tras entrar.
- Las rutas de cliente (`/fuentes`, `/artistas`, `/carrito`, `/mis-fuentes`, `/settings`) y de administrador (`/admin/...`) están protegidas por rol; un rol no puede abrir las páginas del otro.
- La barra lateral muestra las opciones según el rol.

### Pendientes

Estas pantallas existen pero aún muestran "Próximamente": `/admin/dashboard`; `/artistas` (listado para clientes) aún no tiene página, por eso no aparece en el menú.

### Pruebas conocidas

`font-card.spec.ts` ("aplica la familia cuando la vista previa termina de cargar") falla desde antes de RF-03 y no está relacionada con estos requisitos.

## Estructura del proyecto

```text
src/app/
|-- core/
|   |-- guards/
|   |-- interceptors/
|   |-- pages/
|   `-- services/
|-- features/
|   |-- admin/
|   |   |-- components/
|   |   `-- pages/
|   |-- artists/
|   |   |-- components/
|   |   |-- models/
|   |   |-- pages/
|   |   `-- services/
|   |-- auth/
|   |   |-- components/
|   |   |-- models/
|   |   |-- pages/
|   |   `-- services/
|   |-- cart/
|   |   |-- components/
|   |   |-- models/
|   |   |-- pages/
|   |   `-- services/
|   |-- fonts/
|   |   |-- components/
|   |   |-- models/
|   |   |-- pages/
|   |   `-- services/
|   `-- settings/
|       |-- components/
|       |-- pages/
|       `-- services/
|-- layouts/
|   |-- auth-layout/
|   |   `-- auth-navbar/
|   `-- main-layouts/
|       |-- main-header/
|       `-- main-sidebar/
`-- shared/
    |-- components/
    |   |-- app-button/
    |   |-- form-field/
    |   |-- select-field/
    |   `-- user-avatar/
    |-- directives/
    |-- pipes/
    `-- utils/
```

- `core/`: guards de sesión y rol, interceptor de autenticación y redirección según el rol.
- `features/`: una carpeta por funcionalidad (auth, fonts, admin, settings…), con sus páginas, componentes y servicios.
- `layouts/`: diseño de las pantallas de acceso y del panel principal (barra lateral y encabezado).
- `shared/`: componentes reutilizables (`FormField`, `SelectField`, `AppButton`, `UserAvatar`) y utilidades.
- `docs/specs/`: specs de cada requisito.
