import type { Weights } from '../../api/schemas/weights';
import { Button, Card, Pill, Toolbar } from '../../components/ui';
import { CRITERION_IDS, DEFAULT_WEIGHTS } from '../../rules/scoring';
import { Loadable } from '../../shared/Loadable';
import { CRITERIA_TEXT } from './criteriaText';
import { useChangeWeights, useWeights } from './useSelection';
import { WeightSlider } from './WeightSlider';

const BALANCED_TOTAL = 100;

/** The sliders that decide how much each criterion counts when applicants are ranked for this posting. */
export function CriteriaCard({ postingId }: { postingId: string }) {
  const weights = useWeights(postingId);
  const total = weights.data ? CRITERION_IDS.reduce((sum, id) => sum + weights.data[id], 0) : null;

  return (
    <Card
      title="Selection criteria"
      aside={
        total !== null && <Pill tone={total === BALANCED_TOTAL ? 'success' : 'pending'}>Weights total {total}</Pill>
      }
    >
      <Loadable query={weights} loading="Loading the criteria…" failure="Could not load the criteria.">
        {(current) => <Sliders postingId={postingId} weights={current} />}
      </Loadable>
    </Card>
  );
}

function Sliders({ postingId, weights }: { postingId: string; weights: Weights }) {
  const save = useChangeWeights(postingId);
  const isDefault = CRITERION_IDS.every((id) => weights[id] === DEFAULT_WEIGHTS[id]);

  return (
    <>
      <div className="grid gap-4">
        {CRITERION_IDS.map((id) => {
          const { label } = CRITERIA_TEXT[id];
          return (
            <WeightSlider
              key={id}
              criterion={id}
              value={weights[id]}
              onChange={(value) => {
                save.mutate({
                  change: { [id]: value },
                  message: `${label} weight set to ${value}. Leaderboard re-ranked.`,
                });
              }}
            />
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted">
        Scores are normalised by the total, so the leaderboard stays out of 100 whatever the weights add up to.
        Eligibility (lead experience, newcomer places) is a gate, not a score.
      </p>
      <Toolbar className="mt-3">
        <Button
          disabled={isDefault}
          onClick={() => {
            save.mutate({
              change: DEFAULT_WEIGHTS,
              message: 'Default weights restored. Leaderboard re-ranked.',
            });
          }}
        >
          Restore default weights
        </Button>
      </Toolbar>
    </>
  );
}
