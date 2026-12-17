# DeskFlow • CSC337 Lab 4

Use Node.js 24 and Docker Compose v2. Run in the project root.

```sh
npm ci
docker compose up -d
npm run build
npm start
```

Open http://localhost:3000/login. Without Docker, replace step 2 with `npm run api` in a separate terminal and keep it open. The API must be running during the build because pricing is prerendered. For development use `npm run dev` instead of build/start. The backend uses http://127.0.0.1:4000/api/v1 and SQLite. The container stores its database in a persistent named volume. Local Node uses desk.db.

## Local demonstration

On a fresh database all three Acme accounts use the public demo password `DeskFlow123!`. Use customer@acme.test, agent@acme.test or admin@acme.test. New registrations create separate companies. The admin cannot demote themselves.

1. Use two browser profiles. Open Tickets as the agent. Sign in as the customer in the other profile and create a request.
2. Check the new row in the agent window. Open the same ticket in both profiles. As the agent select in progress and post a comment. Watch the customer window.
3. Try closed before resolved. Expect HTTP 409, the previous status and a message. Then choose resolved and closed in order.
4. Open /admin/users as the customer for HTTP 403. As admin change a different user's role. Refresh that user's page to see the new navigation.

## Verification

Run `npm run lint`, `npm run typecheck`, and `npm test`. With both services running, use `npx playwright install chromium` followed by `npm run e2e`. Optionally set CHROMIUM_PATH to a local executable. Run `npm run newman` against a fresh demo API. The Postman collection creates data and briefly changes the demo agent's role before restoring it. Do not use production data. To target a different API append `-- --env-var base=https://your-host/api/v1`. Run suites separately. Local logs are under evidence/. The workflow in .github/workflows/ci.yml starts the API for the Next build.

## Publish

Create an empty GitHub repository, then in the extracted project run `git remote add origin YOUR_REPOSITORY_URL` and `git push -u origin main`. If the extractor omits .git, clone the supplied bundle with `git clone DeskFlow.bundle DeskFlow-restored`, replace its origin and push. Check the Actions tab.

Host backend/server.mjs on Node 24 with a persistent disk. Set PORT_API to the assigned port, DB_FILE to a writable path on the disk, SECURE_COOKIE=true, DEMO=false on a fresh database and JWT_SECRET to a private high-entropy random value. A blank signing key generates a temporary key on startup. Use a single API instance for in-memory SSE notifications. Confirm HTTPS /api/v1/plans and unbuffered /api/v1/events. The Compose option runs locally and cannot be reached from Vercel via localhost.

Import the repository root into Vercel as Next.js. Choose Node 24 and set API_URL to the HTTPS backend origin without a trailing slash or /api/v1. Redeploy after any origin change. The rewrite proxies cookies and events under the frontend origin. Check login and live updates from another device. Record the actual URLs and add screenshots of the green Actions run and deployment to the report. No cloud release is claimed here.
