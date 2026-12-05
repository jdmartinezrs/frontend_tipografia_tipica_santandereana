# FrontendTipografia

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.2.7.

## Estructura del proyecto

```
.
├── .editorconfig
├── .gitignore
├── .postcssrc.json
├── .prettierrc
├── .vscode/
│   ├── extensions.json
│   ├── launch.json
│   └── tasks.json
├── angular.json
├── package.json
├── package-lock.json
├── public/
│   ├── favicon.ico
│   └── images/
│       ├── backgrounds/
│       │   ├── asidebackground.png
│       │   ├── auth-bg.png
│       │   └── sidebarbackground.png
│       ├── brand/
│       │   ├── asideLogo.png
│       │   └── logo-auth.png
│       └── icons/
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── guards/
│   │   │   ├── interceptors/
│   │   │   │   └── auth.interceptor.ts
│   │   │   └── services/
│   │   ├── features/
│   │   │   ├── artists/
│   │   │   │   ├── artists.routes.ts
│   │   │   │   ├── components/
│   │   │   │   ├── models/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   ├── auth/
│   │   │   │   ├── auth.routes.ts
│   │   │   │   ├── components/
│   │   │   │   │   ├── auth-card/
│   │   │   │   │   │   └── auth-card.ts
│   │   │   │   │   ├── login-form/
│   │   │   │   │   │   ├── login-form.html
│   │   │   │   │   │   └── login-form.ts
│   │   │   │   │   ├── logout-confirm-dialog/
│   │   │   │   │   │   └── logout-confirm-dialog.ts
│   │   │   │   │   └── register-form/
│   │   │   │   │       ├── register-form.html
│   │   │   │   │       └── register-form.ts
│   │   │   │   ├── models/
│   │   │   │   ├── pages/
│   │   │   │   │   ├── login-page/
│   │   │   │   │   │   └── login-page.ts
│   │   │   │   │   └── register-page/
│   │   │   │   │       └── register-page.ts
│   │   │   │   └── services/
│   │   │   │       ├── auth.service.ts
│   │   │   │       ├── locations.service.ts
│   │   │   │       └── registration.service.ts
│   │   │   ├── cart/
│   │   │   │   ├── cart.routes.ts
│   │   │   │   ├── components/
│   │   │   │   ├── models/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   └── fonts/
│   │   │       ├── fonts.routes.ts
│   │   │       ├── components/
│   │   │       ├── models/
│   │   │       ├── pages/
│   │   │       │   └── fonts-page/
│   │   │       │       └── fonts-page.ts
│   │   │       └── services/
│   │   ├── layouts/
│   │   │   ├── auth-layout/
│   │   │   │   ├── auth-layout.html
│   │   │   │   ├── auth-layout.ts
│   │   │   │   └── auth-navbar/
│   │   │   │       ├── auth-navbar.html
│   │   │   │       └── auth-navbar.ts
│   │   │   └── main-layouts/
│   │   │       ├── main-header/
│   │   │       │   ├── main-header.html
│   │   │       │   └── main-header.ts
│   │   │       ├── main-layout.html
│   │   │       ├── main-layout.ts
│   │   │       └── main-sidebar/
│   │   │           ├── main-sidebar.html
│   │   │           └── main-sidebar.ts
│   │   ├── shared/
│   │   │   ├── components/
│   │   │   │   ├── app-button/
│   │   │   │   │   └── app-button.ts
│   │   │   │   ├── form-field/
│   │   │   │   │   ├── form-field.html
│   │   │   │   │   └── form-field.ts
│   │   │   │   └── select-field/
│   │   │   │       ├── select-field.html
│   │   │   │       └── select-field.ts
│   │   │   ├── directives/
│   │   │   ├── pipes/
│   │   │   ├── utils/
│   │   │   │   └── form-errors.ts
│   │   │   ├── app.config.ts
│   │   │   ├── app.css
│   │   │   ├── app.html
│   │   │   ├── app.routes.ts
│   │   │   ├── app.spec.ts
│   │   │   └── app.ts
│   │   ├── environments/
│   │   │   ├── environment.development.ts
│   │   │   └── environment.ts
│   │   ├── index.html
│   │   ├── main.ts
│   │   └── styles.css
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.spec.json
└── README.md
```
## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

