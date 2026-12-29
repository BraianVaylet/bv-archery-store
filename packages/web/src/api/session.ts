import type { session } from '@bas/shared/schemas';
import { queryOptions } from '@tanstack/react-query';
import { request } from './client.ts';

type Session = ReturnType<typeof session.parse>;

export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: ({ signal }) => request<Session>('/api/session', { signal }),
  // Si vence antes, la siguiente consulta responde 401 y se vacía.
  staleTime: 60_000,
});
