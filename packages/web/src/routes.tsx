import type { RouteObject } from 'react-router';
import { PageLoading } from './components/PageStates.tsx';
import { GuestOnly, RequireSession } from './components/SessionGates.tsx';
import { Shell } from './components/Shell.tsx';
import { Explore } from './pages/Explore.tsx';
import { Filters } from './pages/Filters.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Provisional } from './pages/Provisional.tsx';
import { RouteError } from './pages/RouteError.tsx';

/** El mapa de specs/000-fundaciones. `/p/:shortId/whatsapp` la resuelve el servidor. */
export const routes: RouteObject[] = [
  {
    Component: Shell,
    ErrorBoundary: RouteError,
    children: [
      {
        ErrorBoundary: RouteError,
        HydrateFallback: PageLoading,
        children: [
          { path: '/', Component: Explore },
          { path: '/filtros', Component: Filters, handle: { hasOwnActions: true } },
          { path: '/p/:shortId/:slug?', element: <Provisional title="Publicación" /> },
          { path: '/vendedor/:sellerId', element: <Provisional title="Vendedor" /> },
          { path: '/calificar/:token', element: <Provisional title="Calificar" /> },
          { path: '/terminos', element: <Provisional title="Términos" /> },
          { path: '/privacidad', element: <Provisional title="Privacidad" /> },
          {
            Component: GuestOnly,
            children: [
              { path: '/ingresar', element: <Provisional title="Ingresar" /> },
              { path: '/crear-cuenta', element: <Provisional title="Creá tu cuenta" /> },
              { path: '/verificar', element: <Provisional title="Verificá tu correo" /> },
              { path: '/recuperar', element: <Provisional title="Recuperá tu contraseña" /> },
            ],
          },
          {
            Component: RequireSession,
            children: [
              {
                path: '/vender',
                lazy: async () => ({ Component: (await import('./pages/Sell.tsx')).Sell }),
              },
              {
                path: '/vender/listo/:shortId',
                lazy: async () => ({ Component: (await import('./pages/Sell.tsx')).Published }),
              },
              {
                path: '/mis-ventas',
                lazy: async () => ({ Component: (await import('./pages/MySales.tsx')).MySales }),
              },
              {
                path: '/mis-ventas/:id/editar',
                lazy: async () => ({
                  Component: (await import('./pages/MySales.tsx')).EditListing,
                }),
              },
              {
                path: '/cuenta',
                lazy: async () => ({ Component: (await import('./pages/Account.tsx')).Account }),
              },
            ],
          },
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
];
