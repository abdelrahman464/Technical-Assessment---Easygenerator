# Web app

React and TypeScript. The dev server proxies `/api` to the API on port 3000.

```bash
npm install
npm run dev
npm test
```

Open http://localhost:5173/signup. Production is the nginx image in the Dockerfile, which also proxies `/api`.
