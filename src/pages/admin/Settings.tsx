import { useEffect, useState, type FormEvent, Fragment } from 'react';
import { AdminShell } from './AdminShell';
import { Notice } from '../../components/Notice';
import { db, type SiteSettings } from '../../lib/db';
import { useSettingsQuery } from '../../lib/useSettings';
import { companyAccessEnd, companyAccessOpen, formatAccessEnd } from '../../lib/access';

const FIELDS: { key: keyof SiteSettings; label: string; help?: string; long?: boolean }[] = [
  { key: 'forum_name', label: 'Fair name' },
  { key: 'forum_date', label: 'Dates', help: 'Shown as written, e.g. 16–17 February 2027.' },
  { key: 'forum_venue', label: 'Venue', help: 'e.g. Online, or Room | Campus | City.' },
  { key: 'forum_year', label: 'Year' },
  { key: 'club_email', label: 'Contact email' },
  { key: 'instagram_url', label: 'Instagram link', help: 'Nyota’s own account. Leave empty to hide it from the footer.' },
  { key: 'hero_title', label: 'Homepage headline', help: 'The last two words are highlighted in orange.' },
  { key: 'hero_text', label: 'Homepage introduction', long: true, help: '{schools} is replaced by the organising schools (Lists > Schools > Show on homepage).' },
];

/** Owners only: fair details, homepage texts and the consent text students accept. */
export default function OwnerSettings({ embedded = false }: { embedded?: boolean }) {
  const Wrap = embedded ? Fragment : AdminShell;
  const { settings: current, loaded: ready } = useSettingsQuery();
  const [form, setForm] = useState<SiteSettings>(current);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState<{ msg: string; tone?: 'green' | 'danger' } | null>(null);
  const consentChanged = loaded && (form.consent_text !== current.consent_text);
  const versionBumped = form.consent_version !== current.consent_version;
  const accessEnd = companyAccessEnd(form);

  useEffect(() => {
    if (!loaded && ready) {
      setForm(current);
      setLoaded(true);
    }
  }, [current, loaded, ready]);

  const set = (k: keyof SiteSettings, v: string) => setForm({ ...form, [k]: v });
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{1,2}$/.test(form.company_access_months.trim()) || Number(form.company_access_months) < 1) {
      setNotice({ msg: 'Months of access after the fair: enter a whole number between 1 and 24.', tone: 'danger' });
      return;
    }
    if (consentChanged && !versionBumped) {
      setNotice({ msg: 'You changed the consent text: give it a new version (e.g. v2) so each student’s consent stays traceable.', tone: 'danger' });
      return;
    }
    try {
      await db.saveSettings(form);
      setNotice({ msg: 'Settings saved. The site uses them right away.' });
    } catch (err) {
      setNotice({ msg: (err as Error).message, tone: 'danger' });
    }
  };

  return (
    <Wrap>
      <form onSubmit={save} className="mx-auto flex max-w-[860px] flex-col gap-6 px-4 py-10 md:px-10">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 font-display text-[34px] tracking-display md:text-[40px]">Settings</h1>
          <div className="text-[15px] text-muted">Owners only. What you change here appears on the site straight away.</div>
        </div>

        <fieldset className="card m-0 flex flex-col gap-5 p-6 md:p-8">
          <legend className="px-2 text-xl font-bold">Fair and homepage</legend>
          {FIELDS.map((f) => (
            <label key={f.key} className="label" htmlFor={`set-${f.key}`}>{f.label}
              {f.long ? (
                <textarea id={`set-${f.key}`} rows={4} className="field resize-y leading-relaxed" value={form[f.key]} onChange={(e) => set(f.key, e.target.value)} />
              ) : (
                <input id={`set-${f.key}`} className="field" value={form[f.key]} onChange={(e) => set(f.key, e.target.value)} />
              )}
              {f.help && <span className="text-[13px] font-normal text-muted">{f.help}</span>}
            </label>
          ))}
        </fieldset>

        <fieldset className="card m-0 flex flex-col gap-5 p-6 md:p-8">
          <legend className="px-2 text-xl font-bold">Company access to profiles and CVs</legend>
          <p className="m-0 text-sm leading-relaxed text-muted">
            After this date, companies can no longer open candidate profiles or CVs, their shortlists empty, and their session
            attendee lists close. Students’ data stays in the database: only company access ends.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="label" htmlFor="set-fair_end_date">Last day of the fair
              <input id="set-fair_end_date" type="date" className="field" value={form.fair_end_date} onChange={(e) => set('fair_end_date', e.target.value)} />
              <span className="text-[13px] font-normal text-muted">Leave empty while the dates are not fixed: access stays open.</span>
            </label>
            <label className="label" htmlFor="set-company_access_months">Months of access after the fair
              <input id="set-company_access_months" type="number" min={1} max={24} className="field max-w-[160px]" value={form.company_access_months}
                onChange={(e) => set('company_access_months', e.target.value)} />
            </label>
          </div>
          <p role="status" className="m-0 rounded-field bg-sand px-4 py-3 text-sm text-ink">
            {accessEnd
              ? `${companyAccessOpen(form) ? 'Companies can see profiles and CVs until' : 'Company access ended on'} ${formatAccessEnd(accessEnd)}.`
              : 'No end date yet: companies keep access until you set the last day of the fair.'}
          </p>
        </fieldset>

        <fieldset className="card m-0 flex flex-col gap-5 p-6 md:p-8">
          <legend className="px-2 text-xl font-bold">Data sharing notices</legend>
          <p className="m-0 text-sm leading-relaxed text-muted">
            Tells people who receives their data. Students see theirs on their profile, next to the consent. Companies see theirs on the
            registration form. Both appear in the privacy notice. Have your DPO check the wording.
          </p>
          <label className="label" htmlFor="set-data_sharing_students">Shown to students
            <textarea id="set-data_sharing_students" rows={4} className="field resize-y leading-relaxed" value={form.data_sharing_students} onChange={(e) => set('data_sharing_students', e.target.value)} />
          </label>
          <label className="label" htmlFor="set-data_sharing_companies">Shown to companies
            <textarea id="set-data_sharing_companies" rows={4} className="field resize-y leading-relaxed" value={form.data_sharing_companies} onChange={(e) => set('data_sharing_companies', e.target.value)} />
          </label>
        </fieldset>

        <fieldset className="m-0 flex flex-col gap-5 rounded-[18px] border-2 border-ink bg-surface p-6 md:p-8">
          <legend className="px-2 text-xl font-bold">Consent text</legend>
          <p className="m-0 text-sm leading-relaxed text-muted">
            Paste the version approved by your DPO. Each student’s consent records the version they accepted, so give every new
            text a new version number.
          </p>
          <label className="label" htmlFor="set-consent_version">Version
            <input id="set-consent_version" className="field max-w-[160px]" value={form.consent_version} onChange={(e) => set('consent_version', e.target.value)} />
          </label>
          <label className="label" htmlFor="set-consent_text">Text shown to students
            <textarea id="set-consent_text" rows={8} className="field resize-y leading-relaxed" value={form.consent_text} onChange={(e) => set('consent_text', e.target.value)} />
          </label>
          {consentChanged && (
            <p role="status" className={`m-0 rounded-field px-4 py-3 text-sm ${versionBumped ? 'bg-sand text-ink' : 'bg-sand text-danger'}`}>
              {versionBumped
                ? `New version ${form.consent_version}: students who consent from now on accept this text. Earlier consents keep their version.`
                : 'You changed the text: change the version too (e.g. v2) before saving.'}
            </p>
          )}
        </fieldset>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary text-base">Save settings</button>
        </div>
      </form>
      <Notice message={notice?.msg ?? null} tone={notice?.tone} onDone={() => setNotice(null)} />
    </Wrap>
  );
}
