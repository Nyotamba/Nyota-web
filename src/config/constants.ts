// Values still to be confirmed by the club. Keep the brackets until the real value
// is decided — never invent a date, venue or legal text here.
// Source: IESE Africa Business Club brand book v1.0, section 11 (event playbook) and appendix A.
export const FORUM_NAME = 'Nyota Africa Career Fair';
export const FORUM_DATE = '16–19 February 2027';
export const FORUM_VENUE = 'Online';
export const FORUM_YEAR = '2027';
/** Who organises a session that no company runs. */
export const ORGANISER_NAME = 'Nyota';
export const NYOTA_LINKEDIN = 'https://www.linkedin.com/company/nyota-mba';
export const CLUB_EMAIL = 'contact@nyota.mba';
// 2027 calendar, shown on the homepage and the company registration form.
export const COMPANY_DEADLINE = '15 January 2027';
export const PROFILES_OPEN = 'mid-January';
export const EDITION_2026: [string, string][] = [
  ['250', 'MBA professionals'], ['12', 'business schools'], ['16', 'employers'], ['920', 'session registrations'],
];
/**
 * Employers of the 2026 edition, shown on the homepage. Add one only once it has agreed to appear, with its official logo:
 * The World Bank Group, McKinsey Africa, BCG, Visa, African Development Bank Group, British International Investment,
 * AXIAN Group, CMA CGM, Sanofi, Mohinani Group, Big5 Search, Sucafina, Nepal Energies, Moneda Invest, JESA, 234 Finance.
 */
export const PAST_EMPLOYERS: { name: string; logoUrl: string | null }[] = [];
/** Shown until the list loads; the real list is Settings > Lists > Schools > "Show on homepage". */
export const ORGANISING_SCHOOLS = ['IESE Business School', 'Esade Business School', 'HEC Paris', 'INSEAD'];
/** IESE always comes first, then alphabetical order. */
export function orderSchools<T extends { name: string }>(list: T[]) {
  const rank = (n: string) => (n.startsWith('IESE') ? 0 : 1);
  return [...list].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
}
/** "IESE, Esade, HEC Paris and INSEAD": the organising schools in a sentence. Names that need "Business School" keep it. */
export function schoolList(names: string[]) {
  const short = orderSchools((names.length ? names : ORGANISING_SCHOOLS).map((name) => ({ name }))).map((s) => s.name.replace(/^(IESE|Esade|IE|IMD) Business School$/, '$1'));
  return short.length === 1 ? short[0] : `${short.slice(0, -1).join(', ')} and ${short[short.length - 1]}`;
}
export const CONSENT_VERSION = 'v2';
export const CONSENT_TEXT =
  'Nyota, an association of MBA students in Europe, runs the Nyota Africa Career Fair. With your consent, we show your profile and your CV to the companies taking part in the fair, so they can contact you about jobs and internships in or linked to Africa. Companies see your profile only once your club has verified it, and only until a few months after the fair. Your gender is never shown to companies, and your nationality only if you choose to show it. We keep your profile after the fair so you can take part in future editions. You can withdraw your consent at any time on this page: companies stop seeing your profile straight away. You can also ask us to see, correct or delete your data by writing to contact@nyota.mba, and you can complain to your data protection authority.';

export const CV_MAX_BYTES = 5 * 1024 * 1024;
export const CV_LINK_TTL_SECONDS = 300;
export const STORY_MAX_CHARS = 1000;
export const PAGE_SIZE = 6;

// Closed lists used by the profile form and the company filters.
// Built-in lists, used until the admin lists exist and in the demo. Live lists: Admin → Lists (migration 032 seeds them).
export const FUNCTIONS = [
  'Strategy', 'Business development', 'Finance', 'Investment', 'Operations', 'Product', 'Marketing', 'Consulting',
  'General management', 'Corporate finance', 'Investment banking', 'Private equity', 'Venture capital', 'Asset management', 'Sales',
  'Supply chain & logistics', 'Human resources', 'Technology & data', 'Project management', 'Entrepreneurship',
  'Impact & sustainability', 'Public policy & development',
] as const;
export const SECTORS = [
  'Energy', 'Infrastructure', 'Financial services', 'Consumer goods', 'Healthcare', 'Agriculture',
  'Banking', 'Private equity & venture capital', 'Insurance', 'Fintech', 'Consulting', 'Technology', 'Telecoms', 'Mining & metals',
  'Oil & gas', 'Real estate & construction', 'Manufacturing & industry', 'Logistics & transport', 'Retail & e-commerce',
  'Media & entertainment', 'Education', 'Pharmaceuticals & life sciences', 'Hospitality & tourism', 'Public sector',
  'Development finance & NGOs',
] as const;
export const REGIONS = ['North', 'West', 'Central', 'East', 'Southern'] as const;
export const LANGUAGES = ['English', 'French', 'Portuguese', 'Arabic', 'Spanish', 'Swahili'] as const;
// Students can also type a school that is not listed ("Other").
export const SCHOOLS = [
  'IESE Business School', 'INSEAD', 'HEC Paris', 'London Business School', 'Esade Business School', 'IE Business School',
  'Oxford Saïd Business School', 'Cambridge Judge Business School', 'SDA Bocconi', 'ESSEC Business School', 'ESCP Business School',
  'IMD Business School', 'Imperial College Business School', 'Rotterdam School of Management', 'University of St. Gallen', 'WHU – Otto Beisheim',
  'Mannheim Business School', 'Warwick Business School', 'Vlerick Business School', 'EDHEC Business School',
] as const;
/** Stored in "Target countries" when a student has no preference. */
export const ANY_COUNTRY = 'Open to any country';
export const BUILTIN_OPTIONS = {
  function: FUNCTIONS as readonly string[],
  sector: SECTORS as readonly string[],
  language: LANGUAGES as readonly string[],
};
export const EXPERIENCE_YEARS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20] as const;
export const POSITION_TYPES = ['Full-time', 'Internship', 'Both'] as const;

export const SCHOOL_SHORT: Record<string, string> = {
  'IESE Business School': 'IESE',
  'London Business School': 'LBS',
  'IE Business School': 'IE',
};
