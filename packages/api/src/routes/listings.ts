import { parseSearch } from '@bas/shared';
import { brandList, listingPage } from '@bas/shared/schemas';
import { Hono } from 'hono';
import type { AppEnv } from '../middleware/context.ts';
import type { Listings } from '../services/listings.ts';

export const listingRoutes = (listings: Listings) =>
  new Hono<AppEnv>()
    .get('/listings', async (c) => {
      const search = parseSearch((name) => c.req.queries(name) ?? []);
      return c.json(listingPage.parse(await listings.search(search)));
    })
    .get('/brands', async (c) => c.json(brandList.parse(await listings.brands())));
