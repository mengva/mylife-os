import { createTRPCReact } from '@trpc/react-query';
import type { AppRouter } from '../../../mylife-os-server/src/server/trpc/trpc.router';

const trpc: ReturnType<typeof createTRPCReact<AppRouter>> = createTRPCReact<AppRouter>();

export default trpc;