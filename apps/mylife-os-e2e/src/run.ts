/** Runs a program with exactly this environment and ends with its exit code. */
export async function run(command: string[], cwd: string, env: Record<string, string>): Promise<number> {
  const child = Bun.spawn(command, { cwd, env, stdin: "ignore", stdout: "inherit", stderr: "inherit" })
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal))
  return child.exited
}
