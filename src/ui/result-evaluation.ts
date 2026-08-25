import { t, type Locale } from '../i18n';

export function resultEvaluation(stars: number, locale: Locale = 'en'): string {
  if (stars >= 3) return t(locale, 'rating.perfect');
  if (stars === 2) return t(locale, 'rating.excellent');
  return stars === 1 ? t(locale, 'rating.great') : '';
}
