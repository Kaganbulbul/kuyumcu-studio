import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { products } from "./catalog.ts";
import { defaultCategories } from "./categories.ts";
import { foldText } from "./catalog-filter.ts";
import { evaluatePrice } from "./pricing.ts";
import { demoPricing } from "./demo-pricing.ts";
import { defaultSiteContent, type SiteContent } from "./site-content.ts";

// Prices return to the target this often, without waiting for the threshold band.
const refreshIntervalMs = 10 * 60 * 1000;
// Scheduled checks may start slightly early.
const refreshToleranceMs = 30 * 1000;

export type CatalogProduct = (typeof products)[number] & {
  priceKurus: number | null;
  hasPhoto: boolean;
  photoIds: number[];
  bestSellerRank: number | null;
  weightMilligrams: number | null;
  purityMillesimal: number | null;
};

type PriceRow = {
  id: string;
  weightMilligrams: number;
  purityMillesimal: number;
  additionalMillesimal: number;
  priceKurus: number | null;
};

function transaction<T>(db: DatabaseSync, operation: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function withCatalog<T>(operation: (db: DatabaseSync) => T): T {
  const path = resolve(/*turbopackIgnore: true*/ process.env.KUYUMCU_DB_PATH ?? ".data/catalog.sqlite");
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);

  try {
    db.exec("PRAGMA busy_timeout = 5000");
    const schemaVersion = () => Number(db.prepare("PRAGMA user_version").get()?.user_version);
    if (schemaVersion() === 0) {
      transaction(db, () => {
        if (schemaVersion() !== 0) return;
        db.exec(`
          CREATE TABLE products (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            material TEXT NOT NULL,
            description TEXT NOT NULL,
            weight_mg INTEGER,
            purity_millesimal INTEGER,
            additional_millesimal INTEGER,
            price_kurus INTEGER
          ) STRICT;
          CREATE TABLE quote_state (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            rate_kurus INTEGER NOT NULL,
            observed_at TEXT NOT NULL
          ) STRICT;
          CREATE TABLE price_history (
            id INTEGER PRIMARY KEY,
            product_id TEXT NOT NULL REFERENCES products(id),
            previous_price_kurus INTEGER,
            price_kurus INTEGER NOT NULL,
            rate_kurus INTEGER NOT NULL,
            observed_at TEXT NOT NULL,
            reason TEXT NOT NULL
          ) STRICT;
          PRAGMA user_version = 1;
        `);
        const insert = db.prepare(`
          INSERT INTO products
            (id, name, category, material, description, weight_mg, purity_millesimal, additional_millesimal)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const product of products) {
          const pricing = demoPricing[product.id];
          insert.run(
            product.id, product.name, product.category, product.material, product.description,
            pricing?.weightMilligrams ?? null, pricing?.purityMillesimal ?? null, pricing?.additionalMillesimal ?? null,
          );
        }
      });
    }
    if (schemaVersion() === 1) {
      transaction(db, () => {
        if (schemaVersion() !== 1) return;
        db.exec(`
          ALTER TABLE products ADD COLUMN published INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0, 1));
          ALTER TABLE products ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
          ALTER TABLE products ADD COLUMN photo BLOB;
          ALTER TABLE products ADD COLUMN photo_type TEXT;
          CREATE TABLE shop_settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            whatsapp TEXT NOT NULL,
            address TEXT NOT NULL,
            website TEXT NOT NULL
          ) STRICT;
          CREATE TABLE panel_sessions (
            token_hash TEXT PRIMARY KEY,
            expires_at INTEGER NOT NULL
          ) STRICT;
          PRAGMA user_version = 2;
        `);
      });
    }
    if (schemaVersion() === 2) {
      transaction(db, () => {
        if (schemaVersion() !== 2) return;
        db.exec(`
          CREATE TABLE quote_check (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            started_at TEXT NOT NULL,
            succeeded INTEGER NOT NULL CHECK (succeeded IN (0, 1))
          ) STRICT;
          PRAGMA user_version = 3;
        `);
      });
    }
    if (schemaVersion() === 3) {
      transaction(db, () => {
        if (schemaVersion() !== 3) return;
        addDemoCatalog(db);
        db.exec("PRAGMA user_version = 4");
      });
    }
    if (schemaVersion() === 4) {
      transaction(db, () => {
        if (schemaVersion() !== 4) return;
        db.exec(`
          ALTER TABLE quote_state ADD COLUMN refreshed_at TEXT;
          PRAGMA user_version = 5;
        `);
      });
    }
    if (schemaVersion() === 5) {
      transaction(db, () => {
        if (schemaVersion() !== 5) return;
        db.exec(`
          UPDATE products SET category = 'Yüzük' WHERE category = 'Alyans';
          UPDATE products SET category = 'Setler' WHERE category = 'Set';
          UPDATE products SET category = 'Sarrafiye grubu' WHERE category = 'Sarrafiye';
          ALTER TABLE shop_settings ADD COLUMN phone TEXT NOT NULL DEFAULT '';
          ALTER TABLE shop_settings ADD COLUMN email TEXT NOT NULL DEFAULT '';
          ALTER TABLE shop_settings ADD COLUMN legal_name TEXT NOT NULL DEFAULT '';
          ALTER TABLE shop_settings ADD COLUMN history TEXT NOT NULL DEFAULT '';
        `);
        addDemoCatalog(db);
        db.exec("PRAGMA user_version = 6");
      });
    }
    if (schemaVersion() === 6) {
      transaction(db, () => {
        if (schemaVersion() !== 6) return;
        // Let the demo quarter coin take its corrected weight and price below.
        db.exec(`
          UPDATE products SET weight_mg = NULL, purity_millesimal = NULL, additional_millesimal = NULL
          WHERE id = 'ceyrek-altin' AND revision = 0 AND weight_mg = 1750
        `);
        addDemoCatalog(db);
        db.exec("PRAGMA user_version = 7");
      });
    }
    if (schemaVersion() === 7) {
      transaction(db, () => {
        if (schemaVersion() !== 7) return;
        addDemoCatalog(db);
        db.exec("PRAGMA user_version = 8");
      });
    }
    if (schemaVersion() === 8) {
      transaction(db, () => {
        if (schemaVersion() !== 8) return;
        db.exec(`
          CREATE TABLE product_photos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id TEXT NOT NULL REFERENCES products(id),
            position INTEGER NOT NULL,
            full BLOB NOT NULL,
            small BLOB NOT NULL,
            type TEXT NOT NULL
          ) STRICT;
          CREATE INDEX product_photos_order ON product_photos (product_id, position);
          INSERT INTO product_photos (product_id, position, full, small, type)
            SELECT id, 0, photo, photo, photo_type FROM products WHERE photo IS NOT NULL AND photo_type IS NOT NULL;
          UPDATE products SET photo = NULL, photo_type = NULL;
          ALTER TABLE products ADD COLUMN best_seller_rank INTEGER;
          CREATE TABLE site_content (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
          CREATE TABLE site_images (id INTEGER PRIMARY KEY AUTOINCREMENT, bytes BLOB NOT NULL, type TEXT NOT NULL) STRICT;
          PRAGMA user_version = 9;
        `);
      });
    }
    if (schemaVersion() === 9) {
      transaction(db, () => {
        if (schemaVersion() !== 9) return;
        db.exec(`
          CREATE TABLE requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            product_id TEXT NOT NULL,
            product_name TEXT NOT NULL,
            created_at TEXT NOT NULL,
            notice TEXT NOT NULL
          ) STRICT;
          PRAGMA user_version = 10;
        `);
      });
    }
    if (schemaVersion() === 10) {
      transaction(db, () => {
        if (schemaVersion() !== 10) return;
        db.exec(`
          CREATE TABLE categories (name TEXT PRIMARY KEY, position INTEGER NOT NULL) STRICT;
          ALTER TABLE shop_settings ADD COLUMN instagram TEXT NOT NULL DEFAULT '';
        `);
        const used = (db.prepare("SELECT DISTINCT category FROM products ORDER BY rowid").all() as { category: string }[])
          .map((row) => row.category);
        const insert = db.prepare("INSERT INTO categories (name, position) VALUES (?, ?) ON CONFLICT(name) DO NOTHING");
        [...defaultCategories, ...used].forEach((name, position) => insert.run(name, position));
        db.exec("PRAGMA user_version = 11");
      });
    }
    return operation(db);
  } finally {
    db.close();
  }
}

// Brings catalogs created before every category had a demo product up to date.
// Products edited in the panel (revision > 0) are left alone.
function addDemoCatalog(db: DatabaseSync) {
  const quote = db.prepare("SELECT rate_kurus, observed_at FROM quote_state WHERE id = 1").get() as
    { rate_kurus: number; observed_at: string } | undefined;
  const insert = db.prepare(`
    INSERT INTO products (id, name, category, material, description)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
  `);
  const describe = db.prepare(`
    UPDATE products SET name = ?, category = ?, material = ?, description = ? WHERE id = ? AND revision = 0
  `);
  const price = db.prepare(`
    UPDATE products SET weight_mg = ?, purity_millesimal = ?, additional_millesimal = ?, price_kurus = ?
    WHERE id = ? AND revision = 0 AND weight_mg IS NULL AND purity_millesimal IS NULL
      AND additional_millesimal IS NULL
  `);
  const record = db.prepare(`
    INSERT INTO price_history (product_id, previous_price_kurus, price_kurus, rate_kurus, observed_at, reason)
    VALUES (?, NULL, ?, ?, ?, 'initialize')
  `);
  for (const product of products) {
    insert.run(product.id, product.name, product.category, product.material, product.description);
    describe.run(product.name, product.category, product.material, product.description, product.id);
    const pricing = demoPricing[product.id];
    if (!pricing) continue;
    const priceKurus = quote ? evaluatePrice({ ...pricing, quoteKurusPerGram: quote.rate_kurus }).priceKurus : null;
    const { changes } = price.run(
      pricing.weightMilligrams, pricing.purityMillesimal, pricing.additionalMillesimal, priceKurus, product.id,
    );
    if (changes && quote && priceKurus !== null) record.run(product.id, priceKurus, quote.rate_kurus, quote.observed_at);
  }
}

// Products follow the order of their category. Products in a missing category go last.
const categoryOrder = "COALESCE((SELECT position FROM categories WHERE categories.name = products.category), 1e9)";

export function listCategories() {
  return withCatalog((db) => (db.prepare("SELECT name FROM categories ORDER BY position, name").all() as { name: string }[])
    .map((row) => row.name));
}

export function listCategoryCounts() {
  return withCatalog((db) => (db.prepare(`
    SELECT name, (SELECT count(*) FROM products WHERE products.category = categories.name) AS products
    FROM categories ORDER BY position, name
  `).all() as { name: string; products: number }[]).map((row) => ({ ...row })));
}

export const categoryNameLimit = 40;

/** Returns the stored name, or undefined when a category with the same name already exists. */
export function addCategory(name: string) {
  return withCatalog((db) => transaction(db, () => {
    const names = (db.prepare("SELECT name FROM categories").all() as { name: string }[]).map((row) => row.name);
    if (names.some((existing) => foldText(existing) === foldText(name))) return undefined;
    const next = db.prepare("SELECT COALESCE(max(position) + 1, 0) AS position FROM categories").get() as { position: number };
    db.prepare("INSERT INTO categories (name, position) VALUES (?, ?)").run(name, next.position);
    return name;
  }));
}

export function deleteCategory(name: string) {
  return withCatalog((db) => transaction(db, () => {
    const used = db.prepare("SELECT count(*) AS count FROM products WHERE category = ?").get(name) as { count: number };
    if (used.count > 0) return "in-use" as const;
    return db.prepare("DELETE FROM categories WHERE name = ?").run(name).changes ? "deleted" as const : "missing" as const;
  }));
}

const publicProductFields = `id, name, category, material, description, price_kurus AS priceKurus,
  (SELECT group_concat(photo.id ORDER BY photo.position) FROM product_photos AS photo WHERE photo.product_id = products.id) AS photoList,
  best_seller_rank AS bestSellerRank, weight_mg AS weightMilligrams, purity_millesimal AS purityMillesimal`;

// SQLite rows have a null prototype. Client components need plain objects.
function readProduct<T extends CatalogProduct>(row: Record<string, unknown>) {
  const { photoList, ...fields } = row;
  const photoIds = typeof photoList === "string" ? photoList.split(",").map(Number) : [];
  return { ...fields, photoIds, hasPhoto: photoIds.length > 0 } as unknown as T;
}

export function listCatalogProducts() {
  return withCatalog((db) => {
    const rows = db.prepare(`SELECT ${publicProductFields} FROM products WHERE published = 1 ORDER BY ${categoryOrder}, rowid`).all();
    return rows.map((row) => readProduct<CatalogProduct>(row));
  });
}

export function listBestSellers(products: CatalogProduct[]) {
  return products.filter((product) => product.bestSellerRank !== null)
    .sort((a, b) => Number(a.bestSellerRank) - Number(b.bestSellerRank));
}

export function getCatalogProduct(id: string) {
  return withCatalog((db) => {
    const row = db.prepare(`SELECT ${publicProductFields} FROM products WHERE id = ? AND published = 1`).get(id);
    return row ? readProduct<CatalogProduct>(row) : undefined;
  });
}

export function listRelatedProducts(id: string, category: string) {
  return withCatalog((db) => {
    const rows = db.prepare(`
      SELECT ${publicProductFields} FROM products
      WHERE published = 1 AND category = ? AND id <> ?
      ORDER BY rowid LIMIT 4
    `).all(category, id);
    return rows.map((row) => readProduct<CatalogProduct>(row));
  });
}

export function applyCatalogQuote(quoteKurusPerGram: number, observedAt: string) {
  if (!Number.isSafeInteger(quoteKurusPerGram) || quoteKurusPerGram <= 0 ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(observedAt) ||
      !Number.isFinite(Date.parse(observedAt))) {
    throw new RangeError("Kur gözlemi geçersiz.");
  }

  return withCatalog((db) => transaction(db, () => {
    const last = db.prepare("SELECT rate_kurus, observed_at, refreshed_at FROM quote_state WHERE id = 1").get() as
      { rate_kurus: number; observed_at: string; refreshed_at: string | null } | undefined;
    if (last && observedAt <= last.observed_at) return { status: "older-quote", updated: 0 };
    writeQuoteCheck(db, observedAt, true);

    db.prepare(`
      INSERT INTO quote_state (id, rate_kurus, observed_at) VALUES (1, ?, ?)
      ON CONFLICT(id) DO UPDATE SET rate_kurus = excluded.rate_kurus, observed_at = excluded.observed_at
    `).run(quoteKurusPerGram, observedAt);

    const recenter = !last?.refreshed_at ||
      Date.parse(observedAt) - Date.parse(last.refreshed_at) >= refreshIntervalMs - refreshToleranceMs;
    if (recenter) db.prepare("UPDATE quote_state SET refreshed_at = ? WHERE id = 1").run(observedAt);
    else if (last.rate_kurus === quoteKurusPerGram) return { status: "same-rate", updated: 0 };

    const rows = db.prepare(`
      SELECT id, weight_mg AS weightMilligrams, purity_millesimal AS purityMillesimal,
        additional_millesimal AS additionalMillesimal, price_kurus AS priceKurus
      FROM products
      WHERE weight_mg IS NOT NULL AND purity_millesimal IS NOT NULL AND additional_millesimal IS NOT NULL
    `).all() as PriceRow[];
    const update = db.prepare("UPDATE products SET price_kurus = ? WHERE id = ?");
    const record = db.prepare(`
      INSERT INTO price_history (product_id, previous_price_kurus, price_kurus, rate_kurus, observed_at, reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    let updated = 0;

    for (const row of rows) {
      const result = evaluatePrice({
        weightMilligrams: row.weightMilligrams,
        purityMillesimal: row.purityMillesimal,
        additionalMillesimal: row.additionalMillesimal,
        publishedPriceKurus: row.priceKurus ?? undefined,
        recenter,
        quoteKurusPerGram,
      });
      if (result.priceKurus === row.priceKurus) continue;
      update.run(result.priceKurus, row.id);
      record.run(row.id, row.priceKurus, result.priceKurus, quoteKurusPerGram, observedAt, result.action);
      updated += 1;
    }

    return { status: "checked", updated };
  }));
}


const adminProductFields = `${publicProductFields}, published, revision,
  additional_millesimal AS additionalMillesimal`;

export type AdminProduct = CatalogProduct & {
  published: number;
  revision: number;
  additionalMillesimal: number | null;
};

export function listAdminProducts() {
  return withCatalog((db) => db.prepare(`SELECT ${adminProductFields} FROM products ORDER BY ${categoryOrder}, rowid`).all()
    .map((row) => readProduct<AdminProduct>(row)));
}

export function getAdminProduct(id: string) {
  return withCatalog((db) => readAdminProduct(db, id));
}

function readAdminProduct(db: DatabaseSync, id: string) {
  const row = db.prepare(`SELECT ${adminProductFields} FROM products WHERE id = ?`).get(id);
  return row ? readProduct<AdminProduct>(row) : undefined;
}

export type ShopSettings = {
  whatsapp: string;
  address: string;
  website: string;
  phone: string;
  email: string;
  legalName: string;
  instagram: string;
};

export function getShopSettings(): ShopSettings {
  return withCatalog((db) => {
    const row = db.prepare(`
      SELECT whatsapp, address, website, phone, email, legal_name AS legalName, instagram
      FROM shop_settings WHERE id = 1
    `).get() as ShopSettings | undefined;
    // SQLite rows have a null prototype. Client components need plain objects.
    return row ? { ...row } : { whatsapp: "", address: "", website: "", phone: "", email: "", legalName: "", instagram: "" };
  });
}

export function saveShopSettings(settings: ShopSettings) {
  withCatalog((db) => db.prepare(`
    INSERT INTO shop_settings (id, whatsapp, address, website, phone, email, legal_name, instagram)
    VALUES (1, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET whatsapp = excluded.whatsapp, address = excluded.address,
      website = excluded.website, phone = excluded.phone, email = excluded.email,
      legal_name = excluded.legal_name, instagram = excluded.instagram
  `).run(
    settings.whatsapp, settings.address, settings.website, settings.phone,
    settings.email, settings.legalName, settings.instagram,
  ));
}

export const productPhotoLimit = 6;
export type UploadedPhoto = { full: Uint8Array; small: Uint8Array; type: "image/webp" };
type StoredImage = { bytes: Uint8Array; type: string };
type ProductChanges = {
  name: string;
  category: string;
  material: string;
  description: string;
  published: boolean;
  pricing: Pick<PriceRow, "weightMilligrams" | "purityMillesimal" | "additionalMillesimal"> | null;
  photos?: { add: UploadedPhoto[]; remove: number[]; cover: number | null };
};

export function saveCatalogProduct(id: string | undefined, revision: number, changes: ProductChanges) {
  return withCatalog((db) => transaction(db, () => {
    const previous = id ? readAdminProduct(db, id) : undefined;
    if (id && (!previous || previous.revision !== revision)) return undefined;

    const { pricing } = changes;
    const pricingChanged = (pricing?.weightMilligrams ?? null) !== (previous?.weightMilligrams ?? null)
      || (pricing?.purityMillesimal ?? null) !== (previous?.purityMillesimal ?? null)
      || (pricing?.additionalMillesimal ?? null) !== (previous?.additionalMillesimal ?? null);
    const quote = db.prepare("SELECT rate_kurus, observed_at FROM quote_state WHERE id = 1").get() as
      { rate_kurus: number; observed_at: string } | undefined;
    const price = pricingChanged
      ? pricing && quote ? evaluatePrice({ ...pricing, quoteKurusPerGram: quote.rate_kurus }).priceKurus : null
      : previous?.priceKurus ?? null;

    const productId = id ?? randomUUID();
    if (!previous) db.prepare("INSERT INTO products (id, name, category, material, description) VALUES (?, ?, ?, ?, ?)").run(
      productId, changes.name, changes.category, changes.material, changes.description,
    );
    db.prepare(`
      UPDATE products SET name = ?, category = ?, material = ?, description = ?, published = ?,
        weight_mg = ?, purity_millesimal = ?, additional_millesimal = ?, price_kurus = ?, revision = revision + 1
      WHERE id = ?
    `).run(
      changes.name, changes.category, changes.material, changes.description, Number(changes.published),
      pricing?.weightMilligrams ?? null, pricing?.purityMillesimal ?? null,
      pricing?.additionalMillesimal ?? null, price, productId,
    );
    if (changes.photos) saveProductPhotos(db, productId, previous?.photoIds ?? [], changes.photos);
    if (quote && price !== null && price !== (previous?.priceKurus ?? null)) {
      db.prepare(`
        INSERT INTO price_history (product_id, previous_price_kurus, price_kurus, rate_kurus, observed_at, reason)
        VALUES (?, ?, ?, ?, ?, 'panel')
      `).run(productId, previous?.priceKurus ?? null, price, quote.rate_kurus, new Date().toISOString());
    }
    return productId;
  }));
}

function saveProductPhotos(db: DatabaseSync, productId: string, current: number[], changes: NonNullable<ProductChanges["photos"]>) {
  const kept = current.filter((id) => !changes.remove.includes(id));
  if (kept.length + changes.add.length > productPhotoLimit) throw new RangeError("Fotoğraf sayısı");
  const remove = db.prepare("DELETE FROM product_photos WHERE id = ? AND product_id = ?");
  for (const id of current) if (!kept.includes(id)) remove.run(id, productId);
  const insert = db.prepare("INSERT INTO product_photos (product_id, position, full, small, type) VALUES (?, 0, ?, ?, ?)");
  const added = changes.add.map((photo) => Number(insert.run(productId, photo.full, photo.small, photo.type).lastInsertRowid));
  const order = [...kept, ...added];
  if (changes.cover !== null && order.includes(changes.cover)) {
    order.splice(order.indexOf(changes.cover), 1);
    order.unshift(changes.cover);
  }
  const place = db.prepare("UPDATE product_photos SET position = ? WHERE id = ?");
  order.forEach((id, position) => place.run(position, id));
}

export function getProductPhoto(id: string, { photoId, small, includeDraft }: {
  photoId: number | null; small: boolean; includeDraft: boolean;
}) {
  return withCatalog((db) => db.prepare(`
    SELECT ${small ? "photo.small" : "photo.full"} AS bytes, photo.type, products.published
    FROM product_photos AS photo JOIN products ON products.id = photo.product_id
    WHERE products.id = ? AND (? IS NULL OR photo.id = ?) AND (products.published = 1 OR ? = 1)
    ORDER BY photo.position LIMIT 1
  `).get(id, photoId, photoId, Number(includeDraft)) as StoredImage & { published: number } | undefined);
}

export function setProductPublished(id: string, published: boolean) {
  withCatalog((db) => db.prepare("UPDATE products SET published = ?, revision = revision + 1 WHERE id = ?").run(Number(published), id));
}

export function deleteCatalogProduct(id: string) {
  withCatalog((db) => transaction(db, () => {
    db.prepare("DELETE FROM product_photos WHERE product_id = ?").run(id);
    db.prepare("DELETE FROM price_history WHERE product_id = ?").run(id);
    db.prepare("DELETE FROM products WHERE id = ?").run(id);
  }));
}

function writeBestSellers(db: DatabaseSync, ids: string[]) {
  db.prepare("UPDATE products SET best_seller_rank = NULL").run();
  const rank = db.prepare("UPDATE products SET best_seller_rank = ? WHERE id = ?");
  ids.forEach((id, index) => rank.run(index, id));
}

export function changeBestSeller(id: string, change: "add" | "remove" | "up" | "down") {
  withCatalog((db) => transaction(db, () => {
    const ids = (db.prepare("SELECT id FROM products WHERE best_seller_rank IS NOT NULL ORDER BY best_seller_rank").all() as { id: string }[])
      .map((row) => row.id);
    const at = ids.indexOf(id);
    if (change === "add" && at < 0) ids.push(id);
    else if (at < 0) return;
    else if (change === "remove") ids.splice(at, 1);
    else if (change === "up" || change === "down") {
      const to = Math.min(ids.length - 1, Math.max(0, at + (change === "up" ? -1 : 1)));
      ids.splice(at, 1);
      ids.splice(to, 0, id);
    }
    writeBestSellers(db, ids);
  }));
}

export function getSiteContent(): SiteContent {
  return withCatalog((db) => {
    const rows = db.prepare("SELECT key, value FROM site_content").all() as { key: string; value: string }[];
    const saved = Object.fromEntries(rows.map((row) => [row.key, JSON.parse(row.value)]));
    const section = <K extends keyof SiteContent>(key: K): SiteContent[K] => ({ ...defaultSiteContent[key], ...saved[key] });
    return {
      campaign: section("campaign"), hero: section("hero"),
      bestSellers: section("bestSellers"), assistant: section("assistant"),
    };
  });
}

export function saveSiteContent<K extends keyof SiteContent>(key: K, value: SiteContent[K]) {
  withCatalog((db) => db.prepare(`
    INSERT INTO site_content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, JSON.stringify(value)));
}

export function saveSiteImage(image: StoredImage) {
  return withCatalog((db) => Number(
    db.prepare("INSERT INTO site_images (bytes, type) VALUES (?, ?)").run(image.bytes, image.type).lastInsertRowid,
  ));
}

export function deleteSiteImage(id: number) {
  withCatalog((db) => db.prepare("DELETE FROM site_images WHERE id = ?").run(id));
}

export function getSiteImage(id: number) {
  return withCatalog((db) => db.prepare("SELECT bytes, type FROM site_images WHERE id = ?").get(id) as StoredImage | undefined);
}

const requestDays = 30;

function dropOldRequests(db: DatabaseSync) {
  db.prepare("DELETE FROM requests WHERE created_at < ?").run(new Date(Date.now() - requestDays * 86_400_000).toISOString());
}

export function saveRequest(name: string, productId: string, productName: string) {
  return withCatalog((db) => {
    dropOldRequests(db);
    return Number(db.prepare("INSERT INTO requests (name, product_id, product_name, created_at, notice) VALUES (?, ?, ?, ?, 'pending')")
      .run(name, productId, productName, new Date().toISOString()).lastInsertRowid);
  });
}

export function finishRequest(id: number, notice: string) {
  withCatalog((db) => db.prepare("UPDATE requests SET notice = ? WHERE id = ?").run(notice, id));
}

export type ProductRequest = { id: number; name: string; productId: string; productName: string; createdAt: string; notice: string };

export function listRequests() {
  return withCatalog((db) => {
    dropOldRequests(db);
    return db.prepare(`
      SELECT id, name, product_id AS productId, product_name AS productName, created_at AS createdAt, notice
      FROM requests ORDER BY id DESC
    `).all() as ProductRequest[];
  });
}

export function deleteRequest(id: number) {
  withCatalog((db) => db.prepare("DELETE FROM requests WHERE id = ?").run(id));
}

export function listPriceChanges(limit: number) {
  return withCatalog((db) => db.prepare(`
    SELECT price_history.id, products.name, previous_price_kurus AS previousKurus, price_history.price_kurus AS priceKurus,
      observed_at AS observedAt, reason
    FROM price_history JOIN products ON products.id = price_history.product_id ORDER BY price_history.id DESC LIMIT ?
  `).all(limit) as { id: number; name: string; previousKurus: number | null; priceKurus: number; observedAt: string; reason: string }[]);
}

export function savePanelSession(tokenHash: string, expiresAt: number) {
  withCatalog((db) => transaction(db, () => {
    db.prepare("DELETE FROM panel_sessions WHERE expires_at <= ?").run(Date.now());
    db.prepare("INSERT INTO panel_sessions (token_hash, expires_at) VALUES (?, ?)").run(tokenHash, expiresAt);
  }));
}

export function hasPanelSession(tokenHash: string) {
  return withCatalog((db) => Boolean(
    db.prepare("SELECT 1 FROM panel_sessions WHERE token_hash = ? AND expires_at > ?").get(tokenHash, Date.now()),
  ));
}

export function deletePanelSession(tokenHash: string) {
  withCatalog((db) => db.prepare("DELETE FROM panel_sessions WHERE token_hash = ?").run(tokenHash));
}


function writeQuoteCheck(db: DatabaseSync, startedAt: string, succeeded: boolean) {
  db.prepare(`
    INSERT INTO quote_check (id, started_at, succeeded) VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET started_at = excluded.started_at, succeeded = excluded.succeeded
    WHERE excluded.started_at >= quote_check.started_at
  `).run(startedAt, Number(succeeded));
}

export function recordQuoteFailure(startedAt: string) {
  withCatalog((db) => writeQuoteCheck(db, startedAt, false));
}

export function getQuoteStatus() {
  return withCatalog((db) => ({
    quote: db.prepare("SELECT rate_kurus AS rateKurus, observed_at AS observedAt FROM quote_state WHERE id = 1").get() as
      { rateKurus: number; observedAt: string } | undefined,
    lastCheck: db.prepare("SELECT started_at AS startedAt, succeeded FROM quote_check WHERE id = 1").get() as
      { startedAt: string; succeeded: number } | undefined,
  }));
}
