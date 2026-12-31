import { PAGE_PATHS } from '@bas/shared';
import type { RouteObject } from 'react-router';
import { expect, it } from 'vitest';
import { routes } from './routes.tsx';

const pathsOf = (list: RouteObject[]): string[] =>
  list.flatMap(({ path, children = [] }) => [...(path ? [path] : []), ...pathsOf(children)]);

it('FUN-A4: el servidor conoce las mismas pantallas, y a cualquier otra le pone 404', () => {
  expect(pathsOf(routes).sort()).toEqual([...PAGE_PATHS, '*'].sort());
});
