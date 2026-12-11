import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { PublicShell } from '../components/PublicShell';
import { useSettings } from '../lib/useSettings';
import { companyAccessEnd, formatAccessEnd } from '../lib/access';

/** The full privacy notice. The homepage only carries one line and links here. */
export default function Privacy() {
  const S = useSettings();
  const accessEnd = companyAccessEnd(S);
  return (
    <PublicShell>
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-10 px-4 py-12 md:py-16">
        <div className="flex flex-col gap-3">
          <h1 className="m-0 font-display text-[44px] leading-[0.95] tracking-display md:text-[56px]">Privacy notice</h1>
          <p className="m-0 text-[17px] leading-relaxed text-muted">What we collect for the {S.forum_name} and who can see it.</p>
        </div>
        <Block title="Visible only with your consent">
          Companies see your profile only after you opt in and your club has verified it. Withdrawing your consent hides your profile
          from every company, immediately.
        </Block>
        <Block title="What companies see">
          Companies taking part can see verified, shared profiles. Companies whose sessions you register for, or whose openings you
          show interest in, also see your name, your profile and whether you attended.
        </Block>
        <Block title="Who receives your data">
          <strong className="text-ink">Students.</strong> {S.data_sharing_students}
          <br /><strong className="text-ink">Companies.</strong> {S.data_sharing_companies}
        </Block>
        <Block title="How long companies have access">
          {accessEnd
            ? `Companies can see profiles and CVs until ${formatAccessEnd(accessEnd)}, ${S.company_access_months} months after the fair. After that date they can no longer open them.`
            : `Companies can see profiles and CVs until ${S.company_access_months} months after the fair. After that date they can no longer open them.`}
        </Block>
        <Block title="Your CV">
          Each CV opens through a link that expires after five minutes, and every view is recorded. We do not send CVs to companies as
          a file or a CV book.
        </Block>
        <Block title="What we never ask">
          We never ask for ethnicity, religion, health, passport or immigration status. Please leave them out of your CV too.
        </Block>
        <Block title="Gender and nationality">
          Gender is optional; nationality is required. Companies never see your gender. They see your nationality only if you tick
          “Show my nationality” in your profile. Otherwise we use both only as anonymous statistics about the talent pool. Neither is
          ever used to filter profiles.
        </Block>
        <Block title="How we improve the fair">
          We record which profiles companies open and search for, and which companies students click on, sign up with or show interest
          in. We only look at these as anonymous statistics, never as “who viewed whom”, and delete them after 12 months.
        </Block>
        <Block title="Keeping or deleting your data">
          We keep your profile after the fair so you can take part in future editions. You can ask us to delete it at any time by
          writing to <a href={`mailto:${S.club_email}`} className="font-semibold">{S.club_email}</a>.
        </Block>
        <Link to="/" className="self-start text-sm font-semibold">← Back to the homepage</Link>
      </div>
    </PublicShell>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t-2 border-ink pt-5">
      <h2 className="m-0 text-xl font-bold">{title}</h2>
      <p className="m-0 text-base leading-relaxed text-muted">{children}</p>
    </section>
  );
}
