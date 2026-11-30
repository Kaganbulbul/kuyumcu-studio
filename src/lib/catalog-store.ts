import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { products } from "./catalog.ts";
import { categories } from "./categories.ts";
import { evaluatePrice } from "./pricing.ts";
import { demoPricing } from "./demo-pricing.ts";

// Prices return to the target this often, without waiting for the threshold band.
const refreshIntervalMs = 10 * 60 * 1000;
// Scheduled checks may start slightly early.
const refreshToleranceMs = 30 * 1000;

export type CatalogProduct = (typeof products)[number] & {
  priceKurus: number | null;
  hasPhoto: boolean;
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

const publicProductFields = `id, name, category, material, description, price_kurus AS priceKurus,
  photo IS NOT NULL AS hasPhoto, weight_mg AS weightMilligrams, purity_millesimal AS purityMillesimal`;

export function listCatalogProducts() {
  return withCatalog((db) => {
    const rows = db.prepare(`SELECT ${publicProductFields} FROM products WHERE published = 1 ORDER BY rowid`).all();
    // SQLite rows have a null prototype. Client components need plain objects.
    const list = rows.map((row) => ({ ...row, hasPhoto: Boolean(row.hasPhoto) }) as CatalogProduct);
    return list.sort((a, b) => categories.indexOf(a.category) - categories.indexOf(b.category));
  });
}

export function getCatalogProduct(id: string) {
  return withCatalog((db) => {
    const row = db.prepare(`SELECT ${publicProductFields} FROM products WHERE id = ? AND published = 1`).get(id);
    return row ? { ...row, hasPhoto: Boolean(row.hasPhoto) } as CatalogProduct : undefined;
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
  return withCatalog((db) => db.prepare(`SELECT ${adminProductFields} FROM products ORDER BY rowid`).all() as unknown as AdminProduct[]);
}

export function getAdminProduct(id: string) {
  return withCatalog((db) => db.prepare(`SELECT ${adminProductFields} FROM products WHERE id = ?`).get(id) as AdminProduct | undefined);
}

export type ShopSettings = {
  whatsapp: string;
  address: string;
  website: string;
  phone: string;
  email: string;
  legalName: string;
  history: string;
};

export function getShopSettings(): ShopSettings {
  return withCatalog((db) => {
    const row = db.prepare(`
      SELECT whatsapp, address, website, phone, email, legal_name AS legalName, history
      FROM shop_settings WHERE id = 1
    `).get() as ShopSettings | undefined;
    // SQLite rows have a null prototype. Client components need plain objects.
    return row ? { ...row } : { whatsapp: "", address: "", website: "", phone: "", email: "", legalName: "", history: "" };
  });
}

export function saveShopSettings(settings: ShopSettings) {
  withCatalog((db) => db.prepare(`
    INSERT INTO shop_settings (id, whatsapp, address, website, phone, email, legal_name, history)
    VALUES (1, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET whatsapp = excluded.whatsapp, address = excluded.address,
      website = excluded.website, phone = excluded.phone, email = excluded.email,
      legal_name = excluded.legal_name, history = excluded.history
  `).run(
    settings.whatsapp, settings.address, settings.website, settings.phone,
    settings.email, settings.legalName, settings.history,
  ));
}

type Photo = { bytes: Uint8Array; type: "image/jpeg" | "image/png" | "image/webp" };
type ProductChanges = {
  name: string;
  category: string;
  material: string;
  description: string;
  published: boolean;
  pricing: Pick<PriceRow, "weightMilligrams" | "purityMillesimal" | "additionalMillesimal"> | null;
  photo?: Photo | null;
};

export function saveCatalogProduct(id: string | undefined, revision: number, changes: ProductChanges) {
  return withCatalog((db) => transaction(db, () => {
    const previous = id ? db.prepare(`SELECT ${adminProductFields} FROM products WHERE id = ?`).get(id) as AdminProduct | undefined : undefined;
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
    if (changes.photo !== undefined) {
      db.prepare("UPDATE products SET photo = ?, photo_type = ? WHERE id = ?").run(
        changes.photo?.bytes ?? null, changes.photo?.type ?? null, productId,
      );
    }
    if (quote && price !== null && price !== (previous?.priceKurus ?? null)) {
      db.prepare(`
        INSERT INTO price_history (product_id, previous_price_kurus, price_kurus, rate_kurus, observed_at, reason)
        VALUES (?, ?, ?, ?, ?, 'panel')
      `).run(productId, previous?.priceKurus ?? null, price, quote.rate_kurus, new Date().toISOString());
    }
    return productId;
  }));
}

export function getProductPhoto(id: string, includeDraft: boolean) {
  return withCatalog((db) => db.prepare(`
    SELECT photo AS bytes, photo_type AS type FROM products
    WHERE id = ? AND photo IS NOT NULL AND (published = 1 OR ? = 1)
  `).get(id, Number(includeDraft)) as Photo | undefined);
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
