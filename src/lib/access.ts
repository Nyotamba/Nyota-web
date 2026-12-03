import type { SiteSettings } from './db';

/**
 * Last day companies can see candidate profiles and CVs: the last day of the fair plus N months.
 * Null while owners have not set the fair's last day (no limit). The database applies the same rule (company_access_open).
 */
export function companyAccessEnd(s: Pick<SiteSettings, 'fair_end_date' | 'company_access_months'>): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.fair_end_date.trim());
  if (!m) return null;
  const months = /^\d{1,2}$/.test(s.company_access_months.trim()) ? Number(s.company_access_months) : 3;
  const month = Number(m[2]) - 1 + months;
  // Like Postgres: 30 November + 3 months = 28 February, not 2 March.
  const lastDay = new Date(Date.UTC(Number(m[1]), month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(Number(m[1]), month, Math.min(Number(m[3]), lastDay)));
}

export function companyAccessOpen(s: Pick<SiteSettings, 'fair_end_date' | 'company_access_months'>, today = new Date()): boolean {
  const end = companyAccessEnd(s);
  if (!end) return true;
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return t <= end.getTime();
}

export function formatAccessEnd(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
