import { formatAverage } from '@bas/shared';
import { LOGO_RADII, LOGO_TONES, type LogoTone } from './logo.ts';

/** Tailwind necesita ver los nombres enteros. */
const FILLS = { accent: 'fill-accent', surface: 'fill-surface', text: 'fill-text' };

/** Va siempre al lado del nombre de la app: por eso no se anuncia. */
export function Logo({
  tone = 'brand',
  className = 'size-10',
}: {
  tone?: LogoTone;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={`${className} shrink-0`}>
      {LOGO_TONES[tone].map((color, index) => (
        <circle
          key={LOGO_RADII[index]}
          cx="24"
          cy="24"
          r={LOGO_RADII[index]}
          className={FILLS[color]}
        />
      ))}
    </svg>
  );
}

/** De afuera hacia adentro: el centro es el último en completarse. */
const RINGS = [
  { radius: 23.4, fill: 'fill-(--score-1)' },
  { radius: 19, fill: 'fill-(--score-2)' },
  { radius: 14.4, fill: 'fill-(--score-3)' },
  { radius: 9.6, fill: 'fill-(--score-4)' },
  { radius: 4.8, fill: 'fill-(--score-5)' },
];

function Rings({ filled, className }: { filled: number; className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={`${className} shrink-0`}>
      {RINGS.map(({ radius, fill }, index) => (
        <circle
          key={radius}
          cx="24"
          cy="24"
          r={radius}
          strokeWidth="1.2"
          className={index < filled ? fill : 'fill-surface stroke-ring-empty'}
        />
      ))}
    </svg>
  );
}

/** El promedio de un vendedor, dibujado y escrito. */
export function Rating({
  average,
  className = 'size-5',
}: {
  average: number | null;
  className?: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <Rings filled={average === null ? 0 : Math.round(average)} className={className} />
      {average === null ? (
        <span className="text-text-muted">Sin calificaciones todavía</span>
      ) : (
        <span className="font-bold">
          {formatAverage(average)}
          <span className="sr-only"> de 5</span>
        </span>
      )}
    </span>
  );
}

/** Cuánto se completó. Solo acompaña: la pantalla lo escribe al lado, como «3 de 7 datos». */
export const ProgressDiana = ({
  done,
  total,
  className = 'size-22',
}: {
  done: number;
  total: number;
  className?: string;
}) => <Rings filled={Math.round((done / total) * RINGS.length)} className={className} />;
