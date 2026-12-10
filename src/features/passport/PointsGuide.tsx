import { Card } from '../../components/ui';
import { POINTS } from '../../rules/points';

const ROWS = [
  ['Completing a verified shift', POINTS.completion],
  ['Arriving on time', POINTS.onTime],
  ['Helping a newcomer', POINTS.mentored],
  ['Positive feedback', POINTS.feedback],
] as const;

export function PointsGuide() {
  return (
    <Card title="How points work">
      <ul className="divide-y divide-line">
        {ROWS.map(([label, points]) => (
          <li key={label} className="flex justify-between gap-2 py-2">
            <span>{label}</span>
            <span className="font-semibold tabular-nums">+{points}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
