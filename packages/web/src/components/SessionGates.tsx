import { useQuery } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import { sessionQuery } from '../api/session.ts';
import { returnPath, signInPath } from '../returnPath.ts';
import { PageError, PageLoading } from './PageStates.tsx';

/** Las pantallas con cuenta. Es comodidad, no seguridad: quien decide es la API. */
export function RequireSession() {
  const { data, error, isFetching, refetch } = useQuery(sessionQuery);
  const { pathname, search } = useLocation();
  if (data?.user) return <Outlet />;
  if (data) return <Navigate to={signInPath(pathname + search)} replace />;
  if (error) return <PageError error={error} onRetry={() => refetch()} retrying={isFetching} />;
  return <PageLoading />;
}

/** Las pantallas de acceso. Al terminar de ingresar, llevan solas al destino. */
export function GuestOnly() {
  const { data } = useQuery(sessionQuery);
  const [params] = useSearchParams();
  if (data?.user) return <Navigate to={returnPath(params.get('volver'))} replace />;
  return <Outlet />;
}
