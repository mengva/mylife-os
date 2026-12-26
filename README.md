# myLifeOS

A personal life operating system that integrates a backend API server with a modern frontend web application.

## Overview

myLifeOS is a full-stack application consisting of:

- **mylife-os-server**: Backend API server built with Hono, tRPC, and Prisma
- **mylife-os-web**: Frontend web application built with Next.js and shadcn/ui

## Packages

- `apps/mylife-os-server` - Backend API server
- `apps/mylife-os-web` - Frontend web application
- `apps/mylife-os-e2e` - End-to-end tests (`bun run e2e`)
- `packages/ui` - UI component library using shadcn/ui

## Backend API (mylife-os-server)

The backend API provides type-safe endpoints via tRPC and REST. Key features include:

- **Authentication**: Login, logout, refresh token, OTP verification
- **User Management**: Profile management, settings
- **Database Models**: extensive Prisma schema for activities, journals, goals, habits, music, finance, and more
- **API Patterns**: tRPC type-safe procedures, REST endpoints, WebSocket support, pagination

## Getting Started

Please refer to the individual README files in each package for detailed setup instructions.

## License

Private project - myLifeOS
