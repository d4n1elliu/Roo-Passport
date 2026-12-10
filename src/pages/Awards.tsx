import { Columns, PageHeader } from '../components/ui';
import { useUser } from '../features/auth';
import { BadgesCard, PointsGuide, StandingsCard, TierCard, usePassport } from '../features/passport';
import { Loadable } from '../shared/Loadable';

export function Awards() {
  const user = useUser();
  const passport = usePassport();

  return (
    <>
      <PageHeader
        title="Awards"
        lead={`${user.name}'s recognition across every event. Points only come from shifts an organiser has verified.`}
      />
      <div className="grid gap-4">
        <Loadable query={passport} loading="Loading your awards…" failure="Could not load your awards.">
          {(loaded) => (
            <>
              <TierCard passport={loaded} />
              <BadgesCard badges={loaded.badges} />
            </>
          )}
        </Loadable>
        <Columns>
          <PointsGuide />
          <StandingsCard volunteerId={user.id} />
        </Columns>
      </div>
    </>
  );
}
