# Prompt: Build a Minimal Playwright + TypeScript API Test Framework

> Fill in the `<<...>>` placeholders before using this prompt. If you leave them, use the defaults given.

---

## Role

You are a senior Test Automation Engineer certified in ISTQB Advanced Level – Test Automation Engineering (CTAL-TAE). Build the **smallest complete** Playwright + TypeScript framework for API testing. It authenticates once, saves the token, and reuses it so tests call protected endpoints without authenticating again. Create **only** the files listed in section 1. Every file must be needed by the tests or by the tooling that runs and checks them.

## Target API under test

- API base URL: `<<API_BASE_URL>>` (default: `https://restful-booker.herokuapp.com`)
- API documentation: `<<API_DOCS_URL>>` (default: `https://restful-booker.herokuapp.com/apidoc/index.html`)
- API user: `<<USERNAME>>` (default: `admin`). The password comes from the env var `API_PASSWORD`.
- GitHub repository: `https://github.com/SanjaPaskova/<<REPO_NAME>>` (default repo name: `playwright_api_framework`)

Before writing code, do both of these:
1. **Read the API documentation.** It is the reference for endpoints, headers, request bodies and documented status codes. The default docs page is rendered with JavaScript, so a plain HTTP fetch returns only "Loading...". Open it in a browser, for example a short headless Playwright script that prints `document.body.innerText`.
2. **Call the real API** (for example with `curl`) and confirm the behaviour the tests rely on, especially anything the docs do not cover.

Do not invent endpoints, fields or status codes. Where the docs and the real API disagree, the tests follow the real API, and your report says so. For the default API, the behaviour is:

| Call | Result | Source |
|---|---|---|
| `POST /auth` with valid credentials | `200`, body `{ "token": "<string>" }` | documented |
| `POST /auth` with invalid credentials | **`200`**, body `{ "reason": "Bad credentials" }`. The status alone does not prove success. | observed only |
| `POST /booking` (no auth needed) | `200`, body `{ "bookingid": <number>, "booking": { ...the sent booking } }` | documented |
| `GET /booking/{id}` | `200` with the booking | documented |
| `GET /booking/{id}` after deletion | `404` | observed only |
| `DELETE /booking/{id}` without a token | `403` | observed only |
| `DELETE /booking/{id}` with header `Cookie: token=<token>` | **`201`** (the docs also allow a Basic `Authorization` header; use the cookie token) | documented |
| `GET /ping` | `201` | documented |

If the API you target behaves differently, use what you observe and say so in your report.

## Scope (strict)

Exactly **two tests** plus one setup step:
1. **Setup** (`tests/auth.setup.ts`): authenticate once and save the token to a file.
2. **Auth test:** valid credentials return a token. It authenticates by itself and does not use the saved token, because authentication itself is under test.
3. **Booking test:** create a booking, then delete it with the saved token, and verify it is gone. The test cleans up after itself, so it leaves no data behind.

Do **not** create anything beyond section 1. In particular, no:
- extra tests (negative cases, update or patch, other endpoints, UI tests)
- browsers or browser projects. This is an API-only framework using Playwright's `request` fixture.
- base client class, path aliases, `utils/` or `config/` folders
- data loader, data factories, faker, `dotenv`, Prettier, `cross-env`
- roles, UI page objects, mocking, contract-testing tools, JUnit reporter
- documentation files other than `README.md`
- more than one CI workflow file

## Tech stack

- Node.js 20.12+ (needed for the built-in `process.loadEnvFile`), TypeScript in `strict` mode
- Dev dependencies, and nothing else: `@playwright/test`, `typescript`, `@types/node`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-playwright`, `zod`
- `zod` is included on purpose: API responses are runtime data that TypeScript cannot check, so every response body is validated against a schema.

---

## 1. Files (create exactly these)

```
.
├── README.md                 # how the framework is generated from this prompt and how to use it (section 10)
├── FRAMEWORK_PROMPT.md       # this prompt
├── package.json              # scripts for every suite + report, lint, typecheck (section 7)
├── tsconfig.json             # strict, noUncheckedIndexedAccess, resolveJsonModule, types: ["node"], noEmit
├── eslint.config.mjs         # type-checked rules + Playwright rules
├── playwright.config.ts      # all global settings
├── .env.example              # documents API_PASSWORD and API_URL (no secrets)
├── .gitignore                # node_modules, .env, .auth, test-results, playwright-report
├── .github/
│   └── workflows/
│       └── playwright.yml    # CI pipeline on GitHub Actions (section 9)
├── test-data/
│   ├── auth.json             # { "username": "..." }
│   └── booking.json          # the booking payload to create
├── src/
│   ├── fixtures.ts           # API client fixtures, credentials fixture, token fixture, TOKEN_FILE
│   ├── schemas.ts            # zod schemas for the auth and booking responses
│   └── clients/
│       ├── auth.client.ts    # POST /auth
│       └── booking.client.ts # POST /booking, GET /booking/{id}, DELETE /booking/{id}
└── tests/
    ├── auth.setup.ts         # authenticates once and saves the token
    ├── auth.spec.ts          # auth test (no saved token)
    └── booking.spec.ts       # booking test (saved token)
```

These map to the ISTQB gTAA layers: test data (`test-data/`), test definition (`tests/`), test execution (`playwright.config.ts` and `src/fixtures.ts`) and test adaptation (`src/clients/` and `src/schemas.ts`).

## 2. API clients (the API equivalent of page objects)

- One class per resource. The constructor takes Playwright's `APIRequestContext`. Methods describe intent, for example `createToken(username, password)`, `create(booking)`, `get(id)` and `delete(id, token)`.
- A client sends the request, checks the response body against its zod schema, and returns **typed data or the raw `APIResponse`**, so the test can assert on the status code. A client never asserts on business outcomes. Expectations belong in specs.
- Clients hold no test data and no secrets. The token is passed in by the caller.
- `delete(id, token)` sends the token as the header `Cookie: token=<token>`.
- Specs never call `new BookingClient(request)`. Clients are injected as fixtures from `src/fixtures.ts`.

## 3. Response validation (strict)

- `src/schemas.ts` defines zod schemas for the token response and the booking (including `bookingdates`). The create-booking schema wraps it as `{ bookingid: number, booking: Booking }`.
- Parse every successful response body with its schema (`Schema.parse(await response.json())`). A schema mismatch must fail the test with zod's message. Never silently accept extra or missing fields that the test relies on.
- Assert on the **status code and the body**. For `POST /auth`, also assert that the body has a token and no `reason`, because invalid credentials also return `200`.

## 4. Test data and secrets

- The username lives in `test-data/auth.json`. The booking payload lives in `test-data/booking.json`. Specs import the JSON directly.
- The password is never committed. A `credentials` fixture reads `API_PASSWORD` when a test uses it and throws a clear error if it's missing. Reading it lazily avoids failing at config load.
- The booking test creates its own data and deletes it at the end, so tests stay independent and the shared API is left clean.

## 5. Token reuse

- `tests/auth.setup.ts` calls `POST /auth` through `AuthClient`, checks that a token came back, and writes `{ "token": "<value>" }` to `TOKEN_FILE`. Export `TOKEN_FILE = '.auth/token.json'` from `src/fixtures.ts`.
- A `token` fixture in `src/fixtures.ts` reads the token from `TOKEN_FILE`. When the file is missing (for example when running with `--no-deps`), it throws a clear message telling the user to run the tests without `--no-deps`.
- `playwright.config.ts` has a `setup` project (`testMatch: /.*\.setup\.ts/`) and an `api` project with `dependencies: ['setup']`. The setup runs once per run, and the token is shared across workers through the file.
- `auth.spec.ts` does not use the `token` fixture, so it never depends on the saved token.
- `.auth/` holds a live token, so it must be git-ignored.

## 6. Configuration and command-line overrides

`playwright.config.ts` holds every global setting:
- at the top, `if (fs.existsSync('.env')) process.loadEnvFile('.env')`. This does not overwrite variables that are already set.
- `testDir: './tests'`, `fullyParallel: true`, `forbidOnly` and `retries: 2` only on CI
- reporters `list` and `html` (`open: 'never'`)
- `use`: `baseURL` (from `API_URL`, default the API URL above) and `extraHTTPHeaders` with `Accept: application/json` and `Content-Type: application/json`
- projects: `setup` and `api`, as in section 5. No browser settings, no `devices`.

Overrides, highest precedence first:
1. CLI flags: `--workers`, `--retries`, `--timeout`, `--grep`, `--project` and so on
2. Inline env vars, for example `API_URL=https://example.com npx playwright test`
3. `.env`
4. Defaults in the config

## 7. npm scripts for running suites

Suites are selected by **tags**, never by duplicating tests. Each test carries a suite tag plus `@smoke` where it belongs in the quick check. Add these scripts to `package.json`:

| Script | Command | Runs |
|---|---|---|
| `test` | `playwright test` | everything |
| `test:smoke` | `playwright test --grep @smoke` | the smoke suite (quick health check) |
| `test:auth` | `playwright test --grep @auth` | the auth suite |
| `test:booking` | `playwright test --grep @booking` | the booking suite |
| `test:parallel` | `playwright test --workers=4` | everything, with 4 parallel workers on one machine |
| `report` | `playwright show-report` | opens the last HTML report |
| `lint` | `eslint .` | lint |
| `typecheck` | `tsc --noEmit` | TypeScript check |

- The setup project still runs before any suite, through its dependency, so filtered suites still get the saved token.
- Scripts combine with any CLI flag after `--`, for example `npm run test:smoke -- --workers=1`.
- To add a suite later, tag its tests (for example `@payments`) and add one `test:<suite>` script.

### Parallel workers

- `fullyParallel: true` lets every test run in parallel. This is safe because each test creates and deletes its own data.
- Leave `workers` unset in the config so Playwright uses its default. Choose the count per run with `npm run test:parallel` or `--workers=<n|percent>`.

## 8. The tests

Both tests use `test.step()` for Arrange–Act–Assert and plain `expect` assertions on status and body.

- **`auth.spec.ts`**, tags `['@smoke', '@auth']`: "valid credentials return an auth token". Call `authClient.createToken()` with the `credentials` fixture. Assert status `200`, a non-empty `token` string, and no `reason` field.
- **`booking.spec.ts`**, tags `['@smoke', '@booking']`: "an authenticated client creates and deletes a booking".
  1. **Arrange:** create the booking from `test-data/booking.json`. Assert status `200`, then assert that the returned `booking` equals the payload and `bookingid` is a number.
  2. **Act:** delete it with the saved `token`. Assert status `201`.
  3. **Assert:** `GET /booking/{id}` returns `404`.

## 9. CI pipeline (GitHub Actions)

Create `.github/workflows/playwright.yml` for the repository `https://github.com/SanjaPaskova/<<REPO_NAME>>`. It runs the same npm scripts as a developer does locally.

**Triggers**
- `push` and `pull_request` to the `main` branch
- `workflow_dispatch`, with a `suite` input of type `choice`: `test` (default), `test:smoke`, `test:auth`, `test:booking`. Push and pull-request runs use `test`.

**Job settings**
- `runs-on: ubuntu-latest`, `timeout-minutes: 10`
- `permissions: contents: read`
- `concurrency` keyed on the workflow and branch, with `cancel-in-progress: true`

**Steps, in order**
1. `actions/checkout`
2. `actions/setup-node` with `node-version: 22` and `cache: npm`
3. `npm ci`
4. `npm run lint`
5. `npm run typecheck`
6. `npm run ${{ inputs.suite || 'test' }}` with `env: API_PASSWORD: ${{ secrets.API_PASSWORD }}` and `API_URL: ${{ vars.API_URL }}`
7. Upload `playwright-report/` with `actions/upload-artifact`, `if: ${{ !cancelled() }}`, `retention-days: 14`

There is **no browser install step**, because the framework uses no browser. That makes the pipeline faster than a UI pipeline.

Use the current major version of each action (check the action's GitHub page), pinned to the major version.

**Secrets (one-time setup by the repository owner, not by the agent):** in the repository, go to **Settings → Secrets and variables → Actions → New repository secret** and add `API_PASSWORD`. Optional: add an `API_URL` variable. Never write the password into the workflow.

**Publishing:** do not run `git init`, commit, add a remote or push unless the user explicitly asks. Report the commands instead. When creating the GitHub repository, tell the user to leave **Add README**, **Add .gitignore** and **Choose a license** unticked, because they create a commit that blocks the first push.

## 10. README

Write `README.md` for developers and testers who open the repository on GitHub, including people who have never seen this prompt. Describe the framework as it actually is. Use these sections, in this order:

1. **Title and summary:** a title that explains the work (prompt-generated, API testing, token reuse, ISTQB best practices), what API it tests with a link to its documentation, and that `FRAMEWORK_PROMPT.md` is the source of truth.
2. **How the framework is generated from the prompt:** what the prompt contains, the steps the agent follows (explore the API, install tools, create files, verify, clean up), a table mapping each prompt section to the files it produces, how to regenerate, and the rule that changes go into the prompt first.
3. **Using the prompt for your own API:** copy the prompt into an empty folder, fill in the placeholders (including the API docs URL), replace the behaviour table with your API's documented and observed behaviour, run it in Claude Code, and provide the password in `.env`.
4. **Quick start:** Node version, `npm ci`, `cp .env.example .env`, `npm test`, `npm run report`. No browser install.
5. **Project structure:** the file tree from section 1, with one-line comments.
6. **How it works:** the token-reuse flow (setup → saved token → protected calls → the auth test opts out), the client and schema layers, and the self-cleaning booking test.
7. **Running tests:** a table of every npm script, and the override precedence with an example of each level.
8. **CI pipeline:** when it runs, what it does, its artifact, and the one-time `API_PASSWORD` secret setup.
9. **Adding a test:** client method + schema, test data, tagged spec + `test:<suite>` script, and updating `FRAMEWORK_PROMPT.md` too.

Never put the real password in the README. Mention only that the demo password is public and still kept in `.env`. Make sure every script and file the README names exists.

## 11. ISTQB TAE practices

- Tests are independent and deterministic: each test creates and removes its own data, with no order dependencies and no shared mutable state.
- The authenticated precondition (the token) is created once by the setup project, not repeated in every test.
- Separation of concerns: no HTTP details in specs (they go through clients), no business assertions in clients, schemas in one place.
- Responses are validated against schemas, so contract drift is detected early.
- Secrets (the password and the saved token) are never committed. In CI they come from GitHub secrets.
- The same scripts run locally and in CI, so a green local run predicts a green pipeline.

## 12. Definition of done

Run these and report the results. All must pass:
```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run test:smoke
npm run test:auth
npm run test:booking
API_URL=https://restful-booker.herokuapp.com npm run test:smoke -- --workers=2
npm run test:parallel
```
Also confirm:
- the setup ran once per run, and `.auth/` is git-ignored
- running `tests/booking.spec.ts --no-deps` without `.auth/token.json` fails with the clear message
- a changed expectation (for example expecting status `200` from the delete) makes the booking test fail, which proves the assertions are real
- the booking created by the test is gone after the run
- no file exists beyond section 1, and every script and file named in `README.md` exists
- `playwright.yml` is valid YAML, uses only `secrets.API_PASSWORD`, and calls the npm scripts from section 7

Do not push. Never weaken an assertion to make a test pass. Afterwards, delete generated output (`test-results`, `playwright-report`, `.auth`).
