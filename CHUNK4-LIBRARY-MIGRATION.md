# Chunk 4 — Heavy third-party library migration (deferred from Chunk 3)

Chunk 3 upgraded the **Angular framework** for `clients/Admin` and `clients/Application`
from Angular 12 to Angular 22 (incrementally, one major at a time), plus RxJS 6→7,
TypeScript 4.2→6, `@angular/cdk` to 22, and added ESLint (`@angular-eslint`).

The heavy third-party libraries were **intentionally not migrated** — they were pinned
to their last known-good versions and the areas that break under Angular 22 were isolated
so the framework upgrade could land independently. This document lists everything Chunk 4
must address.

## Current state after Chunk 3

- `ng build` (development configuration, JIT) — **PASSES** for both apps.
- `ng build --configuration production` (AOT) — **FAILS** for both apps. This is expected:
  the pinned libraries are Angular *View Engine* packages. `ngcc` was removed in Angular 16,
  so View Engine libraries can no longer be compiled to Ivy and **cannot be AOT-compiled**.
  Production/AOT will keep failing until these libraries are migrated (this chunk).

## Pinned library versions (both apps)

| Package | Pinned version | Notes |
|---|---|---|
| `@coreui/angular` | `2.11.2` | View Engine; layout components (`app-header`, `app-sidebar`, `cui-breadcrumb`, …) |
| `@coreui/coreui` | `2.1.16` | provides `dist/js/coreui-utilities` (`getStyle`, `hexToRgba`) — no type declarations |
| `@coreui/coreui-plugin-chartjs-custom-tooltips` | `1.3.1` | `CustomTooltips` — no type declarations |
| `angular-auth-oidc-client` | `11.6.11` | old API (`OidcConfigService`, `OidcSecurityService`, `PublicConfiguration`, deep import `.../lib/userData/user-service`) |
| `chart.js` | `2.9.4` | v2 API, paired with ng2-charts v2 |
| `ng2-charts` | `2.4.3` | View Engine; `ChartsModule`, `Label` |
| `ngx-bootstrap` | `6.2.0` | View Engine; `component-loader` imports `ComponentFactoryResolver` (removed in v22) |
| `ngx-perfect-scrollbar` | `10.1.1` | View Engine; builds under dev, but AOT-incompatible |

## Temporary measures applied in Chunk 3 (revert / revisit in Chunk 4)

1. **`tsconfig.json`**: `skipLibCheck: true` (hide missing/legacy `.d.ts` from pinned libs),
   `strict: false` (TS 6 flipped `strict` on by default; the apps were written non-strict),
   `ignoreDeprecations: "6.0"` (silence `baseUrl` deprecation under TS 6).
2. **`src/tsconfig.app.json` / `src/tsconfig.spec.json`**: removed the `extendedDiagnostics`
   block and kept `strictTemplates: false`.
3. **`.npmrc`** with `legacy-peer-deps=true` in each app — the pinned CoreUI (peer
   `@angular/*@^11`) conflicts with Angular 22 peers, so installs need legacy resolution.
4. **`NO_ERRORS_SCHEMA`** added to the NgModules whose templates still reference now-removed
   ngx-bootstrap directives, so the templates keep compiling with those directives inert.

## ngx-bootstrap — REMOVED / isolated (functionality currently broken)

`ngx-bootstrap@6.2.0`'s `component-loader` imports `ComponentFactoryResolver`, which was
removed from `@angular/core` in v22, hard-breaking the bundle. The affected modules
(`carousel`, `dropdown`, `tabs`, `collapse`, `popover`) were removed from the NgModule
`imports` and `NO_ERRORS_SCHEMA` was added so templates still compile. The directives are
**inert** (non-functional) until ngx-bootstrap is migrated (e.g. to `ngx-bootstrap@^19`
compatible with modern Angular, or replaced with `@coreui/angular` / CDK equivalents).
`AlertModule` and `ButtonsModule` do **not** use `component-loader` and were left in place.

### clients/Admin
- `src/app/app.module.ts` — removed `BsDropdownModule` (used by dropdowns in
  `containers/default-layout/default-layout.component.html`) and `TabsModule` (unused).
- `src/app/views/dashboard/dashboard.module.ts` — removed unused `BsDropdownModule`
  (`ButtonsModule`/`btnRadio` in `dashboard.component.html` kept).
- Inert directives: dropdowns in `default-layout.component.html`.

### clients/Application
- `src/app/app.module.ts` — removed `CarouselModule`, `BsDropdownModule`, `TabsModule`,
  `CollapseModule` (`AlertModule` kept).
- `src/app/products/products.module.ts` — removed `PopoverModule`.
- `src/app/orders/orders.module.ts` — removed `PopoverModule`.
- `src/app/views/dashboard/dashboard.module.ts` — removed unused `BsDropdownModule`
  (`ButtonsModule` kept).
- Inert directives: carousel/dropdown/tabs/collapse in the shell/`default-layout`,
  popover in products & orders templates.

## CoreUI (`@coreui/angular`, `@coreui/coreui`) — pinned, AOT-incompatible

Builds under dev (JIT) only. Under AOT the CoreUI NgModules/components are not recognised
(`NG8001 'app-header'/'app-sidebar'/'app-sidebar-nav'/'app-sidebar-minimizer'/'cui-breadcrumb'/'app-footer' is not a known element`,
plus `NG8002` for their `@Input()`s). Chunk 4 should upgrade to a modern `@coreui/angular`
(Ivy) or replace the shell with an Ivy-native layout.

Affected files (both apps unless noted):
- `src/app/app.module.ts` — `AppAsideModule`, `AppBreadcrumbModule`, `AppHeaderModule`,
  `AppFooterModule`, `AppSidebarModule` from `@coreui/angular`.
- `src/app/containers/default-layout/default-layout.component.html` — CoreUI shell elements.
- `src/app/_nav.ts` — `INavData` from `@coreui/angular`.
- `src/app/views/dashboard/dashboard.component.ts` — `getStyle`, `hexToRgba` from
  `@coreui/coreui/dist/js/coreui-utilities` (no `.d.ts`; only compiles with
  `skipLibCheck`/non-strict).

## ng2-charts / chart.js — pinned, AOT-incompatible

`ng2-charts@2.4.3` `ChartsModule` is View Engine (`NG6002: 'ChartsModule' does not appear
to be an NgModule class` under AOT). `chart.js@2.9.4` is the v2 API. Chunk 4 should move to
`ng2-charts@^5+` and `chart.js@^4+` (breaking API changes in both).

Affected files (both apps):
- `src/app/views/dashboard/dashboard.module.ts` — `ChartsModule`.
- `src/app/views/dashboard/dashboard.component.ts` — chart datasets/options,
  `CustomTooltips` from `@coreui/coreui-plugin-chartjs-custom-tooltips`
  (Application also imports `Label` from `ng2-charts`).

## angular-auth-oidc-client — pinned, old API

`angular-auth-oidc-client@11.6.11` uses the pre-v13 API (`OidcConfigService`,
`PublicConfiguration`, `AuthModule.forRoot()`, deep import
`angular-auth-oidc-client/lib/userData/user-service`). Compiles under dev. Chunk 4 should
migrate to the current major and rewrite the auth wiring (config, guards, interceptor).

Affected files (both apps unless noted):
- `src/app/app.module.ts`
- `src/app/app.component.ts`
- `src/app/cognito.guard.ts`
- `src/app/interceptors/auth.interceptor.ts`
- `src/app/views/auth/configure-auth.ts` (Admin) /
  `src/app/views/auth/auth-config.ts` + `auth-configuration.service.ts` (Application)
- `src/app/views/auth/login-info/login-info.component.ts`
- `src/app/views/error/unauthorized.component.ts`
- `src/app/containers/default-layout/default-layout.component.ts`
- `src/app/views/logoff/logoff.component.ts` (Application)
- `src/app/users/user-list/user-list.component.ts` — deep import of `UserService`.

## ngx-perfect-scrollbar — pinned

`ngx-perfect-scrollbar@10.1.1` is View Engine and AOT-incompatible. Used in
`src/app/app.module.ts` and the `perfectScrollbar` directive in `default-layout`.
Migrate or replace (e.g. CDK scrolling) in Chunk 4.

## Suggested Chunk 4 exit criteria

- `ng build --configuration production` (AOT) passes for both apps.
- Remove `NO_ERRORS_SCHEMA`, `skipLibCheck` (or scope it down), `strict:false`,
  `ignoreDeprecations`, and the `.npmrc` `legacy-peer-deps` workaround.
- Restore dropdown/tabs/carousel/collapse/popover functionality on migrated libraries.
