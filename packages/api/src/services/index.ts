import type { Database } from '../repositories/database.ts';
import { createListings, type Listings } from './listings.ts';
import { createSessions, type Sessions } from './sessions.ts';

export interface Services {
  sessions: Sessions;
  listings: Listings;
}

export const createServices = (db: Database): Services => ({
  sessions: createSessions(db),
  listings: createListings(db),
});
