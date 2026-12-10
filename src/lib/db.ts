import { Pool } from "pg";

export interface Product {
  id: number;
  name: string;
  price: number;
  description: string;
  created_at: string;
}

const SEED_PRODUCTS = [
  {
    name: "Arenio Heritage Brown Oxford",
    price: 789000,
    description:
      "Sepatu formal cap-toe Oxford berbahan kulit sapi full-grain cokelat klasik dengan jahitan presisi dan sol anti-slip.",
  },
  {
    name: "Arenio Classic Black Loafers",
    price: 649000,
    description:
      "Penny loafer kulit hitam dengan finishing matte elegan, ringan dan nyaman untuk gaya smart-casual maupun kantor.",
  },
  {
    name: "Arenio Suede Brown Derby",
    price: 699000,
    description:
      "Sepatu Derby berbahan suede cokelat hangat dengan siluet modern yang serbaguna untuk aktivitas harian berkelas.",
  },
  {
    name: "Arenio Nusantara Tan Derby",
    price: 725000,
    description:
      "Koleksi New Arrivals dengan material suede tan lembut, konstruksi insole empuk, dan sol berjahit rapi.",
  },
  {
    name: "Arenio Highland Lace Boots",
    price: 949000,
    description:
      "Boots kulit dark espresso dengan 7 eyelet kokoh dan outsole bertekstur tangguh untuk gaya urban maupun outdoor.",
  },
  {
    name: "Arenio Executive Dark Oxford",
    price: 829000,
    description:
      "Dress shoes Oxford cokelat tua dengan profil ramping dan bantalan tumit ergonomis untuk acara formal.",
  },
];

const globalForPg = globalThis as unknown as {
  arenioPool?: Pool;
  arenioInitPromise?: Promise<void>;
};

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "Environment variable DATABASE_URL belum dikonfigurasi. Tambahkan DATABASE_URL di .env.local atau Environment Variables Vercel."
    );
  }
  return url;
}

function normalizeConnectionString(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const sslmode = parsed.searchParams.get("sslmode");
    if (
      sslmode &&
      ["prefer", "require", "verify-ca"].includes(sslmode) &&
      !parsed.searchParams.has("uselibpqcompat")
    ) {
      parsed.searchParams.set("uselibpqcompat", "true");
      return parsed.toString();
    }
  } catch {
    // Gunakan rawUrl apa adanya jika bukan format URL standar
  }
  return rawUrl;
}

function getSslOption(connectionString: string) {
  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");
  if (isLocal && !connectionString.includes("sslmode=require")) {
    return false;
  }
  return { rejectUnauthorized: false };
}

export function getPool(): Pool {
  if (!globalForPg.arenioPool) {
    const rawUrl = getDatabaseUrl();
    const connectionString = normalizeConnectionString(rawUrl);
    globalForPg.arenioPool = new Pool({
      connectionString,
      ssl: getSslOption(connectionString),
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  }
  return globalForPg.arenioPool;
}

export async function ensureDatabaseInitialized(): Promise<void> {
  if (globalForPg.arenioInitPromise) {
    return globalForPg.arenioInitPromise;
  }

  globalForPg.arenioInitPromise = (async () => {
    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query("SELECT pg_advisory_lock(724910)");
      await client.query(`
        CREATE TABLE IF NOT EXISTS products (
          id SERIAL PRIMARY KEY,
          name VARCHAR(120) NOT NULL,
          price INTEGER NOT NULL CHECK (price > 0),
          description TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      const { rows } = await client.query<{ count: number }>(
        "SELECT COUNT(*)::int AS count FROM products"
      );

      if (rows[0]?.count === 0) {
        for (const item of SEED_PRODUCTS) {
          await client.query(
            "INSERT INTO products (name, price, description) VALUES ($1, $2, $3)",
            [item.name, item.price, item.description]
          );
        }
      }
    } finally {
      await client.query("SELECT pg_advisory_unlock(724910)").catch(() => {});
      client.release();
    }
  })().catch((err) => {
    globalForPg.arenioInitPromise = undefined;
    throw err;
  });

  return globalForPg.arenioInitPromise;
}

export async function listProducts(): Promise<Product[]> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const { rows } = await pool.query<{
    id: number;
    name: string;
    price: number;
    description: string;
    created_at: Date | string;
  }>(
    "SELECT id, name, price, description, created_at FROM products ORDER BY created_at DESC, id DESC"
  );

  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    price: Number(row.price),
    description: row.description,
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  }));
}

export async function createProduct(input: {
  name: string;
  price: number;
  description: string;
}): Promise<Product> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  const { rows } = await pool.query<{
    id: number;
    name: string;
    price: number;
    description: string;
    created_at: Date | string;
  }>(
    "INSERT INTO products (name, price, description) VALUES ($1, $2, $3) RETURNING id, name, price, description, created_at",
    [input.name, input.price, input.description]
  );

  const row = rows[0];
  return {
    id: Number(row.id),
    name: row.name,
    price: Number(row.price),
    description: row.description,
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  productCount: number;
}> {
  await ensureDatabaseInitialized();
  const pool = getPool();
  await pool.query("SELECT 1");
  const { rows } = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM products"
  );
  return {
    connected: true,
    productCount: rows[0]?.count ?? 0,
  };
}
