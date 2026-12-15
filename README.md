# rock-paper-scissors-tara

An adaptive, browser-based rock-paper-scissors game built with TypeScript and Parcel. It includes a computer opponent, match and score tracking, unit tests, and Playwright end-to-end tests.

## Scripts

- `npm start` - serve the app locally and open it in the browser.
- `npm run start:e2e` - serve the app for Playwright without opening a browser.
- `npm run build` - create the production bundle in `dist/`.
- `npm run format` - format the project with Prettier.
- `npm run format:check` - check formatting.
- `npm run lint` - lint source, unit test, E2E test, and Playwright configuration files.
- `npm run lint:fix` - lint and apply automatic fixes.
- `npm run typecheck` - run the TypeScript compiler without emitting files.
- `npm test` - run the Jest unit test suite.
- `npm run test:e2e` - run the Playwright E2E suite.
- `npm run test:e2e:ui` - run Playwright in UI mode.
- `npm run test:e2e:debug` - run Playwright in debug mode.

Use Node.js 20 or newer.

## Running unit tests

```bash
npm test
```

## Running E2E tests

Install the browser binaries once if needed:

```bash
npx playwright install
npm run test:e2e
```

Playwright starts the app through `npm run start:e2e` and stops the server when the test run completes.

## MVC layout

- `src/model/` contains game state and domain rules.
- `src/views/` contains rendering and view-specific behavior.
- `src/controller/` coordinates interactions between models and views.
- `src/components/` contains reusable UI components.
- `src/storage/` manages persistent game storage.
- `src/utils/` contains shared helpers and computer strategy implementations.
- `tests/e2e/` contains Playwright tests and page objects.

## Deployment

The CI pipeline runs formatting, lint, type checking, unit tests, E2E tests, and a production build. On pushes to `main`, the build output is published to GitHub Pages.

The production build uses the `/rock-paper-scissors-tara/` public URL. Deploy `dist/` to a matching base path or update the `--public-url` value in the `build` script if the site is hosted elsewhere.

## File naming convention

- Files named for a class, interface, or component use PascalCase and match the exported name.
- Files of functions, types, or constants use camelCase.
- Tests are named `Subject.test.ts` and sit beside the subject they test.
