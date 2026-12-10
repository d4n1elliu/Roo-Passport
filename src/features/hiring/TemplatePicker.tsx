import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { queryKeys } from '../../api/queryKeys';
import { listRoleTemplates } from '../../api/roleTemplates';
import type { RoleTemplate } from '../../api/schemas/posting';
import { Button, SelectField } from '../../components/ui';
import { useAnnounce } from '../../shared/announcer';

/** Lets the organiser start a role from one saved earlier. Using a template replaces what the role holds. */
export function TemplatePicker({ roleNumber, onUse }: { roleNumber: number; onUse: (template: RoleTemplate) => void }) {
  const templates = useQuery({ queryKey: queryKeys.roleTemplates, queryFn: listRoleTemplates });
  const [chosenId, setChosenId] = useState('');
  const announce = useAnnounce();

  if (templates.isPending) return <p className="text-sm text-muted">Loading saved roles…</p>;
  if (templates.isError) {
    return (
      <p className="text-sm text-danger">Could not load your saved roles. You can still fill the role in by hand.</p>
    );
  }
  if (templates.data.length === 0) {
    return <p className="text-sm text-muted">No saved roles yet. Tick "Save this role as a template" to keep one.</p>;
  }
  const chosen = templates.data.find((template) => template.id === chosenId);

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="min-w-56 flex-1">
        <SelectField
          label={`Saved role for role ${roleNumber}`}
          hint="Start from a role saved from an earlier posting. It replaces what is filled in below."
          value={chosenId}
          onChange={(e) => {
            setChosenId(e.target.value);
          }}
        >
          <option value="">Choose a saved role</option>
          {templates.data.map((template) => (
            <option key={template.id} value={template.id}>
              {template.name} ({template.tasks.length} {template.tasks.length === 1 ? 'task' : 'tasks'})
            </option>
          ))}
        </SelectField>
      </div>
      <Button
        disabled={!chosen}
        onClick={() => {
          if (!chosen) return;
          onUse(chosen);
          setChosenId('');
          announce(`Role ${roleNumber} filled in from the saved ${chosen.name} role.`);
        }}
      >
        Use saved role
      </Button>
    </div>
  );
}
