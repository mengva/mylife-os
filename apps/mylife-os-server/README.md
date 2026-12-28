# mylife-os-server

## Overview

The **mylife-os-server** is the backend API server for the myLifeOS application, built with a modern full-stack technology stack. It provides a type-safe, performant, and scalable API layer for the myLifeOS personal life operating system.

## Tech Stack

- **Runtime**: [Bun](https://bun.sh/)
- **Web Framework**: [Hono](https://hono.dev/) (v4.13.16)
- **API Framework**: tRPC (via `@hono/trpc-server`)
- **ORM**: Prisma v7 with PostgreSQL
- **WebSockets**: hono/node-ws
- **Server Framework**: @hono/node-server
- **Database Driver**: pg (PostgreSQL)

## Directory Structure

```
src/
├── server/          # Main server entry point
│   └── server.ts   # Server initialization with Hono, tRPC, and WebSocket support
├── trpc/            # tRPC server application and procedures
├── modules/         # Feature modules
│   ├── auth/        # Authentication (REST + tRPC procedures)
│   └── user/        # User management (controller, repository, routes, schema, services, types)
├── middleware/      # Custom middleware (auth, rate limiter, refresh token)
├── interfaces/      # DTOs and constants
│   └── interface.constants.ts  # UserRoleDto, FilterDto, PaginationFilterDto, ServerResponseDto, FileDto
├── lib/             # Utility libraries
│   ├── mail.ts      # Email sending utility
│   └── redis.ts     # Redis client
├── db/              # Database related code
├── generated/       # Prisma-generated client
├── config/          # Configuration files
└── utils/           # Additional utilities
```

## Key Features

### Authentication

- **REST endpoints** (`src/modules/auth/rest/`) for traditional form-based auth
- **tRPC procedures** (`src/modules/auth/trpc/`) for type-safe API calls
- JWT-based authentication with refresh token flow
- Password hashing and token management

### User Management

- Complete CRUD operations for user profiles
- Authentication accounts (OAuth/providers)
- User devices tracking
- User profiles and settings

### Database Models (Prisma Schema)

The schema includes extensive models for:

- **Core/User**: User accounts with authentication, profiles, and settings
- **AuditLog**: Full audit trail of all changes
- **Activity/Journal**: Daily life tracking and journaling
- **Goal/Habit**: Personal development tracking
- **Music/Songwriting**: Song creation and management
- **Finance**: Budgeting, transactions, transfers, debts, savings goals
- **Relationships**: Complex relational models with proper cascading

### API Patterns

- **tRPC**: Type-safe procedures for backend APIs
- **REST**: Traditional HTTP endpoints for auth and file uploads
- **WebSocket**: Real-time communication support
- **Pagination**: Standardized pagination DTOs (`FilterDto`, `PaginationFilterDto`)
- **Response Format**: Consistent `ServerResponseDto` structure

### Configuration

- Environment-driven configuration via `config.env.ts`
- Secure environment variables in `config.secureEnv.ts`
- Database connection management with Prisma
- Rate limiting middleware

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) runtime installed
- PostgreSQL database running
- Environment variables configured (see `.env`)

### Installation

```bash
# Install dependencies
bun install

# Run Prisma migrations (or sync)
bun run postinstall  # or: prisma migrate deploy

# Start development server
bun run dev
```

### Development

```bash
# Development mode with hot reload
bun run dev

# Production build
bun build
```

### Adding New Modules/Endpoints

To add new API modules or endpoints to the backend, follow these patterns similar to the shadcn/ui component addition workflow:

#### Adding a new tRPC procedure

```bash
# 1. Create a new file under src/modules/{moduleName}/trpc/{procedureName}.ts
# 2. Define the procedure with proper input validation using Zod

import { procedure, router } from '@/trpc/server';
import { z } from 'zod';

export const example = router({
  hello: procedure
    .input(z.object({ name: z.string() }))
    .query(async ({ input }) => {
      return { message: `Hello, ${input.name}!` };
    }),
});
```

#### Adding a new REST endpoint

```bash
# 1. Create a controller under src/modules/{moduleName}/controller/{name}.ts
# 2. Define the route handlers using Hono

import { Hono } from 'hono';
import { db } from '@/db';

const router = new Hono();

router.post('/', async (c) => {
  const body = await c.req.json();
  const result = await db.expense.create({ data: body });
  return c.json(result);
});

router.get('/:id', async (c) => {
  const expense = await db.expense.findUnique({ where: { id: c.param('id') } });
  return c.json(expense);
});

export default router;
```

#### Registering the new module

Update `src/server/server.ts` to include the new routes or tRPC procedures:

```typescript
// Example for tRPC procedures
app.use(
  `${TRPC_PATH}/*`, // src/server/api.constants.ts
  createHonoTRPCHandler({
    router: {
      auth: authRouter,
      user: userRouter,
      // Add new module here: expense: expenseRouter,
    },
    // ...trpc options
  })
);

// Example for REST routes
app.route('/expenses', expenseRouter);
```

#### Adding Prisma schema changes (if needed)

```bash
# 1. Update prisma/schema.prisma with new model or fields
# 2. Run migrations
bun run postinstall
# or: prisma migrate add add_expense_model
#      prisma migrate deploy
```
```
## Environment Variables

See `.env` file at the root for required variables including:
- Database connection URL
- JWT secrets
- SMTP email configuration
- Redis configuration
- Server port

## API Documentation

The API is documented via tRPC's type-safe procedures. Key endpoints include:

- **Authentication**: Login, logout, refresh token, password reset
- **Users**: Profile management, settings
- **Activities**: Daily activities tracking
- **Journals**: Daily journal entries
- **Goals**: Personal development goals
- **Habits**: Habit tracking
- **Music**: Song creation and management
- **Finance**: Accounts, transactions, budgets, debts

## Project Conventions

- **tRPC**: All API procedures are type-safe with full TypeScript inference
- **Prisma**: Database operations use Prisma Client with explicit relations
- **Middleware**: Auth, rate limiting, and refresh token logic in `src/middleware/`
- **DTOs**: Standardized response format in `src/interfaces/interface.constants.ts`
- **Error Handling**: Graceful shutdown and error handling in `src/server/server.ts`

## License

Private project - myLifeOS
