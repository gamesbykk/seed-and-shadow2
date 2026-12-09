# Seed & Shadow on Vercel

```
public/index.html     the client (unchanged from your upload)
api/[...path].js      every /api/* route in one serverless function
lib/engine.js         game rules (your server.js minus HTTP and disk I/O)
lib/story.js          story content (unchanged)
lib/store.js          Redis persistence: runs, players, leaderboard
scripts/migrate.js    one-off import of data/board.json + players.json
scripts/mock-redis.js in-memory Upstash stand-in for offline dev / tests
```

## Deploy
1. Push this folder to a Git repo and import it in Vercel (framework preset: Other, no build command).
2. Add **Upstash Redis** from the Vercel Marketplace (Storage tab). It injects the REST URL/token env vars.
3. Add env var `SEED_SECRET`. Paste the contents of the old `data/secret.txt` to keep this week's dungeon identical.
4. Deploy. Optionally move the function region next to your Redis region (Project Settings > Functions).
5. Optional: import old scores/cutscene progress with `vercel env pull .env.local && node --env-file=.env.local scripts/migrate.js ./data`.

## Local dev
`npm run mock-redis` in one terminal, then in another:
`UPSTASH_REDIS_REST_URL=http://127.0.0.1:8079 UPSTASH_REDIS_REST_TOKEN=x SEED_SECRET=dev vercel dev`
`npm test` runs the API tests against the mock.

## Balance simulator
`sim.js` should now `require('./lib/engine')` instead of `./server.js` (same exports).
