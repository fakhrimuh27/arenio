import { NextResponse } from "next/server";
import { createProduct, listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await listProducts();
    return NextResponse.json(
      { products },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/products error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Gagal mengambil data produk dari database.";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Format payload JSON tidak valid." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Data produk tidak valid." },
        { status: 400 }
      );
    }

    const record = body as Record<string, unknown>;
    const rawName = typeof record.name === "string" ? record.name.trim() : "";
    const rawDescription =
      typeof record.description === "string" ? record.description.trim() : "";
    const rawPrice = record.price;
    const parsedPrice =
      typeof rawPrice === "number"
        ? rawPrice
        : typeof rawPrice === "string"
        ? Number(rawPrice.replace(/[^\d.-]/g, ""))
        : NaN;

    if (rawName.length < 3 || rawName.length > 120) {
      return NextResponse.json(
        { error: "Nama produk harus diisi antara 3 hingga 120 karakter." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(parsedPrice) || !Number.isInteger(parsedPrice) || parsedPrice <= 0) {
      return NextResponse.json(
        { error: "Harga produk harus berupa bilangan bulat positif dalam Rupiah." },
        { status: 400 }
      );
    }

    if (parsedPrice > 100_000_000) {
      return NextResponse.json(
        { error: "Harga produk maksimal Rp 100.000.000." },
        { status: 400 }
      );
    }

    if (rawDescription.length < 5 || rawDescription.length > 1000) {
      return NextResponse.json(
        { error: "Deskripsi produk harus diisi antara 5 hingga 1.000 karakter." },
        { status: 400 }
      );
    }

    const product = await createProduct({
      name: rawName,
      price: parsedPrice,
      description: rawDescription,
    });

    return NextResponse.json(
      {
        message: "Produk berhasil disimpan ke database PostgreSQL.",
        product,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/products error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat menyimpan produk ke database.";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
