# BRICAURA

BRICAURA is a private real-estate brokerage workspace. Agents manage owners, properties and tenant leads, schedule follow-ups, and review ranked tenant–property matches.

## Run locally

Use Node.js 22 or later and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Set the Supabase URL and publishable key for the same approved project in `.env.local`. The current integration target is the default BRICAURA Supabase project. Open `http://localhost:3000`.

The [database guide](docs/DATABASE.md) covers migrations and account isolation. The [testing guide](docs/TESTING.md) lists the checks and their boundaries. See [deployment](docs/DEPLOYMENT.md), [security](docs/SECURITY.md), and [progress](docs/PROGRESS.md) for the release procedure and outstanding verification.
