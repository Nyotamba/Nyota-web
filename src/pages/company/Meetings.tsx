import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CompanyShell } from './CompanyShell';
import { SessionList } from '../../components/SessionList';
import { Notice } from '../../components/Notice';
import { db } from '../../lib/db';
import { useDbQuery } from '../../lib/useDb';
import { useSettings } from '../../lib/useSettings';

export default function CompanyMeetings() {
  const CLUB_EMAIL = useSettings().club_email;
  const { data: sessions } = useDbQuery(() => db.listSessions());
  const [notice, setNotice] = useState<{ msg: string; tone?: 'green' | 'danger' } | null>(null);
  const say = (msg: string, tone?: 'green' | 'danger') => msg && setNotice({ msg, tone });
  const mine = (sessions ?? []).filter((s) => s.isOrganiser);

  return (
    <CompanyShell>
      <div className="mx-auto flex max-w-page flex-col gap-12 px-4 py-10 md:px-10">
        <section className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 font-display text-[40px] tracking-display">Your sessions</h1>
            <div className="max-w-[75ch] text-[15px] text-muted">
              Sessions we scheduled with you. Open “Registrants” to see who signed up and who clicked
              “Join”. To add or change a session, write to <span className="select-all font-semibold text-ink">{CLUB_EMAIL}</span>.
              Students register from the <Link to="/sessions">public programme</Link>.
            </div>
          </div>
          {sessions ? (
            <SessionList sessions={mine} viewer="company" onNotice={say} profileLinkBase="/company/candidates"
              empty="No session scheduled with your company yet." />
          ) : (
            <p className="text-muted">Loading…</p>
          )}
        </section>
      </div>
      <Notice message={notice?.msg ?? null} tone={notice?.tone} onDone={() => setNotice(null)} />
    </CompanyShell>
  );
}

