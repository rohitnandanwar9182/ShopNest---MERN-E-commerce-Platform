# ShopNest

MERN ecommerce app with a React frontend and Express/MongoDB backend.

## Local development

1. Copy `backend/.env.example` to `backend/.env` and fill in the services you use.
2. Install all dependencies:

```bash
npm run install-all
```

3. Start frontend and backend together:

```bash
npm run dev
```

The frontend runs at `http://localhost:3000` and proxies `/api` requests to the backend at `http://localhost:5000`.

## Production build

The root build command installs both workspaces and builds React:

```bash
npm run build
npm start
```

With `NODE_ENV=production`, the backend serves `frontend/build` and the API from the same Render web service.

## Render

Create a Web Service from this repository, or use the included `render.yaml`. Render uses:

- Build command: `npm run build`
- Start command: `npm start`

Add the values marked `sync: false` in Render's environment settings. Never commit `.env` files or real credentials.

## GitHub

The root `.gitignore` excludes dependencies, build output, uploads, logs, and environment files. Commit `backend/.env.example`, not `backend/.env`.
