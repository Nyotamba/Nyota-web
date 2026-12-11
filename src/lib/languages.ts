/** Every language the browser can name in English (ISO 639-1, plus a few West African languages), A to Z. */
// Names some browsers do not know.
const EXTRA_NAMES = ['Fon', 'Twi', 'Krio', 'Fula', 'Berber', 'Dioula', 'Mooré', 'Soninke', 'Kikuyu', 'Luo', 'Ewe', 'Ga'];
const EXTRA_CODES = ['fon', 'mos', 'dyu', 'kab', 'zgh', 'sus', 'men', 'tem', 'kri', 'snk', 'bas', 'ewo', 'luo', 'kln', 'guz', 'nus'];

function build(): string[] {
  try {
    const names = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' });
    const codes: string[] = [...EXTRA_CODES];
    for (let a = 97; a <= 122; a++) for (let b = 97; b <= 122; b++) codes.push(String.fromCharCode(a, b));
    const out = new Set<string>(EXTRA_NAMES);
    for (const c of codes) {
      const n = names.of(c);
      if (n && n.toLowerCase() !== c) out.add(n.charAt(0).toUpperCase() + n.slice(1));
    }
    return [...out].sort((x, y) => x.localeCompare(y, 'en'));
  } catch {
    return [...EXTRA_NAMES].sort();
  }
}

export const ALL_LANGUAGES: readonly string[] = build();
