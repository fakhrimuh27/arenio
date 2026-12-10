import ArenioCatalog from "@/components/ArenioCatalog";
import { listProducts, type Product } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialProducts: Product[] = [];
  let initialError: string | null = null;

  try {
    initialProducts = await listProducts();
  } catch (error) {
    initialError =
      error instanceof Error
        ? error.message
        : "Gagal mengambil data produk dari PostgreSQL.";
  }

  return (
    <ArenioCatalog
      initialProducts={initialProducts}
      initialError={initialError}
    />
  );
}
