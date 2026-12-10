import { MAX_WEIGHT } from '../../api/schemas/weights';
import type { CriterionId } from '../../rules/scoring';
import { CRITERIA_TEXT } from './criteriaText';

const WEIGHT_STEP = 5;

/** One criterion's weight, with what the criterion measures explained underneath. */
export function WeightSlider({
  criterion,
  value,
  onChange,
}: {
  criterion: CriterionId;
  value: number;
  onChange: (value: number) => void;
}) {
  const { label, help } = CRITERIA_TEXT[criterion];
  const inputId = `weight-${criterion}`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium">
          {label}
        </label>
        <output htmlFor={inputId} className="text-sm font-semibold tabular-nums">
          {value}
        </output>
      </div>
      <input
        id={inputId}
        type="range"
        min={0}
        max={MAX_WEIGHT}
        step={WEIGHT_STEP}
        value={value}
        aria-describedby={`${inputId}-help`}
        onChange={(e) => {
          onChange(Number(e.target.value));
        }}
        className="mt-1 block w-full cursor-pointer"
      />
      <p id={`${inputId}-help`} className="text-xs text-muted">
        {help}
      </p>
    </div>
  );
}
