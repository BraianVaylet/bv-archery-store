import { APP_NAME } from '@bas/shared';
import { describeError } from '../api/client.ts';
import { ErrorState, LoadingState, Skeleton } from './States.tsx';

/** Mientras todavía no se sabe qué pantalla mostrar. */
export const PageLoading = () => (
  <>
    <title>{APP_NAME}</title>
    <LoadingState label="Cargando">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-40" />
      </div>
    </LoadingState>
  </>
);

interface PageErrorProps {
  error: unknown;
  onRetry: () => void;
  retrying?: boolean;
}

/** Un error en lugar de la pantalla. */
export const PageError = ({ error, ...retry }: PageErrorProps) => (
  <>
    <title>{APP_NAME}</title>
    <ErrorState {...describeError(error)} {...retry} />
  </>
);
