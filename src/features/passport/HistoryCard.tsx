import type { PassportRecord } from '../../api/schemas/passport';
import { Card, Pill } from '../../components/ui';
import { formatEventDate } from '../../shared/lib/formatDate';

/** Every verified shift, newest first. */
export function HistoryCard({ records }: { records: PassportRecord[] }) {
  return (
    <Card title="Event history">
      {records.length === 0 ? (
        <p className="text-muted">No verified shifts yet. Your first one will appear here.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Event
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Role
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Recognition
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  Hours
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Points
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {records.toReversed().map((record, i) => (
                <tr key={i}>
                  <th scope="row" className="py-2 pr-3 font-medium">
                    {record.eventName}
                    <span className="block text-xs font-normal text-muted">{formatEventDate(record.date)}</span>
                  </th>
                  <td className="py-2 pr-3">{record.taskTitle}</td>
                  <td className="py-2 pr-3">
                    <span className="flex flex-wrap gap-1">
                      <Pill tone="success">Verified</Pill>
                      {record.onTime && <Pill>On time</Pill>}
                      {record.mentored && <Pill>Helped a newcomer</Pill>}
                      {record.feedback && <Pill>Positive feedback</Pill>}
                      {record.stamp && <Pill tone="accent">✦ Event stamp</Pill>}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">{record.hours}</td>
                  <td className="py-2 text-right font-semibold tabular-nums">+{record.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
