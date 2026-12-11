import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { StudentShell } from './StudentShell';
import { AdminShell } from '../admin/AdminShell';
import { ReachCard } from '../../components/StudentInsights';
import { DropdownPicker } from '../../components/DropdownPicker';
import { ALL_LANGUAGES } from '../../lib/languages';
import { ALL_COUNTRIES } from '../../lib/countries';
import { Notice } from '../../components/Notice';
import { Check, FileIcon } from '../../components/icons';
import { db, type Candidate, type CandidateProfileInput, type Gender, type PositionType } from '../../lib/db';
import { useDbQuery } from '../../lib/useDb';
import { useProfileOptions } from '../../lib/useOptions';
import { useSettings } from '../../lib/useSettings';
import { companyAccessEnd, companyAccessOpen, formatAccessEnd } from '../../lib/access';
import { useSession } from '../../App';
import { formatDate, formatKb, isProfileComplete, isVisible } from '../../lib/candidate';
import {
  ANY_COUNTRY, CV_MAX_BYTES, POSITION_TYPES, SCHOOLS, STORY_MAX_CHARS,
  EXPERIENCE_YEARS,
} from '../../config/constants';

const toInput = (c: Candidate): CandidateProfileInput => ({
  firstName: c.firstName, lastName: c.lastName, school: c.school, programme: c.programme, graduationYear: c.graduationYear,
  linkedinUrl: c.linkedinUrl, functions: c.functions, sectors: c.sectors, regions: c.regions, countries: c.countries,
  languages: c.languages, positionType: c.positionType, availableFrom: c.availableFrom, story: c.story,
  jobTitle: c.jobTitle, employer: c.employer, yearsExperience: c.yearsExperience, pastSectors: c.pastSectors, workedCountries: c.workedCountries,
  gender: c.gender, nationalities: c.nationalities ?? '', showNationality: Boolean(c.showNationality),
});
const OTHER_SCHOOL = '__other__';
const splitList = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

export default function StudentProfile() {
  return <ProfileEditor id={useSession()!.candidateId!} />;
}

/** The profile form. admin: the club edits a student's profile (never consent, CV or gender: those stay the student's). */
export function ProfileEditor({ id, admin = false }: { id: string; admin?: boolean }) {
  const Shell = admin ? AdminShell : StudentShell;
  const { data: cand } = useDbQuery(() => db.getCandidate(id), [id]);
  const [form, setForm] = useState<CandidateProfileInput | null>(null);
  const [notice, setNotice] = useState<{ msg: string; tone: 'green' | 'danger' } | null>(null);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { data: schoolList = SCHOOLS as readonly string[] } = useDbQuery(() => db.listSchools());
  const { functions: FUNCTIONS, sectors: SECTORS, languages: LANGUAGES } = useProfileOptions();
  const S = useSettings();
  const accessEnd = companyAccessEnd(S);

  useEffect(() => {
    if (cand && !form) setForm(toInput(cand));
  }, [cand, form]);

  if (!cand || !form) return <Shell><p className="p-10 text-muted">Loading the profile…</p></Shell>;

  const set = <K extends keyof CandidateProfileInput>(k: K, v: CandidateProfileInput[K]) => setForm({ ...form, [k]: v });
  const dirty = JSON.stringify(form) !== JSON.stringify(toInput(cand));

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!admin && !form.nationalities.trim()) {
      setNotice({ msg: 'Add your nationality before saving.', tone: 'danger' });
      document.getElementById('p-nat')?.scrollIntoView({ block: 'center' });
      return;
    }
    try {
      await db.saveProfile(id, form);
      setNotice({ msg: 'Profile saved', tone: 'green' });
    } catch (err) {
      setNotice({ msg: `Could not save: ${(err as Error).message}`, tone: 'danger' });
    }
  };
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setNotice({ msg: 'Upload your CV as a PDF file.', tone: 'danger' });
      return;
    }
    if (f.size > CV_MAX_BYTES) {
      setNotice({ msg: 'This file is over 5 MB. Compress it and try again.', tone: 'danger' });
      return;
    }
    try {
      await db.setCv(id, f);
      setNotice({ msg: 'CV uploaded', tone: 'green' });
    } catch (err) {
      setNotice({ msg: `Upload failed: ${(err as Error).message}`, tone: 'danger' });
    }
  };
  const withdraw = async () => {
    await db.withdrawConsent(id);
    setConfirmWithdraw(false);
    setNotice({ msg: 'Consent withdrawn. Companies can no longer see your profile.', tone: 'green' });
  };

  return (
    <Shell>
      <div className="mx-auto grid max-w-page items-start gap-8 px-4 py-10 md:px-10 lg:grid-cols-12 lg:py-12 xl:px-20">
        <aside className="flex flex-col gap-5 lg:sticky lg:top-6 lg:col-span-4">
          {admin && <Link to={`/admin/review/${id}`} className="text-sm font-semibold no-underline">← Back to the profile</Link>}
          <h1 className="m-0 font-display text-[40px] font-normal tracking-display md:text-[44px]">{admin ? `Edit ${cand.firstName || 'profile'}` : 'My profile'}</h1>
          {admin && (
            <p className="m-0 rounded-xl bg-sand px-4 py-3 text-sm text-ink">
              Admin edit. Consent, CV and gender stay with the student and are not editable here.
            </p>
          )}
          <StatusCard c={cand} />
          {!admin && <ReachCard c={cand} />}
          <p className="m-0 text-sm leading-[1.55] text-muted">
            We never ask for ethnicity, religion, health, passport or immigration status. Please leave them out of your CV too.
          </p>
        </aside>

        <form onSubmit={save} className="flex min-w-0 flex-col gap-6 lg:col-span-8">
          <Fieldset legend="About you" className="grid gap-5 sm:grid-cols-2">
            <label className="label" htmlFor="p-first">First name<input id="p-first" className="field" required value={form.firstName} onChange={(e) => set('firstName', e.target.value)} /></label>
            <label className="label" htmlFor="p-last">Last name<input id="p-last" className="field" required value={form.lastName} onChange={(e) => set('lastName', e.target.value)} /></label>
            <div className="flex flex-col gap-2">
              <label className="label" htmlFor="p-school">School
                <select id="p-school" className="field"
                  value={schoolList.includes(form.school) ? form.school : OTHER_SCHOOL}
                  onChange={(e) => set('school', e.target.value === OTHER_SCHOOL ? '' : e.target.value)}>
                  {schoolList.map((s) => <option key={s}>{s}</option>)}
                  <option value={OTHER_SCHOOL}>Other (type it)</option>
                </select>
              </label>
              {!schoolList.includes(form.school) && (
                <input id="p-school-other" aria-label="School name" required className="field" placeholder="Your business school"
                  value={form.school} onChange={(e) => set('school', e.target.value)} />
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="label" htmlFor="p-prog">Programme<input id="p-prog" className="field" value={form.programme} onChange={(e) => set('programme', e.target.value)} /></label>
              <label className="label" htmlFor="p-grad">Graduation<input id="p-grad" className="field" type="number" min={2025} max={2032} value={form.graduationYear} onChange={(e) => set('graduationYear', Number(e.target.value))} /></label>
            </div>
            {!admin && <label className="label sm:col-span-2" htmlFor="p-gender">Gender <span className="font-normal text-muted">(optional)</span>
              <select id="p-gender" className="field" value={form.gender ?? ''}
                onChange={(e) => set('gender', (e.target.value || null) as Gender | null)}>
                <option value="">Not answered</option>
                {(['Woman', 'Man', 'Non-binary', 'Prefer not to say'] as Gender[]).map((g) => <option key={g}>{g}</option>)}
              </select>
              <span className="text-[13px] font-normal leading-snug text-muted">
                Used only for anonymous statistics on the talent pool. Companies never see it.
              </span>
            </label>}
            {!admin && (
              <div id="p-nat" className="flex flex-col gap-2.5 sm:col-span-2">
                <DropdownPicker label="Nationality" addLabel="Add a nationality (country)…" options={ALL_COUNTRIES}
                  value={splitList(form.nationalities)} onChange={(v) => set('nationalities', v.join(', '))} />
                <label htmlFor="p-show-nat" className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[15px]">
                  <input id="p-show-nat" type="checkbox" className="size-[20px] shrink-0 accent-ink" checked={Boolean(form.showNationality)}
                    onChange={(e) => set('showNationality', e.target.checked)} />
                  Show my nationality on my profile to companies
                </label>
                <span className="text-[13px] font-normal leading-snug text-muted">
                  Required. If you leave the box unticked, companies never see it and we use it only for anonymous statistics.
                  It is never used to filter profiles. We never ask for your passport or immigration status.
                </span>
              </div>
            )}
            <label className="label sm:col-span-2" htmlFor="p-li">LinkedIn URL<input id="p-li" className="field" type="url" placeholder="https://www.linkedin.com/in/…" value={form.linkedinUrl} onChange={(e) => set('linkedinUrl', e.target.value)} /></label>
          </Fieldset>

          <Fieldset legend="Your background" className="flex flex-col gap-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="label" htmlFor="p-job">Most recent role
                <input id="p-job" className="field" placeholder="Project manager" value={form.jobTitle} onChange={(e) => set('jobTitle', e.target.value)} />
              </label>
              <label className="label" htmlFor="p-employer">Employer
                <input id="p-employer" className="field" placeholder="Company name" value={form.employer} onChange={(e) => set('employer', e.target.value)} />
              </label>
              <label className="label" htmlFor="p-years">Years of work experience
                <select id="p-years" className="field" value={form.yearsExperience ?? ''}
                  onChange={(e) => set('yearsExperience', e.target.value === '' ? null : Number(e.target.value))}>
                  <option value="">Select</option>
                  {EXPERIENCE_YEARS.map((y) => <option key={y} value={y}>{y === 20 ? '20+' : y} {y === 1 ? 'year' : 'years'}</option>)}
                </select>
              </label>
              <label className="label" htmlFor="p-worked">Countries you have worked in
                <input id="p-worked" className="field" placeholder="Senegal, France" value={form.workedCountries} onChange={(e) => set('workedCountries', e.target.value)} />
              </label>
            </div>
            <DropdownPicker label="Sectors you have worked in" addLabel="Add a sector…" options={SECTORS} value={form.pastSectors} onChange={(v) => set('pastSectors', v)} />
            <p className="m-0 text-[13px] text-muted">Your professional background: what you have done, and where.</p>
          </Fieldset>

          <Fieldset legend="What you are looking for" className="flex flex-col gap-6">
            <DropdownPicker label="Target functions" addLabel="Add a function…" options={FUNCTIONS} value={form.functions} onChange={(v) => set('functions', v)} />
            <DropdownPicker label="Target sectors" addLabel="Add a sector…" options={SECTORS} value={form.sectors} onChange={(v) => set('sectors', v)} />
            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex flex-col gap-2">
                <label className="label" htmlFor="p-countries">Target countries
                  <input id="p-countries" className="field disabled:bg-offwhite disabled:text-muted" placeholder="Senegal, Kenya"
                    disabled={form.countries === ANY_COUNTRY}
                    value={form.countries === ANY_COUNTRY ? '' : form.countries} onChange={(e) => set('countries', e.target.value)} />
                </label>
                <label htmlFor="p-any-country" className="flex min-h-[44px] items-center gap-2 text-sm">
                  <input id="p-any-country" type="checkbox" className="size-[18px] accent-ink" checked={form.countries === ANY_COUNTRY}
                    onChange={(e) => set('countries', e.target.checked ? ANY_COUNTRY : '')} />
                  No preference: open to any country
                </label>
              </div>
              <label className="label" htmlFor="p-type">Position type
                <select id="p-type" className="field" value={form.positionType} onChange={(e) => set('positionType', e.target.value as PositionType)}>
                  {POSITION_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className="label" htmlFor="p-avail">Available from<input id="p-avail" className="field" type="month" value={form.availableFrom} onChange={(e) => set('availableFrom', e.target.value)} /></label>
            </div>
            <DropdownPicker label="Languages" addLabel="Add a language…" common={LANGUAGES} options={ALL_LANGUAGES}
              value={form.languages} onChange={(v) => set('languages', v)} />
          </Fieldset>

          <Fieldset legend="About and CV" className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="label" htmlFor="p-story">About
                <textarea id="p-story" rows={5} maxLength={STORY_MAX_CHARS} className="field resize-y leading-[1.55]" value={form.story} onChange={(e) => set('story', e.target.value)} />
              </label>
              <div className="text-right text-[13px] tabular-nums text-muted">{form.story.length} / {STORY_MAX_CHARS.toLocaleString('en')} characters</div>
            </div>
            <input ref={fileRef} id="p-cv" type="file" accept="application/pdf,.pdf" className="sr-only" onChange={onFile} />
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line-strong px-5 py-4">
              <FileIcon size={28} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                {cand.cv ? (
                  <><span className="truncate text-[15px] font-bold">{cand.cv.name}</span><span className="text-[13px] text-muted">{formatKb(cand.cv.sizeBytes)} · PDF only, 5 MB maximum</span></>
                ) : (
                  <><span className="text-[15px] font-bold text-danger">No CV yet</span><span className="text-[13px] text-muted">PDF only, 5 MB maximum</span></>
                )}
              </div>
              {!admin && <button type="button" className="btn-small" onClick={() => fileRef.current?.click()}>{cand.cv ? 'Replace' : 'Upload CV'}</button>}
              {!admin && cand.cv && <button type="button" className="btn-small text-danger hover:text-danger" onClick={() => db.setCv(id, null)}>Remove</button>}
            </div>
          </Fieldset>

          {!admin && <fieldset className="m-0 flex flex-col gap-4 rounded-[18px] border-2 border-ink bg-surface p-6 md:p-8">
            <legend className="px-2 text-xl font-bold">Consent</legend>
            <p className="m-0 text-[15px] leading-relaxed text-muted">{S.consent_text}</p>
            <div className="flex flex-col gap-1 rounded-xl bg-offwhite p-4 text-sm leading-relaxed">
              <strong className="text-ink">Who receives your data</strong>
              <span className="text-muted">
                {S.data_sharing_students}
                {accessEnd && (companyAccessOpen(S)
                  ? ` Companies can see your profile and CV until ${formatAccessEnd(accessEnd)}, then lose access.`
                  : ` Companies lost access to profiles and CVs on ${formatAccessEnd(accessEnd)}.`)}{' '}
                <Link to="/privacy" className="font-semibold">Read the privacy notice</Link>.
              </span>
            </div>
            <label htmlFor="p-consent" className="flex cursor-pointer items-start gap-3 text-[15px] font-semibold leading-normal">
              <input id="p-consent" type="checkbox" className="m-0 size-[22px] shrink-0 accent-ink"
                checked={Boolean(cand.consent)}
                onChange={(e) => (e.target.checked ? db.giveConsent(id, S.consent_version) : setConfirmWithdraw(true))} />
              I agree to share my profile and CV with the companies invited to the {S.forum_name} {S.forum_year}.
            </label>
            {cand.consent && !confirmWithdraw && (
              <div className="text-[13px] text-muted">
                Consent {cand.consent.version} given on {formatDate(cand.consent.givenAt)} ·{' '}
                <button type="button" className="font-semibold text-accent underline hover:text-accent-hover" onClick={() => setConfirmWithdraw(true)}>Withdraw consent</button>
              </div>
            )}
            {confirmWithdraw && (
              <div role="alert" className="flex flex-col gap-3 rounded-xl bg-offwhite p-4 text-sm">
                <p className="m-0 leading-relaxed">Withdrawing hides your profile from every company straight away. If you consent again, your club will verify your profile again.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-small border-danger text-danger hover:border-danger hover:text-danger" onClick={withdraw}>Withdraw consent</button>
                  <button type="button" className="btn-small" onClick={() => setConfirmWithdraw(false)}>Keep sharing</button>
                </div>
              </div>
            )}
            {!cand.consent && <div className="text-[13px] text-muted">Version {S.consent_version}. You can withdraw at any time.</div>}
          </fieldset>}

          <div className="flex flex-wrap items-center justify-end gap-3">
            {dirty && <span className="mr-auto text-sm text-muted">You have unsaved changes.</span>}
            {!admin && <Link to="/student/preview" className="btn-secondary text-base">Preview</Link>}
            <button type="submit" className="btn-primary text-base" disabled={!dirty}>Save profile</button>
          </div>
        </form>
      </div>
      <Notice message={notice?.msg ?? null} tone={notice?.tone} onDone={() => setNotice(null)} />
    </Shell>
  );
}

function Fieldset({ legend, className, children }: { legend: string; className: string; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 min-w-0 rounded-[18px] border border-line bg-surface p-6 md:p-8">
      <legend className="px-2 text-xl font-bold">{legend}</legend>
      <div className={className}>{children}</div>
    </fieldset>
  );
}

function StatusCard({ c }: { c: Candidate }) {
  const steps = [
    { label: 'Profile complete', done: isProfileComplete(c) },
    { label: 'Consent given', done: Boolean(c.consent) },
    { label: 'Verified by your club', done: Boolean(c.verifiedAt) },
    { label: 'Visible to companies', done: isVisible(c) },
  ];
  const current = steps.findIndex((s) => !s.done);
  const [title, desc] =
    current === -1 ? ['Visible to companies', 'Invited companies can now see your profile.']
    : current === 0 ? ['Profile incomplete', 'Fill in your targets and upload your CV.']
    : current === 1 ? ['Not shared yet', 'Give your consent below to share your profile.']
    : ['Waiting for verification', 'Companies will see your profile once your club has verified it.'];

  return (
    <div className="card flex flex-col gap-5 p-7">
      <div className="flex flex-col gap-1.5">
        <div className="overline">Visibility</div>
        <div className="text-xl font-bold">{title}</div>
        <div className="text-sm leading-normal text-muted">{desc}</div>
      </div>
      <ol className="m-0 flex list-none flex-col gap-3.5 p-0 text-[15px]">
        {steps.map((s, i) => (
          <li key={s.label} className={`flex items-center gap-3 ${!s.done && i !== current ? 'text-muted' : ''}`}>
            {s.done ? (
              <span className="flex size-[26px] items-center justify-center rounded-full bg-green text-white"><Check size={14} /></span>
            ) : i === current ? (
              <span className="size-[26px] rounded-full border-2 border-dashed border-accent" />
            ) : (
              <span className="size-[26px] rounded-full border-2 border-line-strong" />
            )}
            <span className={i === current ? 'font-bold' : ''}>{s.label}</span>
            <span className="sr-only">{s.done ? '(done)' : i === current ? '(current step)' : '(to do)'}</span>
          </li>
        ))}
      </ol>
      <Link to="/student/preview" className="btn rounded-xl border border-line-strong text-[15px] text-ink hover:border-ink hover:text-ink">Preview as a company</Link>
    </div>
  );
}
