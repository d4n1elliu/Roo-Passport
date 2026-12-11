import type { LedgerEntry, LedgerSource } from '../../api/schemas/passport';
import { Card, Pill } from '../../components/ui';
import { formatEventDate } from '../../shared/lib/formatDate';

const SOURCE_LABEL: Record<LedgerSource, string> = {
  organiser: 'Organiser',
  volunteer: 'You',
  scenario: 'Shift Missions scenario',
};

/** A true minus sign, which lines up with "+" in a column of figures where a hyphen does not. */
const signed = (points: number): string => (points < 0 ? `−${Math.abs(points)}` : `+${points}`);

/** Every merit and demerit behind a volunteer's points, newest first. */
export function LedgerCard({ ledger, points }: { ledger: LedgerEntry[]; points: number }) {
  return (
    <Card title="Points ledger" aside={<Pill>{points} points</Pill>}>
      <p className="-mt-2 mb-4 text-sm text-muted">
        Every change to your points, with the reason and who recorded it. Your tier and badges are worked out from these
        entries.
      </p>
      {ledger.length === 0 ? (
        <p className="text-muted">No entries yet. Your first appears when an organiser verifies a shift.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Event
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Reason
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Recorded by
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  Points
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Balance
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ledger.toReversed().map((entry, i) => (
                <tr key={i}>
                  <th scope="row" className="py-2 pr-3 font-medium">
                    {entry.eventName}
                    <span className="block text-xs font-normal text-muted">{formatEventDate(entry.date)}</span>
                  </th>
                  <td className="py-2 pr-3">{entry.reason}</td>
                  <td className="py-2 pr-3">{SOURCE_LABEL[entry.source]}</td>
                  <td
                    className={`py-2 pr-3 text-right font-semibold tabular-nums ${entry.points < 0 ? 'text-danger' : ''}`}
                  >
                    {signed(entry.points)}
                  </td>
                  <td className="py-2 text-right tabular-nums">{entry.balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
