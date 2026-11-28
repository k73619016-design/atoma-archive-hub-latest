# ATOMA Archive Hub

Front-end prototype for ATOMA’s enterprise telecom Digital Archiving System — document ingestion, KYC maker/checker review, search, audit trail, and dynamic form builder.

## Stack

- React 19 + TypeScript
- TanStack Start / Router / Query
- Tailwind CSS 4
- Vite + Nitro

## Screens

| Route | Screen |
| --- | --- |
| `/` | Operational dashboard |
| `/upload` | Document upload & ingestion |
| `/viewer` | Document viewer (maker/checker) |
| `/search` | Search & retrieval |
| `/audit` | Immutable audit trail |
| `/form-builder` | Dynamic form builder |

## Development

Requires Node.js 20+ (npm or bun).

```sh
cd atoma-archive-hub
npm install
npm run dev
```

App runs at [http://localhost:8080](http://localhost:8080).

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier |
