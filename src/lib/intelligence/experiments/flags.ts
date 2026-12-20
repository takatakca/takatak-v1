// Intelligence OS feature gate. Default OFF: the experiments manager stays
// hidden (404) unless the owner sets TAKATAK_EXPERIMENTS_MANAGER=on after the
// P1a production migration is approved and applied. Signed: Taktak
export function experimentsManagerEnabled(env: Readonly<Record<string, string | undefined>> = process.env): boolean {
  return env.TAKATAK_EXPERIMENTS_MANAGER === "on";
}
