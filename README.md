# FrontendTipografia

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.2.7.

## Estructura del proyecto

```
.
|-- .codex/
|-- .vscode/
|   |-- extensions.json
|   |-- launch.json
|   `-- tasks.json
|-- public/
|   |-- images/
|   |   |-- backgrounds/
|   |   |   |-- .gitkeep
|   |   |   |-- asidebackground.png
|   |   |   |-- auth-bg.png
|   |   |   `-- sidebarbackground.png
|   |   |-- brand/
|   |   |   |-- .gitkeep
|   |   |   |-- asideLogo.png
|   |   |   `-- logo-auth.png
|   |   `-- icons/
|   |       `-- .gitkeep
|   `-- favicon.ico
|-- src/
|   |-- app/
|   |   |-- core/
|   |   |   |-- guards/
|   |   |   |   |-- .gitkeep
|   |   |   |   |-- auth.guard.spec.ts
|   |   |   |   |-- auth.guard.ts
|   |   |   |   |-- default-route.guard.ts
|   |   |   |   |-- role.guard.spec.ts
|   |   |   |   |-- role.guard.ts
|   |   |   |   `-- role-routing.ts
|   |   |   |-- interceptors/
|   |   |   |   |-- .gitkeep
|   |   |   |   `-- auth.interceptor.ts
|   |   |   |-- pages/
|   |   |   |   `-- route-redirect-page.ts
|   |   |   `-- services/
|   |   |       `-- .gitkeep
|   |   |-- features/
|   |   |   |-- admin/
|   |   |   |   `-- pages/
|   |   |   |       |-- artists-page.ts
|   |   |   |       |-- dashboard-page.ts
|   |   |   |       |-- fonts-page.ts
|   |   |   |       `-- my-fonts-page.ts
|   |   |   |-- artists/
|   |   |   |   |-- components/
|   |   |   |   |   `-- .gitkeep
|   |   |   |   |-- models/
|   |   |   |   |   `-- .gitkeep
|   |   |   |   |-- pages/
|   |   |   |   |   `-- .gitkeep
|   |   |   |   |-- services/
|   |   |   |   |   `-- .gitkeep
|   |   |   |   `-- artists.routes.ts
|   |   |   |-- auth/
|   |   |   |   |-- components/
|   |   |   |   |   |-- auth-card/
|   |   |   |   |   |   `-- auth-card.ts
|   |   |   |   |   |-- login-form/
|   |   |   |   |   |   |-- login-form.html
|   |   |   |   |   |   `-- login-form.ts
|   |   |   |   |   |-- logout-confirm-dialog/
|   |   |   |   |   |   `-- logout-confirm-dialog.ts
|   |   |   |   |   |-- register-form/
|   |   |   |   |   |   |-- register-form.html
|   |   |   |   |   |   `-- register-form.ts
|   |   |   |   |   `-- .gitkeep
|   |   |   |   |-- models/
|   |   |   |   |   `-- .gitkeep
|   |   |   |   |-- pages/
|   |   |   |   |   |-- login-page/
|   |   |   |   |   |   |-- login-page.spec.ts
|   |   |   |   |   |   `-- login-page.ts
|   |   |   |   |   |-- register-page/
|   |   |   |   |   |   `-- register-page.ts
|   |   |   |   |   `-- .gitkeep
|   |   |   |   |-- services/
|   |   |   |   |   |-- .gitkeep
|   |   |   |   |   |-- auth.service.ts
|   |   |   |   |   |-- locations.service.ts
|   |   |   |   |   `-- registration.service.ts
|   |   |   |   `-- auth.routes.ts
|   |   |   |-- cart/
|   |   |   |   |-- components/
|   |   |   |   |   `-- .gitkeep
|   |   |   |   |-- models/
|   |   |   |   |   `-- .gitkeep
|   |   |   |   |-- pages/
|   |   |   |   |   `-- .gitkeep
|   |   |   |   |-- services/
|   |   |   |   |   `-- .gitkeep
|   |   |   |   `-- cart.routes.ts
|   |   |   `-- fonts/
|   |   |       |-- components/
|   |   |       |   |-- font-card/
|   |   |       |   |   |-- font-card.html
|   |   |       |   |   `-- font-card.ts
|   |   |       |   `-- .gitkeep
|   |   |       |-- models/
|   |   |       |   |-- .gitkeep
|   |   |       |   `-- font-item.ts
|   |   |       |-- pages/
|   |   |       |   |-- fonts-page/
|   |   |       |   |   `-- fonts-page.ts
|   |   |       |   `-- .gitkeep
|   |   |       |-- services/
|   |   |       |   `-- .gitkeep
|   |   |       `-- fonts.routes.ts
|   |   |-- layouts/
|   |   |   |-- auth-layout/
|   |   |   |   |-- auth-navbar/
|   |   |   |   |   |-- auth-navbar.html
|   |   |   |   |   `-- auth-navbar.ts
|   |   |   |   |-- auth-layout.html
|   |   |   |   `-- auth-layout.ts
|   |   |   `-- main-layouts/
|   |   |       |-- main-header/
|   |   |       |   |-- main-header.html
|   |   |       |   `-- main-header.ts
|   |   |       |-- main-sidebar/
|   |   |       |   |-- main-sidebar.html
|   |   |       |   |-- main-sidebar.spec.ts
|   |   |       |   `-- main-sidebar.ts
|   |   |       |-- main-layout.html
|   |   |       `-- main-layout.ts
|   |   |-- shared/
|   |   |   |-- components/
|   |   |   |   |-- app-button/
|   |   |   |   |   `-- app-button.ts
|   |   |   |   |-- form-field/
|   |   |   |   |   |-- form-field.html
|   |   |   |   |   `-- form-field.ts
|   |   |   |   |-- select-field/
|   |   |   |   |   |-- select-field.html
|   |   |   |   |   `-- select-field.ts
|   |   |   |   `-- .gitkeep
|   |   |   |-- directives/
|   |   |   |   `-- .gitkeep
|   |   |   |-- pipes/
|   |   |   |   `-- .gitkeep
|   |   |   `-- utils/
|   |   |       `-- form-errors.ts
|   |   |-- app.config.ts
|   |   |-- app.css
|   |   |-- app.html
|   |   |-- app.routes.spec.ts
|   |   |-- app.routes.ts
|   |   |-- app.spec.ts
|   |   `-- app.ts
|   |-- environments/
|   |   |-- environment.development.ts
|   |   `-- environment.ts
|   |-- index.html
|   |-- main.ts
|   `-- styles.css
|-- .editorconfig
|-- .gitignore
|-- .postcssrc.json
|-- .prettierrc
|-- angular.json
|-- package.json
|-- package-lock.json
|-- README.md
|-- tsconfig.app.json
|-- tsconfig.json
`-- tsconfig.spec.json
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

