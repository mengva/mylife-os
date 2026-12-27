import trpc from "./client"

type ApiUtils = ReturnType<typeof trpc.useUtils>

/**
 * Loads everything again that a saved change can alter. The dashboard and the reports add up the
 * other modules, so they are always included: a page that refreshes only its own lists leaves old
 * numbers there. Only what is on the screen is loaded now, the rest when it is opened.
 */
export function createRefresh({ app }: { app: Pick<ApiUtils["app"], "dailyLife" | "dashboard" | "finance" | "personalGrowth" | "reports"> }) {
  const summaries = () => [app.dashboard.invalidate(), app.reports.invalidate()]
  return {
    dailyLife: async () => void (await Promise.all([app.dailyLife.invalidate(), ...summaries()])),
    finance: async () => void (await Promise.all([app.finance.invalidate(), ...summaries()])),
    personalGrowth: async () => void (await Promise.all([app.personalGrowth.invalidate(), ...summaries()])),
  }
}

/** `const { finance: onSuccess } = useRefresh()`, then `useMutation({ onSuccess })`. */
export const useRefresh = () => createRefresh(trpc.useUtils())
