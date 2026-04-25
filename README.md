# FitTrack AI Workout Tracker

Full-stack workout tracking app built with React, Spring Boot, SQLite, and REST APIs. FitTrack helps users log training sessions, generate smart workout plans, track strength progress, and review coaching-style analytics.

## Screenshots

![Dashboard](docs/screenshots/dashboard.png)

![Smart plan logger](docs/screenshots/logger-smart-plan.png)

![Progress analytics](docs/screenshots/progress.png)

![Coaching insights](docs/screenshots/insights.png)

![Mobile dashboard](docs/screenshots/mobile-dashboard.png)

## Highlights

- Full CRUD workout logging with sessions, exercises, sets, warmups, notes, duration, and delete protection.
- Smart workout plan endpoint at `/api/v1/ai/workout-plan` that generates a training plan from recent workout history.
- Reference-style dark analytics dashboard with sidebar navigation, compact metric cards, volume trends, coach insights, recent workout rows, and top exercise rankings.
- Progress analytics with exercise trend charts, muscle distribution, personal records, and estimated 1RM.
- Coaching insights with typed notes, muscle balance, weekly target tracking, and leg-day detection.
- Portfolio demo data endpoint at `/api/v1/demo/seed` to fill a fresh account with realistic workout history for screenshots and walkthroughs.
- Local session persistence with `localStorage`, responsive mobile navigation, loading states, and error states.
- SQLite persistence, Spring service validation, transaction handling, and OpenAPI/Swagger support.
- Tested backend service behavior for auth validation, training-number validation, smart plans, and insight payloads.

## Tech Stack

- Frontend: React, Vite, React Query, Axios, Recharts
- Backend: Java 21, Spring Boot, Spring Security, Spring Data JPA
- Database: SQLite
- API Docs: Springdoc OpenAPI at `/swagger-ui.html`
- Testing: Maven/JUnit backend tests, ESLint, production build, Playwright browser verification

## Run Locally

Start the backend:

```bash
./mvnw spring-boot:run
```

Start the frontend:

```bash
cd frontend
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

## API Surface

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/workouts?userId={id}`
- `POST /api/v1/workouts`
- `POST /api/v1/workouts/{workoutId}/exercises`
- `POST /api/v1/exercises/{exerciseId}/sets`
- `DELETE /api/v1/workouts/{id}?userId={id}`
- `GET /api/v1/templates`
- `GET /api/v1/insights/summary?userId={id}&weeks=8`
- `GET /api/v1/ai/workout-plan?userId={id}`
- `POST /api/v1/demo/seed?userId={id}`

## Verification

Commands used during the launch-readiness pass:

```bash
./mvnw test
cd frontend && npm run lint
cd frontend && npm run build
```

Browser flow verified with Playwright:

1. Register a new user.
2. Seed a realistic portfolio dataset.
3. Generate a smart workout plan.
4. Add the plan to a workout session.
5. Log a weighted set.
6. Confirm dashboard, progress charts, and coaching insights update from persisted API data.

## Resume Summary

AI Workout Tracker - Full-Stack Web App | React, Spring Boot, Java, SQLite, REST API

- Built a full-stack fitness tracking app with a React frontend, Spring Boot backend, SQLite database, and REST API integration.
- Added smart plan generation, CRUD workout logging, progress dashboards, service validation, responsive UI, and browser-tested session persistence.
