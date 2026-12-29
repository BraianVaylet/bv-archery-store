import { useRouteError } from 'react-router';
import { PageError } from '../components/PageStates.tsx';

/**
 * Una pantalla que se rompió o que no se pudo bajar. Recargar resuelve las dos: después de una
 * versión nueva, los archivos de la anterior ya no están.
 */
export const RouteError = () => (
  <PageError error={useRouteError()} onRetry={() => window.location.reload()} />
);
