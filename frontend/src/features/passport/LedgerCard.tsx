import type { LedgerEntry, LedgerSource } from '../../api/schemas/passport';
import { StackedCell, StackedRow, StackedRowHeader, StackedTable } from '../../components/StackedTable';
import { Card, Tag } from '../../components/ui';
import { formatEventDate } from '../../shared/lib/formatDate';

const SOURCE_LABEL: Record<LedgerSource, string> = {
  organiser: 'Organiser',
  volunteer: 'You',
  scenario: 'Shift Missions scenario',
};

const COLUMNS = [
  { label: 'Event' },
  { label: 'Reason' },
  { label: 'Recorded by' },
  { label: 'Points', right: true },
  { label: 'Balance', right: true },
];

/** A true minus sign, which lines up with "+" in a column of figures where a hyphen does not. */
const signed = (points: number): string => (points < 0 ? `−${Math.abs(points)}` : `+${points}`);

/** Every merit and demerit behind a volunteer's points, newest first. */
export function LedgerCard({ ledger, points }: { ledger: LedgerEntry[]; points: number }) {
  return (
    <Card title="Points ledger" aside={<Tag>{points} points</Tag>}>
      <p className="-mt-2 mb-4 text-sm text-muted">
        Every change to your points, with the reason and who recorded it. Your tier and badges are worked out from these
        entries.
      </p>
      {ledger.length === 0 ? (
        <p className="text-muted">No entries yet. Your first appears when an organiser verifies a shift.</p>
      ) : (
        <StackedTable columns={COLUMNS}>
          {ledger.toReversed().map((entry, i) => (
            <StackedRow key={i}>
              <StackedRowHeader>
                {entry.eventName}
                <span className="block text-xs font-normal text-muted">{formatEventDate(entry.date)}</span>
              </StackedRowHeader>
              <StackedCell label="Reason">{entry.reason}</StackedCell>
              <StackedCell label="Recorded by">{SOURCE_LABEL[entry.source]}</StackedCell>
              <StackedCell label="Points" right className={`font-semibold ${entry.points < 0 ? 'text-danger' : ''}`}>
                {signed(entry.points)}
              </StackedCell>
              <StackedCell label="Balance" right>
                {entry.balance}
              </StackedCell>
            </StackedRow>
          ))}
        </StackedTable>
      )}
    </Card>
  );
}
