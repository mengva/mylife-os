# mylife-os-web

## Overview

The **mylife-os-web** is the frontend web application for the myLifeOS personal life operating system, built with Next.js 16 and shadcn/ui. It provides a responsive, accessible, and modern user interface for interacting with the myLifeOS backend API.

This is a [Next.js](https://nextjs.org/) project bootstrapped with `create-next-app@16.4.6` and uses the [shadcn/ui](https://ui.shadcn.com/) component library.

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (v16.4.6)
- **Language**: TypeScript
- **UI Framework**: [shadcn/ui](https://ui.shadcn.com/)
- **Component Library**: @workspace/ui
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) (v4)
- **Authentication**: next-themes, lucide-react icons
- **Routing**: Next.js App Router
- **Internationalization**: next-i18next

## Directory Structure

Full rules: [`docs/FRONTEND-STRUCTURE.md`](../../docs/FRONTEND-STRUCTURE.md).

```text
app/                         # ROUTES ONLY (page.tsx renders a feature component)
├── (auth)/                  # login, login-otp, register, reset-password, verify-otp
├── (protected)/             # dashboard, daily-life, finance, personal-growth, reports, settings, user
├── layout.tsx, page.tsx, error.tsx, not-found.tsx

features/<module>/<feature>/ # components/, hooks/, <feature>.api|constants|types|utils.ts, index.ts
components/                  # common/, layout/, theme/, language/
lib/                         # trpc/, device/, api-url/, i18n/
config/                      # navigation.tsx, constants.ts
types/                       # common.types.ts
locales/<en|lo>/             # translation JSON, namespace = path
theme/                       # palettes.ts
hooks/                       # shadcn hooks alias
proxy.ts                     # locale + auth route protection
next.config.js               # Next.js configuration
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v20 or higher) installed
- [Bun](https://bun.sh/) (optional, for faster installs)

### Installation

```bash
# Install dependencies
bun install
# or: npm install

# Set up environment variables
cp .env.example .env  # if available

# Run development server
bun run dev
# or: npm run dev
```

### Development

```bash
# Development mode with hot reload
bun run dev

# Build for production
bun run build

# Start production server
bun run start

# Lint code
bun run lint

# Format code with Prettier
bun run format

# Type check
bun run typecheck
```

## Adding Components

To add new components using shadcn/ui, run the following command at the root of the `web` app:

```bash
pnpm dlx shadcn@latest add <component-name> -c apps/mylife-os-web
```

This will place the UI components in the `packages/ui/src/components` directory and automatically update the component imports.

### Example: Adding a Button component

```bash
pnpm dlx shadcn@latest add button -c apps/mylife-os-web
```

After adding, you can use the component:

```tsx
import { Button } from "@workspace/ui/components/button";

export default function Example() {
  return <Button>Click me</Button>;
}
```

## Using Components

To use the components in your app, import them from the `ui` package:

```tsx
import { Button } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
```

All components are exported from the `@workspace/ui` package and follow the shadcn/ui design system guidelines.

## Component Library

The `@workspace/ui` package contains the following component categories:

- **Buttons**: `Button`, `Badge`, `Toggle`
- **Inputs**: `Input`, `Select`, `Textarea`
- **Cards & Display**: `Card`, `Avatar`, `Badge`
- **Forms**: `Form`, `FormField`, `FormItem`
- **Navigation**: `Navigation`, `DropdownMenu`
- **Dialogs**: `Dialog`, `Sheet`, `Toast`
- **Data Display**: `Table`, `Progress`, `Separator`

## API Routes (tRPC)

The frontend integrates with the backend via tRPC. Type-safe API calls can be made:

```tsx
import { trpc } from '@/trpc/client';

// Example: Fetch user data
const { data, isLoading } = trpc.user.get.useQuery();

return isLoading ? <Loading /> : <div>{data.name}</div>;
```

## Environment Variables

See `.env` file at the root for required variables including:

- `NEXT_PUBLIC_APP_URL` - Application URL
- Other variables as needed for API connectivity

## Project Conventions

- **Component First**: All UI components go in `packages/ui/src/components`
- **Type Safety**: Full TypeScript support with Zod validation
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Accessibility**: Components follow WCAG accessibility guidelines
- **Testing**: Component tests and integration tests available

## License

Private project - myLifeOS