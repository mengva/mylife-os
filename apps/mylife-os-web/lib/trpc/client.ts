import { createTRPCReact } from '@trpc/react-query';
import type { AppRouter } from './types';

const trpc: ReturnType<typeof createTRPCReact<AppRouter>> = createTRPCReact<AppRouter>();

export default trpc;