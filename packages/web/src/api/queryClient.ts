import { QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './client.ts';
import { sessionQuery } from './session.ts';

export function createQueryClient(): QueryClient {
  const client = new QueryClient({
    // Solo las consultas. Si una acción vacía la sesión, la pantalla se va y se pierde lo escrito.
    queryCache: new QueryCache({
      onError: (error) => {
        if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
          client.setQueryData(sessionQuery.queryKey, { user: null });
        }
      },
    }),
    defaultOptions: {
      queries: {
        // Por defecto, sin red una consulta queda en pausa y la pantalla carga para siempre.
        networkMode: 'always',
        refetchOnReconnect: true,
        // El error se ve enseguida, con «Reintentar».
        retry: false,
      },
      mutations: { networkMode: 'always' },
    },
  });
  return client;
}
