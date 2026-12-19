import type { ReactNode } from 'react';
import type { PassportRecord } from '../../api/schemas/passport';
import { StackedCell, StackedRow, StackedRowHeader, StackedTable } from '../../components/StackedTable';
import { Card, Tag } from '../../components/ui';
import { formatEventDate } from '../../shared/lib/formatDate';

const COLUMNS = [
  { label: 'Event' },
  { label: 'Role' },
  { label: 'Recognition' },
  { label: 'Hours', right: true },
  { label: 'Points', right: true },
  { label: 'Certificate', right: true },
];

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
        <StackedTable columns={COLUMNS}>
          {records.toReversed().map((record, i) => (
            <StackedRow key={i}>
              <StackedRowHeader>
                {record.eventName}
                <span className="block text-xs font-normal text-muted">{formatEventDate(record.date)}</span>
              </StackedRowHeader>
              <StackedCell label="Role">{record.taskTitle}</StackedCell>
              <StackedCell label="Recognition">
                <span className="flex flex-wrap justify-end gap-x-3 gap-y-1 @2xl:justify-start">
                  <Tag tone="success">Verified</Tag>
                  {record.onTime && <Tag>On time</Tag>}
                  {record.mentored && <Tag>Helped a newcomer</Tag>}
                  {record.feedback && <Tag>Positive feedback</Tag>}
                  {record.stamp && <Tag tone="accent">✦ Event stamp</Tag>}
                </span>
              </StackedCell>
              <StackedCell label="Hours" right>
                {record.hours}
              </StackedCell>
              <StackedCell label="Points" right className="font-semibold">
                +{record.points}
              </StackedCell>
              <StackedCell label="Certificate" right>
                {certificateLink(records.length - 1 - i)}
              </StackedCell>
            </StackedRow>
          ))}
        </StackedTable>
      )}
    </Card>
  );
}
