import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CompanyShell } from './CompanyShell';
import { CandidateTable } from '../../components/CandidateTable';
import { ChipGroup } from '../../components/Chip';
import { Search, Filter, Close } from '../../components/icons';
import { db, type CandidateFilters } from '../../lib/db';
import { useDbQuery } from '../../lib/useDb';
import { useSession } from '../../App';
import { applyFilters, emptyFilters } from '../../lib/candidate';
import { PAGE_SIZE } from '../../config/constants';
import { useProfileOptions } from '../../lib/useOptions';
import { parseCountries } from '../../components/TalentPool';
import { useSettings } from '../../lib/useSettings';
import { companyAccessEnd, companyAccessOpen, formatAccessEnd } from '../../lib/access';

export default function CompanyCandidates() {
  const companyId = useSession()!.companyId!;
  const S = useSettings();
  const accessEnd = companyAccessEnd(S);
  const accessOpen = companyAccessOpen(S);
  const { data: all } = useDbQuery(() => db.listVisibleCandidates());
  const { data: shortlist = [] } = useDbQuery(() => db.listShortlist(companyId), [companyId]);
  const { functions: FUNCTIONS, sectors: SECTORS, languages: LANGUAGES } = useProfileOptions();
  const [params, setParams] = useSearchParams();
  type View = 'all' | 'interested' | 'shortlist';
  const view: View = params.get('view') === 'shortlist' ? 'shortlist' : params.get('view') === 'interested' ? 'interested' : 'all';
  const starred = view === 'shortlist';
  const setView = (v: View) => { setParams(v === 'all' ? {} : { view: v }, { replace: true }); setPage(1); };
  // Who showed interest in which of our openings (verified profiles only).
  const { data: interest = new Map<string, string[]>() } = useDbQuery(async () => {
    const mine = (await db.listOpenings()).filter((o) => o.isMine);
    const m = new Map<string, string[]>();
    for (const o of mine) for (const p of await db.listOpeningInterest(o.id)) m.set(p.candidateId, [...(m.get(p.candidateId) ?? []), o.title]);
    return m;
  });
  const [f, setF] = useState<CandidateFilters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const COUNTRIES = useMemo(() => [...new Set((all ?? []).flatMap((c) => [...parseCountries(c.countries), ...parseCountries(c.workedCountries)]))].sort(), [all]);
  // Students can type their own sector or language, so the filters also offer what is in the profiles.
  const withProfiles = (list: readonly string[], pick: (c: NonNullable<typeof all>[number]) => string[]) =>
    [...new Set([...list, ...(all ?? []).flatMap(pick)])].sort((x, y) => x.localeCompare(y, 'en'));
  const SECTOR_OPTS = useMemo(() => withProfiles(SECTORS, (c) => c.sectors), [SECTORS, all]); // eslint-disable-line react-hooks/exhaustive-deps
  const LANGUAGE_OPTS = useMemo(() => withProfiles(LANGUAGES, (c) => c.languages), [LANGUAGES, all]); // eslint-disable-line react-hooks/exhaustive-deps
  const update = (patch: Partial<CandidateFilters>) => { setF({ ...f, ...patch }); setPage(1); };
  const pool = useMemo(() => (all ?? []).filter((c) =>
    view === 'shortlist' ? shortlist.includes(c.id) : view === 'interested' ? interest.has(c.id) : true), [all, shortlist, interest, view]);
  const rows = useMemo(() => applyFilters(pool, f), [pool, f]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const activeCount = f.functions.length + (f.minYears ? 1 : 0) + [f.search, f.sector, f.language, f.country, f.availableBy].filter(Boolean).length + (f.positionType !== 'Any' ? 1 : 0);
  // Insights: what companies search for, and whether they find it. The free-text search itself is never stored.
  const structured = f.functions.length + (f.minYears ? 1 : 0) + [f.sector, f.language, f.country, f.availableBy].filter(Boolean).length + (f.positionType !== 'Any' ? 1 : 0);
  useEffect(() => {
    if (!all || structured === 0) return;
    const t = setTimeout(() => db.logEvent('filter_search', null, {
      functions: f.functions, sector: f.sector || null, language: f.language || null, country: f.country || null, minYears: f.minYears || null,
      positionType: f.positionType, availableBy: f.availableBy || null, results: rows.length,
    }), 2500);
    return () => clearTimeout(t);
  }, [f.functions, f.sector, f.language, f.country, f.minYears, f.positionType, f.availableBy, structured, rows.length, all]);

  return (
    <CompanyShell>
      <div className="flex flex-col xl:min-h-screen xl:flex-row">
        <aside aria-label="Filters" className={`${showFilters ? 'flex' : 'hidden'} shrink-0 flex-col gap-6 border-b border-line bg-surface px-4 py-8 sm:px-7 xl:flex xl:w-[320px] xl:border-b-0 xl:border-r`}>
          <div className="flex items-center justify-between xl:hidden">
            <span className="text-lg font-bold">Filters</span>
            <button type="button" className="btn-small" aria-label="Hide filters" onClick={() => setShowFilters(false)}><Close /></button>
          </div>
          <label className="label" htmlFor="f-search">Search
            <span className="flex items-center gap-2.5 rounded-field border border-line-strong px-3.5 focus-within:border-ink">
              <Search className="text-muted" />
              <input id="f-search" type="search" placeholder="Name, school, keyword" value={f.search} onChange={(e) => update({ search: e.target.value })}
                className="min-h-[44px] min-w-0 flex-1 border-none bg-transparent text-[15px] font-normal outline-none" />
            </span>
          </label>
          <ChipGroup size="sm" label="Function" options={FUNCTIONS} value={f.functions} onChange={(v) => update({ functions: v })} />
          <div role="group" aria-label="Work experience" className="flex flex-col gap-2.5">
            <div className="text-sm font-semibold">Work experience</div>
            <div className="grid grid-cols-4 overflow-hidden rounded-field border border-line-strong">
              {([[0, 'Any'], [3, '3+'], [5, '5+'], [8, '8+']] as const).map(([y, label]) => (
                <button key={y} type="button" aria-pressed={f.minYears === y} onClick={() => update({ minYears: y })}
                  className={`min-h-[44px] text-[13px] font-semibold ${f.minYears === y ? 'bg-ink text-offwhite' : 'bg-surface text-ink hover:bg-offwhite'}`}>{label}</button>
              ))}
            </div>
          </div>
          <label className="label" htmlFor="f-sector">Sector
            <select id="f-sector" className="field text-[15px]" value={f.sector} onChange={(e) => update({ sector: e.target.value })}>
              <option value="">Any sector</option>{SECTOR_OPTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="label" htmlFor="f-lang">Language
            <select id="f-lang" className="field text-[15px]" value={f.language} onChange={(e) => update({ language: e.target.value })}>
              <option value="">Any language</option>{LANGUAGE_OPTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="label" htmlFor="f-country">Country
            <select id="f-country" className="field text-[15px]" value={f.country} onChange={(e) => update({ country: e.target.value })}>
              <option value="">Any country</option>{COUNTRIES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <div role="group" aria-label="Position type" className="flex flex-col gap-2.5">
            <div className="text-sm font-semibold">Position type</div>
            <div className="grid grid-cols-3 overflow-hidden rounded-field border border-line-strong">
              {(['Internship', 'Full-time', 'Any'] as const).map((t) => (
                <button key={t} type="button" aria-pressed={f.positionType === t} onClick={() => update({ positionType: t })}
                  className={`min-h-[44px] text-[13px] font-semibold ${f.positionType === t ? 'bg-ink text-offwhite' : 'bg-surface text-ink hover:bg-offwhite'}`}>{t}</button>
              ))}
            </div>
          </div>
          <label className="label" htmlFor="f-avail">Available by
            <input id="f-avail" type="month" className="field text-[15px]" value={f.availableBy} onChange={(e) => update({ availableBy: e.target.value })} />
          </label>
          <button type="button" className="btn-small mt-auto" onClick={() => { setF(emptyFilters); setPage(1); }}>Clear all filters</button>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-5 px-4 py-9 md:px-10">
          {accessEnd && (
            <p role="status" className={`m-0 rounded-field px-4 py-3 text-sm ${accessOpen ? 'bg-sand text-ink' : 'bg-sand font-semibold text-danger'}`}>
              {accessOpen
                ? `You can see candidate profiles and CVs until ${formatAccessEnd(accessEnd)}.`
                : `Access to candidate profiles and CVs ended on ${formatAccessEnd(accessEnd)}, ${S.company_access_months} months after the fair.`}
            </p>
          )}
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-1 flex-col gap-1">
              <h1 className="m-0 font-display text-[40px] font-normal tracking-display">{view === 'shortlist' ? 'Shortlist' : view === 'interested' ? 'Interested in your roles' : 'Candidates'}</h1>
              <div className="text-[15px] text-muted" aria-live="polite">
                {starred ? 'Shared with everyone on your company’s team. ' : view === 'interested' ? 'Students who clicked “I’m interested” on one of your openings. ' : ''}
                Showing {visible.length} of {rows.length} {starred ? 'shortlisted' : view === 'interested' ? 'interested' : 'verified'} profiles{rows.length !== pool.length ? ` (${pool.length} in total)` : ''}
              </div>
            </div>
            <div role="group" aria-label="Show" className="grid grid-cols-3 overflow-hidden rounded-field border border-line-strong">
              {([['all', `All · ${all?.length ?? 0}`], ['interested', `Interested · ${interest.size}`], ['shortlist', `★ Shortlist · ${shortlist.length}`]] as const).map(([v, label]) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
                  className={`min-h-[44px] px-3 text-sm font-semibold ${view === v ? 'bg-ink text-offwhite' : 'bg-surface text-ink hover:bg-offwhite'}`}>
                  {label}
                </button>
              ))}
            </div>
            <button type="button" className="btn-small xl:hidden" aria-expanded={showFilters} onClick={() => setShowFilters((s) => !s)}>
              <Filter />Filters{activeCount ? ` · ${activeCount}` : ''}
            </button>
            <label htmlFor="f-sort" className="flex items-center gap-2 text-sm font-semibold">Sort
              <select id="f-sort" className="min-h-[44px] rounded-field border border-line-strong bg-surface px-3 text-sm font-normal" value={f.sort} onChange={(e) => update({ sort: e.target.value as CandidateFilters['sort'] })}>
                <option value="updated">Recently updated</option><option value="graduation">Graduation year</option><option value="availability">Availability</option>
              </select>
            </label>
          </div>

          {!all ? <p className="text-muted">Loading candidates…</p>
            : view !== 'all' && pool.length === 0 ? (
              <div className="card flex flex-col items-start gap-3 p-7">
                <p className="m-0 text-base text-muted">
                  {starred ? 'Your shortlist is empty. Use the star on a candidate to add them here.'
                    : 'No verified student has shown interest in your openings yet. Post roles in “Openings” to attract them.'}
                </p>
                <button type="button" className="btn-primary" onClick={() => setView('all')}>Browse all candidates</button>
              </div>
            ) : <CandidateTable rows={visible} shortlisted={shortlist} onToggle={(id) => db.toggleShortlist(companyId, id)}
                notes={view === 'all' ? undefined : Object.fromEntries([...interest].map(([id, t]) => [id, `Interested in: ${t.join(', ')}`]))} />}

          <nav aria-label="Pagination" className="flex items-center justify-between text-sm text-muted">
            <span>Page {current} of {pages}</span>
            <span className="flex gap-2">
              <button type="button" className="btn-small disabled:border-line disabled:text-[#7F948E]" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</button>
              <button type="button" className="btn-small disabled:border-line disabled:text-[#7F948E]" disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</button>
            </span>
          </nav>
        </div>
      </div>
    </CompanyShell>
  );
}
