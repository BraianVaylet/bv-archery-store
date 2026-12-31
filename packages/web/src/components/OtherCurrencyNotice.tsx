import { CURRENCY_NAMES, type Search } from '@bas/shared';
import type { FoundPage } from '../api/listings.ts';
import { listingCount } from './listingCount.ts';

interface OtherCurrencyNoticeProps {
  page: FoundPage | undefined;
  onChange: (changes: Partial<Search>) => void;
}

/** EXP-A9 */
export function OtherCurrencyNotice({ page, onChange }: OtherCurrencyNoticeProps) {
  const count = page?.otherCurrencyTotal ?? 0;
  const other = page?.search.currency === 'USD' ? 'ARS' : 'USD';
  const currency = CURRENCY_NAMES[other];

  return (
    <div role="status">
      {count > 0 && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 rounded-box bg-surface-1 px-4 py-1 text-secondary">
          <p className="py-2">
            {listingCount(count)} en {currency} {count === 1 ? 'quedó' : 'quedaron'} afuera
          </p>
          <button
            type="button"
            // El rango estaba en la otra moneda: con él puesto no aparecerían las que se anuncian.
            onClick={() => onChange({ currency: other, min: null, max: null })}
            className="min-h-control cursor-pointer font-bold text-link"
          >
            Ver en {currency}
          </button>
        </div>
      )}
    </div>
  );
}
