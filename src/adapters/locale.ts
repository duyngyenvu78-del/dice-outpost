export function countryHint(): string | null {
  const language = typeof navigator === 'undefined' ? '' : navigator.language;
  return language.split('-')[1]?.toUpperCase() ?? null;
}
