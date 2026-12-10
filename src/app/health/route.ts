import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    const dbStatus = await checkDatabaseHealth();
    return NextResponse.json(
      {
        status: "ok",
        app: "ARENIO - Katalog Sepatu Pria UMKM",
        database: dbStatus.connected ? "connected" : "disconnected",
        productCount: dbStatus.productCount,
        timestamp,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("GET /health error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Koneksi database PostgreSQL gagal.";

    return NextResponse.json(
      {
        status: "error",
        app: "ARENIO - Katalog Sepatu Pria UMKM",
        database: "disconnected",
        error: message,
        timestamp,
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
