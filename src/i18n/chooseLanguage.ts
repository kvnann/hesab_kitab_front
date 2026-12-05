export function chooseLanguage<L extends string>({
  stored,
  system,
  lastSeenSystem,
  fallback,
}: {
  stored: L | null;
  system: L | null;
  lastSeenSystem: L | null;
  fallback: L;
}): L {
  const changedInSettings = system !== null && lastSeenSystem !== null && system !== lastSeenSystem;
  if (changedInSettings) return system;
  return stored ?? fallback;
}
