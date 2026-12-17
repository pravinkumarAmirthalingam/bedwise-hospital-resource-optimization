# Bedwise Frontend

React and Vite frontend for Bedwise.

## Setup

```bash
npm ci
cp .env.example .env
npm run dev
```

The frontend is available at `http://localhost:5173`. Set `VITE_API_BASE_URL` to the backend origin, for example `http://localhost:8080`.

## Scripts

- `npm run dev` - start Vite
- `npm run build` - create a production build
- `npm run lint` - run Oxlint
- `npm test` - run Vitest and React Testing Library tests
- `npm run preview` - preview the production build

## Docker

```bash
docker build --build-arg VITE_API_BASE_URL=/ -t bedwise-frontend .
docker run --rm -p 8081:80 bedwise-frontend
```

For same-origin deployments, set `VITE_API_BASE_URL=/` at build time and configure the platform reverse proxy to forward `/api/` to Spring Boot.
