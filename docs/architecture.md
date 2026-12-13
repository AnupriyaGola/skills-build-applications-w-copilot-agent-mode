# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep rendering and user interaction in React pages, and use the shared API client for relative `/api` requests. Each data-backed page will expose an accessible loading state, a useful empty state, and an accessible error state.
- Logic tier decision: Keep HTTP handling and request validation in Express routes/services. Return the response shapes in the API contract, use deliberate 4xx responses for invalid or unknown input, and keep persistence details out of the frontend.
- Data tier decision: Define the required fields, references, and defaults in the Mongoose models. Make seed data idempotent and avoid deleting or overwriting unrelated records.
- Activity tracking approach: Validate that submitted user and team IDs are well-formed and refer to existing records. Store the user, team, type, and minutes, and set points and `occurredAt` when creating an activity.
- Team management approach: Require a team name, preserve the submitted name and mascot, and maintain the member references when creating and listing teams.
- Leaderboard approach: Sum activity points per team, sort by total points descending, and assign ranks starting at 1.
- Workout suggestions approach: Find the user by email and use their fitness goal and recent activity to select and explain the first matching workout. Return a deliberate 4xx response if no user matches.

## Test plan

Baseline results observed before implementation (2026-12-13). Rerun these commands after their corresponding changes and update the results.

- Data tier: `npm run test:data --prefix octofit-tracker/backend` — 4 of 5 tests fail: the User, Team, Activity, and Workout models do not currently report the required-field validation errors. The seed contract passes.
- API: `npm run test:api --prefix octofit-tracker/backend` — 4 of 4 tests fail: invalid activity and team requests return `501` instead of `400`, the leaderboard is empty instead of aggregating activity points, and Mona receives a strength suggestion instead of the expected endurance suggestion. Each test stops at its first failed assertion, so later assertions in those tests still need verification after fixes.
- Frontend: `npm test --prefix octofit-tracker/frontend` — 15 of 15 tests fail: API-backed content/request behavior and the loading, empty, and accessible error states for all four routes do not meet the presentation contract.
- Backend build: `npm run build --prefix octofit-tracker/backend` — passes.
- Frontend build: `npm run build --prefix octofit-tracker/frontend` — passes.
