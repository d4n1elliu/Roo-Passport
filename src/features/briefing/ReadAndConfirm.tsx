import { Button, Card, Toolbar } from '../../components/ui';
import type { BriefingProps } from './briefingProps';
import { useFinishBriefing } from './useFinishBriefing';

/** The briefing for a task with no quiz: the volunteer reads what they will do and confirms. */
export function ReadAndConfirm({ postingId, shiftId, briefing }: BriefingProps) {
  const { taskTitle, duties } = briefing;
  const finish = useFinishBriefing(postingId, shiftId);

  return (
    <Card title={`${taskTitle} briefing`}>
      <p className="text-muted">This is what you will be doing. Confirming means you have read it.</p>
      <ul className="mt-3 grid list-disc gap-1 pl-5">
        {duties.map((duty) => (
          <li key={duty}>{duty}</li>
        ))}
      </ul>
      <Toolbar className="mt-4">
        <Button
          variant="primary"
          disabled={finish.isPending}
          onClick={() => {
            finish.mutate({ score: 0, message: `Briefing read. Your ${taskTitle} shift is confirmed.` });
          }}
        >
          I have read this, confirm my shift
        </Button>
      </Toolbar>
    </Card>
  );
}
