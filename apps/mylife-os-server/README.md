# mylife-os-server

The API of myLifeOS: Bun, Hono, tRPC, Prisma, PostgreSQL, Upstash Redis, Cloudinary and WebSocket.

## Documentation

| Document | About |
|---|---|
| [AGENTS.md](../../AGENTS.md) | Rules, and the tests every API needs. Read it first |
| [Backend architecture](../../docs/architecture/BACKEND-ARCHITECTURE.md) | Layers, permissions, API contract, a real example to copy |
| [Database](../../docs/architecture/DATABASE-STANDARD.md) | Tables, queries, migrations |
| [Shared schema and locale](../../docs/development/SHARED-SCHEMA-LOCALE.md) | Input validation |
| [Project structure](../../docs/architecture/PROJECT-STRUCTURE.md) | All modules and folders (section 5) |
| [Docker](../../docs/operations/DOCKER.md) | Production, environment variables |

## Structure

```text
prisma/            schema.prisma, migrations/
src/
├── server/        server.ts (start and stop), app.ts (request pipeline), trpc/, rest/
├── modules/       one folder per module: trpc/, services, repository, tests
├── middleware/    rate limit, sign-in for REST
├── config/        environment variables, database client, CORS, security headers
├── lib/           mail, Redis
├── locales/       messages for users in en, lo, th, zh
├── script/        commands to run by hand
├── utils/         helpers, and helpers for tests
└── generated/     Prisma client (written by a command, do not edit)
```

## Sign-in in short

- A session is a random token in an HTTP-only cookie. The database keeps only its hash. **There is no JWT.**
- The browser signs every request with a key of the device; the server checks it.
- Sign-in uses a password and a code by email, or only a code.

## Run it

The env files are needed first: see "Getting started" in the [root README](../../README.md).

| Command (in this folder) | Does |
|---|---|
| `bun run dev` | Starts the API and starts it again after a change |
| `bun test` | All tests. They never reach a real database, Redis, mail or storage |
| `bun run typecheck`, `bun run lint` | Checks |
| `bun run db:check-rules` | Counts rows that break a database rule. Only reads |
| `bun run seed:demo` | **Writes** demo accounts to the database |
| `bun run media:private-contacts` | Counts public contact photos; with `--apply` it **changes** them |

Commands for the database (`db:generate`, `db:migrate`, ...) run from the repository root. Some can delete data:
read section 7 of the [database standard](../../docs/architecture/DATABASE-STANDARD.md) first.

`GET /health` says that the process runs, and `GET /ready` that the database and Redis answer too.

## License

Private project - myLifeOS
