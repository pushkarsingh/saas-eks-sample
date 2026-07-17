# Frontend Modernization — Chunk 5 Verification Report

This document records the environment/CI/engines changes made in Chunk 5 of the
5-part Angular modernization, plus a full build/lint/test verification of the
three frontend apps in `clients/`.

## Scope of Chunk 5

- `setup.sh` — Node/Angular CLI install versions.
- `resources/build_and_upload_websites.sh` — Node/Angular CLI install versions used by the deploy pipeline.
- `clients/{Admin,Application,Landing}/package.json` — `engines` fields.
- CI audit (`buildspec.yml`, build scripts).
- This verification report.

Chunk 5 intentionally does **not** perform the Angular framework or library
upgrades — those are Chunks 2/3/4 and land in separate PRs.

## Toolchain changes

| Location | Before | After |
| --- | --- | --- |
| `setup.sh` | `nvm install 12.16` / `@angular/cli@9.1.0` | `nvm install 20` / `@angular/cli@17` |
| `resources/build_and_upload_websites.sh` | `nvm install 12.16` / `@angular/cli@9.1.0` | `nvm install 20` / `@angular/cli@17` |
| `clients/Admin/package.json` engines | `node >= 12.13`, `npm >= 6` | `node >= 20`, `npm >= 10` |
| `clients/Application/package.json` engines | `node >= 12.13`, `npm >= 6` | `node >= 20`, `npm >= 10` |
| `clients/Landing/package.json` engines | `node >= 12.13`, `npm >= 6` | `node >= 20`, `npm >= 10` |

Node 20 LTS is the version supported by the target Angular 17 (`^18.13 || >=20`),
and npm 10 is the version bundled with Node 20.

### CI audit

- `buildspec.yml` is the AWS CodeBuild spec for tenant provisioning. It installs
  kubectl / aws-iam-authenticator / eksctl / awscli and applies Kubernetes
  manifests — it does **not** build the Angular frontends, so no Node/Angular
  change was required there.
- The only frontend build/deploy plumbing that pins Node/Angular is
  `resources/build_and_upload_websites.sh` (updated). The per-site scripts
  (`build_and_upload_{admin,app,landing}_site.sh`) just run `npm install`/`npm run build`
  and inherit the Node version selected by `build_and_upload_websites.sh`.

## Verification results (current `main`)

Run on Node v20.18.1 / npm 10.8.2. `npm install` used `--force` for Admin and
Application (matching the existing deploy scripts) and a plain install for Landing.

| App | install | build (prod) | lint | test (headless) |
| --- | --- | --- | --- | --- |
| Admin | PASS | FAIL | FAIL | FAIL |
| Application | PASS | FAIL | FAIL | FAIL |
| Landing | PASS | FAIL | FAIL | FAIL |

### Why the failures are expected on current `main`

`main` still contains the **old Angular 12** toolchain (Angular CLI ^12,
webpack 4, TSLint/codelyzer). On Node 20:

- **build / test** fail with `ERR_OSSL_EVP_UNSUPPORTED`
  (`error:0308010C:digital envelope routines::unsupported`). This is the
  well-known incompatibility between webpack 4's use of legacy OpenSSL hashing
  and the OpenSSL 3 provider shipped in Node 17+. Angular 12 predates Node 20
  support (Angular 12 supports Node 12/14/16 only).
- **lint** fails with exit 127 — `An unhandled exception occurred: Unable to find TSLint`.
  TSLint is deprecated and Angular 17 replaces it with `angular-eslint`.

All three failures are properties of the **old** Angular 12 code on `main`, not
of the environment/engines changes in this PR.

### Expected status after the sibling upgrade PRs merge

Once Chunks 2/3/4 land (Angular 17 + `@angular-devkit/build-angular` esbuild
toolchain + `angular-eslint`), these same commands are expected to pass on
Node 20:

- **build**: Angular 17 uses webpack 5 / esbuild, which are OpenSSL 3 compatible,
  eliminating `ERR_OSSL_EVP_UNSUPPORTED`.
- **lint**: `ng lint` runs `angular-eslint` instead of the missing TSLint.
- **test**: Karma/Jasmine (or the migrated runner) runs on the OpenSSL-3-compatible
  Angular 17 build pipeline.

This report should be re-run after those PRs merge to confirm the expected
all-PASS matrix.

## Note

This is **Chunk 5 of a 5-part modernization**. The Angular/library upgrades are
delivered by sibling PRs (Chunks 2/3/4); this PR is scoped to environment/CI/engines
plumbing plus this verification report.
