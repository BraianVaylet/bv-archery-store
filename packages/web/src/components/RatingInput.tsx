import { SCORES, type Score } from '@bas/shared';
import { useId } from 'react';

const RINGS = [
  'bg-(--score-1)',
  'bg-(--score-2)',
  'bg-(--score-3)',
  'bg-(--score-4)',
  'bg-(--score-5)',
];

const OPTIONS = Object.entries(SCORES).map(([score, name], index) => ({
  score: Number(score) as Score,
  name,
  fill: RINGS[index],
  inset: `${index * 9.8}%`,
}));

interface RatingInputProps {
  label: string;
  value: Score | null;
  onChange: (value: Score) => void;
}

/** La diana es para el dedo. Los botones son los controles: ahí están el foco y los nombres. */
export function RatingInput({ label, value, onChange }: RatingInputProps) {
  const id = useId();
  return (
    <fieldset className="flex min-w-0 flex-col items-center gap-4">
      <legend className="sr-only">{label}</legend>
      <div aria-hidden="true" className="relative aspect-square w-68 max-w-full">
        {OPTIONS.map(({ score, fill, inset }) => (
          // biome-ignore lint/a11y/noLabelWithoutControl: el nombre lo tiene el botón de abajo
          <label
            key={score}
            htmlFor={`${id}-${score}`}
            data-ring={score}
            style={{ inset }}
            className={`absolute cursor-pointer rounded-pill border-2 transition-opacity hover:opacity-85 ${
              value !== null && score <= value
                ? `border-surface ${fill}`
                : 'border-ring-empty bg-surface'
            }`}
          />
        ))}
      </div>
      <p
        aria-hidden="true"
        className={`font-bold font-display text-heading ${value === null ? 'text-text-muted' : ''}`}
      >
        {value === null ? 'Tocá la diana' : SCORES[value]}
      </p>
      <div className="flex gap-2">
        {OPTIONS.map(({ score, name }) => (
          <label
            key={score}
            className={`flex size-12 cursor-pointer items-center justify-center rounded-pill border font-bold has-focus-visible:outline-3 has-focus-visible:outline-link has-focus-visible:outline-offset-2 ${
              score === value
                ? 'border-text bg-text text-surface'
                : 'border-border-control bg-surface'
            }`}
          >
            <input
              id={`${id}-${score}`}
              type="radio"
              name={id}
              className="sr-only"
              aria-label={`${score}, ${name}`}
              checked={score === value}
              onChange={() => onChange(score)}
            />
            {score}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
