import type {
  Category,
  Condition,
  Currency,
  Discipline,
  Hand,
  ListingStatus,
  Province,
} from '@bas/shared';

interface AdminTx {
  query<Row>(sql: string, params?: unknown[]): Promise<{ rows: Row[] }>;
}

/** Una base a la que se entra como dueño: PGlite o el proyecto de desarrollo. */
interface TestBase {
  admin: AdminTx & { transaction<T>(run: (tx: AdminTx) => Promise<T>): Promise<T> };
}

/** Datos de prueba escritos como superusuario. Nada de nombres ni celulares reales. */

let sequence = 0;
const next = () => String(++sequence).padStart(6, '0');

export async function createUser(db: TestBase, displayName = 'Ana Prueba'): Promise<string> {
  const { rows } = await db.admin.query<{ id: string }>(
    `with u as (insert into auth.users (email) values ($1) returning id)
     insert into app.profiles (id, display_name, terms_version, terms_accepted_at)
     select id, $2, '1', now() from u returning id`,
    [`persona${next()}@ejemplo.test`, displayName],
  );
  return rows[0]?.id ?? '';
}

export interface TestListing {
  id: string;
  shortId: string;
  sellerId: string;
  phone: string;
  photoId: string;
  /** Vacía si no está vendida. */
  saleId: string;
}

interface ListingOptions {
  sellerId?: string;
  status?: ListingStatus;
  hidden?: boolean;
  soldDaysAgo?: number;
  title?: string;
  description?: string;
  amount?: number;
  currency?: Currency;
  province?: Province;
  city?: string;
  category?: Category;
  disciplines?: Discipline[];
  condition?: Condition;
  hand?: Hand;
  brand?: string;
  model?: string;
  /** Con microsegundos, como los guarda Postgres. */
  publishedAt?: string;
}

export async function createListing(
  db: TestBase,
  {
    sellerId,
    status = 'active',
    hidden = false,
    soldDaysAgo = 0,
    title = 'Mira de prueba',
    description = 'Descripción de prueba',
    amount = 1000,
    currency = 'ARS',
    province = 'B',
    city = 'Bahía Blanca',
    ...optional
  }: ListingOptions = {},
): Promise<TestListing> {
  const owner = sellerId ?? (await createUser(db));
  const n = next();
  const shortId = `Lst0${n}`;
  const phone = `+5492910${n}`;

  return db.admin.transaction(async (tx) => {
    const one = async (sql: string, params: unknown[]) =>
      (await tx.query<{ id: string }>(sql, params)).rows[0]?.id ?? '';

    const id = await one(
      `insert into app.listings
         (short_id, seller_id, title, description, price_amount, price_currency, province, city,
          status, hidden_at, category, disciplines, condition, hand, brand, model, published_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, case when $10 then now() end,
               $11, $12, $13, $14, $15, $16, coalesce($17::timestamptz, clock_timestamp()))
       returning id`,
      [
        shortId,
        owner,
        title,
        description,
        amount,
        currency,
        province,
        city,
        status,
        hidden,
        optional.category ?? null,
        optional.disciplines ?? [],
        optional.condition ?? null,
        optional.hand ?? null,
        optional.brand ?? null,
        optional.model ?? null,
        optional.publishedAt ?? null,
      ],
    );
    const photoId = await one(
      `insert into app.listing_photos (owner_id, listing_id, position, storage_key, width, height, bytes)
       values ($1, $2, 0, $3, 800, 600, 1000) returning id`,
      [owner, id, `prueba/${n}`],
    );
    await tx.query('insert into app.listing_contacts values ($1, $2)', [id, phone]);
    const saleId =
      status === 'sold'
        ? await one(
            `insert into app.sales (listing_id, seller_id, title_snapshot, sold_at)
             values ($1, $2, $3, now() - make_interval(days => $4)) returning id`,
            [id, owner, title, soldDaysAgo],
          )
        : '';
    return { id, shortId, sellerId: owner, phone, photoId, saleId };
  });
}

/** Una foto subida y sin publicar. */
export async function createPhoto(db: TestBase, ownerId: string): Promise<string> {
  const { rows } = await db.admin.query<{ id: string }>(
    `insert into app.listing_photos (owner_id, storage_key, width, height, bytes)
     values ($1, $2, 800, 600, 1000) returning id`,
    [ownerId, `prueba/${next()}`],
  );
  return rows[0]?.id ?? '';
}
