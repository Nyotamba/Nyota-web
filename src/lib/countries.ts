/** Every country and territory the browser can name in English, A to Z (for the nationality dropdown). */
// Region codes that are not countries: EU, UN, eurozone, pseudo-locales, unknown, and a few small special areas.
const NOT_COUNTRIES = new Set(['EU', 'UN', 'EZ', 'QO', 'XA', 'XB', 'ZZ', 'AC', 'IC', 'EA', 'DG', 'CP', 'TA', 'CQ']);

function build(): string[] {
  try {
    const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
    const out = new Set<string>();
    for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      if (NOT_COUNTRIES.has(code)) continue;
      const n = names.of(code);
      if (n && n !== code) out.add(n);
    }
    return [...out].sort((x, y) => x.localeCompare(y, 'en'));
  } catch {
    return [];
  }
}

export const ALL_COUNTRIES: readonly string[] = build();
