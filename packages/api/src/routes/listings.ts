import { parseSearch, USAGE } from '@bas/shared';
import { brandList, listingPage } from '@bas/shared/schemas';
import { Hono } from 'hono';
import type { AppEnv } from '../middleware/context.ts';
import { limitByNetwork } from '../middleware/limits.ts';
import type { Listings } from '../services/listings.ts';

export function listingRoutes(listings: Listings) {
  const limitSearch = limitByNetwork(USAGE.search);
  return new Hono<AppEnv>()
    .get('/listings', limitSearch, async (c) => {
      const search = parseSearch((name) => c.req.queries(name) ?? []);
      return c.json(listingPage.parse(await listings.search(search)));
    })
    .get('/brands', limitSearch, async (c) => c.json(brandList.parse(await listings.brands())));
}
