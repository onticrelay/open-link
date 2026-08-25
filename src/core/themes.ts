export interface ThemeChoice { readonly id: string; }

export function chooseTheme<T extends ThemeChoice>(themes: readonly T[], previousThemeId: T['id'] | null, random: () => number = Math.random): T {
  const candidates = previousThemeId ? themes.filter((theme) => theme.id !== previousThemeId) : themes;
  if (candidates.length === 0) throw new Error('At least one theme must be registered');
  return candidates[Math.floor(random() * candidates.length)]!;
}
