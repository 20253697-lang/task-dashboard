# Task Management Dashboard

A responsive task management application built with Next.js, React, and
TypeScript for a frontend technical assessment.

The application supports task creation, editing, deletion, debounced
search, filtering, sorting, and pagination. A browser-based mock API
persists tasks locally without requiring a separate backend.

## Submission
- Live deployment: https://task-dashboard-ashy-zeta.vercel.app/
## Features

- Task cards showing title, description, status, priority, assignee, and due date.
- Title search with a 350 ms debounce.
- Combined status and priority filters.
- Due-date and creation-date sorting.
- API-side pagination, filtering, and sorting.
- URL-backed dashboard controls.
- Create and edit forms with field-level validation.
- Delete confirmation with pending, success, and error feedback.
- Dashboard context preserved when returning from task forms.
- Readable due dates and accessible overdue labels.
- Skeleton loaders, empty states, no-results states, and retryable errors.
- Rendering Error Boundary with recovery controls.
- Manual refresh with a one-second leading-edge throttle.
- Responsive layouts and reduced-motion-aware transitions.

## Technology

- Next.js App Router, React, and TypeScript.
- TanStack Query for server-state management.
- React Hook Form and Zod for forms and validation.
- shadcn/ui components backed by Base UI.
- Tailwind CSS for styling.
- MSW 3 for the mock HTTP API.
- Browser local storage for demo persistence.
- Vitest and Testing Library for unit and integration tests.
- Playwright for production-browser tests.

## Local setup

Use the Node.js version recorded in `.nvmrc`. The application has been
verified locally with Node.js 26.8.1.

If using nvm:

```bash
nvm install
nvm use
```

After cloning the repository, run from the project directory:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

No database, API keys, or environment variables are required for this demo.
The mock API starts automatically before task-query components mount.

### Production build

```bash
npm run build
npm run start
```

## Verification

### Type checking

```bash
npm run typecheck
```

This generates Next.js route types before running TypeScript, including
when starting from a clean checkout.

### Lint

```bash
npm run lint
```

Warnings fail the lint command. The generated MSW worker is excluded from
linting but remains committed to the repository.

### Unit and integration tests

```bash
npm test
```

Watch mode:

```bash
npm run test:watch
```

Coverage includes task validation, persistence, HTTP handlers, API client
responses, form errors and focus recovery, deletion, date display,
navigation validation, debounce, throttle, and rendering recovery.

### Browser tests

Install the test browser once:

```bash
npx playwright install chromium
```

Run:

```bash
npm run test:e2e
PLAYWRIGHT_BASE_URL=https://task-dashboard-ashy-zeta.vercel.app npm run test:e2e
```

Playwright builds the application and launches a production server on
port 3100. The test runner manages the server lifecycle.

Browser tests cover:
- Search, filters, sorting, and history synchronization.
- Create/edit persistence and return navigation.
- Last-page correction after deletion.
- Unsafe return-destination handling.
- A narrow mobile viewport.

### Timezone regression checks

```bash
TZ=America/Los_Angeles npm test -- src/features/tasks/task-display.test.ts
TZ=Asia/Tokyo npm test -- src/features/tasks/task-display.test.ts
```

### Complete local verification

```bash
npm run typecheck && npm run lint && npm test && npm run test:e2e
```

The browser-test command includes the production build.

## Architecture

```text
src/
├── app/                       # Routes, layout, and application providers
├── components/
│   ├── ui/                    # Generated shadcn components
│   └── shared/                # Application-wide rendering recovery
├── features/
│   └── tasks/
│       ├── components/        # Filters, cards, forms, dialogs, and pagination
│       ├── api.ts             # Typed HTTP client and response validation
│       ├── queries.ts         # Query keys and reusable query options
│       ├── hooks.ts           # Task queries and mutations
│       ├── schema.ts          # Task contracts and form validation
│       ├── list-schema.ts     # List-query and response contracts
│       └── ...                # URL state, navigation, and display utilities
├── hooks/                     # Reusable debounce and throttle hooks
└── mocks/                     # Browser worker, HTTP handlers, and task store

e2e/                           # Production-browser tests
```

## Technical decisions

### State ownership

TanStack Query owns fetched tasks and mutation state. Dashboard search,
filters, sort order, and pagination live in the URL. React Hook Form owns
the editable form draft. Temporary dialog selection remains local UI state.

This avoids maintaining competing task datasets in component state and
the query cache.

### API integration

The API client validates successful responses before exposing data to the
application. Query functions forward cancellation signals to fetch.

Query keys include normalized list parameters. Successful create/update
mutations update detail cache entries and invalidate task lists. Deletion
removes the detail cache entry and invalidates lists.

Writes are server-confirmed rather than optimistic. This keeps storage
failures and pagination reconciliation straightforward. Mutations are not
automatically retried, avoiding duplicate write attempts.

### Search and refresh

Search uses a trailing debounce so typing remains immediate while fewer
requests are sent.

Refresh uses a leading-edge throttle: the first action runs immediately,
and repeated actions within one second are ignored. Refresh is also
disabled while fetching.

### Forms and accessibility

Forms validate required values, text lengths, allowed statuses and
priorities, calendar dates, and assigned users.

Server field errors are mapped only to recognized form fields. Failed
submissions preserve input and restore focus to the first invalid field
or the error summary.

Each form uses unique IDs so labels remain associated with the correct
controls when Next.js retains hidden pages during navigation.

Explicit Cancel asks for confirmation when the form has unsaved changes.

### Loading and errors

Startup and initial queries display skeletons. Pagination retains previous
results while visibly indicating an update; placeholder records do not
enable stale edit/delete actions.

A failed dashboard background refresh can display an error alongside
cached records. A failed edit-detail refresh keeps the form mounted,
preserving the user's draft.

Unexpected rendering errors use an Error Boundary. API and submission
errors use local, actionable feedback rather than being treated as
rendering crashes.

### Dates

Deadlines remain `YYYY-MM-DD` strings rather than UTC timestamps.
Presentation constructs a local calendar date and formats it consistently.

A task is overdue only when its deadline is before the user's local
calendar day and its status is not done. Due-today tasks are not overdue.

Past deadlines are deliberately allowed so users can manage overdue tasks.
Invalid display dates fall back to the supplied value rather than throwing.

### Browser-only mock API

MSW starts before task components mount and remains enabled in production
because the assessment demo has no real backend.

The provider is isolated behind a browser-only boundary. Task routes
explicitly opt out of instant-navigation validation for this browser-backed
implementation. Suspense remains in place where route parameters and
client URL state require it.

## Mock API

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/tasks` | Search, filter, sort, and paginate tasks |
| GET | `/api/tasks/:id` | Retrieve a task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

The store seeds 12 tasks only when its storage key is absent.
An intentionally empty task list is not reseeded.

Task data uses the local-storage key:

```text
task-dashboard:tasks:v1
```

### Reset demo data

This deletes tasks saved for the current browser and origin.

Run in the browser console:

```js
localStorage.removeItem("task-dashboard:tasks:v1");
location.reload();
```

Corrupted stored data is reported instead of silently overwritten.

## Performance

- **Debounced search:** title searches wait 350 ms after typing stops,
  reducing API requests without delaying input updates.

- **Request cancellation:** query functions pass TanStack Query's abort
  signal to fetch, allowing obsolete requests to be cancelled. Separate,
  parameterized query keys keep different result sets isolated.

- **Retained pagination data:** `placeholderData: keepPreviousData` keeps
  the previous page visible while the next page loads, reducing loading
  flicker and layout disruption. Placeholder results are marked as updating,
  and their edit/delete actions are disabled.

- **API-side result processing:** filtering, sorting, and pagination happen
  in the mock API handlers. The dashboard renders only the returned page.

- **Deliberate caching:** queries use a 30-second stale time. Successful
  mutations update relevant detail entries and invalidate task lists rather
  than resetting the entire cache.

- **Throttled refresh:** manual refresh runs immediately but ignores repeated
  actions within one second. The button also disables during fetching.

- **Lazy browser initialization:** the browser-only provider is dynamically
  imported, separating mock-worker initialization from the server-rendered
  application entry point.

- **Stable callbacks and reusable utilities:** URL-update and delete-selection
  callbacks use `useCallback`. Date formatting reuses a module-level
  `Intl.DateTimeFormat`, and assignee names use a prebuilt lookup map.

Task cards are not manually memoized. Additional memoization would be added
only if profiling identifies meaningful rendering cost.

## Limitations and trade-offs

- Data is local to a browser and origin, not shared across users or devices.
- The assigned-user directory is fixed demo data.
- There is no authentication, authorization, or collaborative conflict resolution.
- Multiple tabs do not have transactional write protection.
- Unsaved-change confirmation covers explicit Cancel, not browser Back,
  refresh, or every possible navigation.
- Display formatting currently uses English (US).
- ESLint 9 is retained for compatibility with the installed Next.js lint
  plugins; dependency upgrades should be validated together.
- Browser-only task content requires JavaScript and working service-worker
  support. Server-rendered task data would require a real backend.

## CI

The GitHub Actions workflow runs:
1. Lockfile-based dependency installation.
2. Route-type generation and TypeScript checks.
3. Zero-warning lint.
4. Unit and integration tests.
5. Chromium installation.
6. Browser tests against the production build.

Failed browser runs upload screenshots and traces for diagnosis.

## Deployment checklist

- Deploy using a Next.js-compatible platform.
- Verify the target platform's Node runtime against the application.
- Ensure `public/mockServiceWorker.js` is included.
- Use HTTPS for the deployed browser mock.
- Open the deployed site in a fresh browser context.
- Verify create, edit, delete, search, filters, pagination, and reload persistence.
- Check direct navigation to an edit route.
- Confirm there are no startup or rendering errors in the browser console.

