import type { RouterOutputs } from "@/lib/trpc/types"

// Type inferred from the tRPC router outputs (single source of truth: the backend).
export type SongFolder = RouterOutputs["app"]["music"]["folders"]["list"][number]
