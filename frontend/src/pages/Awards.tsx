import { Columns, PageHeader } from '../components/ui';
import { useUser } from '../features/auth';
import { BadgesCard, LedgerCard, PointsGuide, StandingsCard, TierCard, usePassport } from '../features/passport';
import { Loadable } from '../shared/Loadable';
import { PageMeta } from '../shared/PageMeta';

export function Awards() {
  const user = useUser();
  const passport = usePassport();

  return (
    <>
      <PageMeta title="Awards" description="Your tier, badges, points ledger and where you stand among volunteers." />
      <PageHeader
        title="Awards"
        lead={`${user.name}'s recognition across every event. Points are earned on shifts an organiser has verified.`}
      />
      <div className="grid gap-4">
        <Loadable query={passport} loading="Loading your awards…" failure="Could not load your awards.">
          {(loaded) => (
            <>
              <TierCard passport={loaded} />
              <BadgesCard badges={loaded.badges} />
              <LedgerCard ledger={loaded.ledger} points={loaded.points} />
              {/* Shown with the rest, so they are not pushed down the page when the cards above arrive. */}
              <Columns>
                <PointsGuide />
                <StandingsCard volunteerId={user.id} />
              </Columns>
            </>
          )}
        </Loadable>
      </div>
    </>
  );
}
