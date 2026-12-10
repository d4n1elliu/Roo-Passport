import { certificatePath } from '../app/paths';
import type { Passport as PassportData } from '../api/schemas/passport';
import { ButtonLink, Card, Columns, Metric, PageHeader } from '../components/ui';
import {
  BriefingHistory,
  HistoryCard,
  PassportCard,
  ShareCard,
  SkillsCard,
  encodeSnapshot,
  toSnapshot,
  usePassport,
} from '../features/passport';
import { Loadable } from '../shared/Loadable';

export function Passport() {
  const passport = usePassport();

  return (
    <>
      <PageHeader
        title="Passport"
        lead="One portable record of verified shifts, points, badges and skills that travels with you from event to event."
      />
      <Loadable query={passport} loading="Loading your Passport…" failure="Could not load your Passport.">
        {(loaded) => <PassportDetails passport={loaded} />}
      </Loadable>
    </>
  );
}

function PassportDetails({ passport }: { passport: PassportData }) {
  const issued = new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  const sharePath = certificatePath(encodeSnapshot(toSnapshot(passport, issued)));

  return (
    <div className="grid gap-4">
      <Columns>
        <PassportCard name={passport.name} tier={passport.tier} points={passport.points} />
        <ShareCard
          link={`${window.location.origin}${sharePath}`}
          openLink={
            <ButtonLink to={sharePath} target="_blank" rel="noreferrer">
              Open snapshot (new tab)
            </ButtonLink>
          }
        />
      </Columns>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Tier" value={passport.tier ?? '–'} />
        <Metric label="Points" value={passport.points} />
        <Metric label="Verified shifts" value={passport.records.length} />
        <Metric label="Hours" value={passport.hours} />
      </div>

      <HistoryCard records={passport.records} />

      <Columns>
        <SkillsCard skills={passport.skills} badges={passport.badges} />
        <Card title="Briefing game history">
          {passport.briefings.length === 0 ? (
            <p className="text-muted">No briefing games played yet.</p>
          ) : (
            <BriefingHistory briefings={passport.briefings} />
          )}
        </Card>
      </Columns>
    </div>
  );
}
