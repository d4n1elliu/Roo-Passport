import { Button, Card, Toolbar } from '../../components/ui';

/** The first step for a task with no quiz: the volunteer reads what they will do before the matching game. */
export function ReadFirst({ taskTitle, duties, onDone }: { taskTitle: string; duties: string[]; onDone: () => void }) {
  return (
    <Card title={`${taskTitle} briefing`}>
      <p className="text-muted">This is what you will be doing. Read it, then practise it in the skills relay.</p>
      <ul className="mt-3 grid list-disc gap-1 pl-5">
        {duties.map((duty) => (
          <li key={duty}>{duty}</li>
        ))}
      </ul>
      <Toolbar className="mt-4">
        <Button variant="primary" onClick={onDone}>
          I have read this, continue
        </Button>
      </Toolbar>
    </Card>
  );
}
