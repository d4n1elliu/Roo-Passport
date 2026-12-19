import type { ReactNode } from 'react';
import type { PassportRecord } from '../../api/schemas/passport';
import { Card, Tag } from '../../components/ui';
import { formatEventDate } from '../../shared/lib/formatDate';

/** Every verified shift, newest first. */
export function HistoryCard({
  records,
  certificateLink,
}: {
  records: PassportRecord[];
  /** The link to a shift's certificate, by the shift's place in `records`. */
  certificateLink: (recordIndex: number) => ReactNode;
}) {
  return (
    <Card title="Event history">
      {records.length === 0 ? (
        <p className="text-muted">No verified shifts yet. Your first one will appear here.</p>
      ) : (
        // Positioned so the screen-reader text in the certificate links stays inside the scrolling area. Without it
        // that text sits where the hidden columns are and makes the whole page scroll sideways on a phone.
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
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
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  Points
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Certificate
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
                    <span className="flex flex-wrap gap-x-3 gap-y-1">
                      <Tag tone="success">Verified</Tag>
                      {record.onTime && <Tag>On time</Tag>}
                      {record.mentored && <Tag>Helped a newcomer</Tag>}
                      {record.feedback && <Tag>Positive feedback</Tag>}
                      {record.stamp && <Tag tone="accent">✦ Event stamp</Tag>}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">{record.hours}</td>
                  <td className="py-2 pr-3 text-right font-semibold tabular-nums">+{record.points}</td>
                  <td className="py-2 text-right">{certificateLink(records.length - 1 - i)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
