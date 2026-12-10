"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Menu,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import type { Product } from "@/lib/db";
import {
  formatRupiah,
  resolveShoeCategory,
  resolveShoeImage,
  type ShoeCategory,
} from "@/lib/catalog";

interface ArenioCatalogProps {
  initialProducts: Product[];
  initialError?: string | null;
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface FormNotification {
  type: "success" | "error";
  message: string;
}

const CATEGORY_CARDS: {
  id: Exclude<ShoeCategory, "all">;
  title: string;
  subtitle: string;
  image: string;
}[] = [
  {
    id: "new-arrivals",
    title: "NEW ARRIVALS",
    subtitle: "Siluet terbaru suede & derby",
    image: "/images/cat-new-arrivals.jpg",
  },
  {
    id: "dress-shoes",
    title: "DRESS SHOES",
    subtitle: "Oxford & loafer kulit formal",
    image: "/images/shoe-brown-oxford.jpg",
  },
  {
    id: "boots",
    title: "BOOTS",
    subtitle: "Kulit tangguh bergaya heritage",
    image: "/images/cat-boots.jpg",
  },
];

function ShoeEmblem() {
  return (
    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#14171C] bg-white text-[#14171C]">
      <svg
        viewBox="0 0 32 32"
        className="h-5 w-5"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M4 21.5c0-.8.6-1.5 1.4-1.6l3.9-.6c1.5-.2 2.8-1 3.7-2.2l2.1-2.8c.4-.5 1-.7 1.6-.4l2.7 1.2c.6.3 1.3.4 2 .4h4.2c1.4 0 2.4 1.1 2.4 2.4v2.1c0 .8-.7 1.5-1.5 1.5H5.5C4.7 23 4 22.3 4 21.5Zm1.5 2.5h21a1 1 0 0 1 0 2h-21a1 1 0 1 1 0-2Z" />
      </svg>
    </span>
  );
}

export default function ArenioCatalog({
  initialProducts,
  initialError = null,
}: ArenioCatalogProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [dbError, setDbError] = useState<string | null>(initialError);
  const [selectedCategory, setSelectedCategory] = useState<ShoeCategory>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Form Tambah Produk state
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notification, setNotification] = useState<FormNotification | null>(
    null
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const categoryMatch =
        selectedCategory === "all" ||
        resolveShoeCategory(item.name, item.description) === selectedCategory;

      const searchMatch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);

      return categoryMatch && searchMatch;
    });
  }, [products, selectedCategory, searchQuery]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const totalCartValue = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      ),
    [cartItems]
  );

  async function refreshProducts() {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/products", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal memuat ulang daftar produk.");
      }
      setProducts(Array.isArray(data.products) ? data.products : []);
      setDbError(null);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal terhubung ke API produk.";
      setDbError(message);
    } finally {
      setIsRefreshing(false);
    }
  }

  function handleSelectCategory(cat: ShoeCategory) {
    setSelectedCategory(cat);
    const shopSection = document.getElementById("shop");
    if (shopSection) {
      shopSection.scrollIntoView({ behavior: "smooth" });
    }
  }

  function addToCart(product: Product) {
    setCartItems((prev) => {
      const existing = prev.find((entry) => entry.product.id === product.id);
      if (existing) {
        return prev.map((entry) =>
          entry.product.id === product.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function removeFromCart(productId: number) {
    setCartItems((prev) =>
      prev.filter((entry) => entry.product.id !== productId)
    );
  }

  async function handleSubmitProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotification(null);

    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const numericPrice = Number(price.replace(/[^\d]/g, ""));

    if (trimmedName.length < 3) {
      setNotification({
        type: "error",
        message: "Nama produk minimal harus 3 karakter.",
      });
      return;
    }

    if (!Number.isInteger(numericPrice) || numericPrice <= 0) {
      setNotification({
        type: "error",
        message: "Harga produk harus diisi angka Rupiah yang valid (> 0).",
      });
      return;
    }

    if (trimmedDesc.length < 5) {
      setNotification({
        type: "error",
        message: "Deskripsi produk minimal harus 5 karakter.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
          price: numericPrice,
          description: trimmedDesc,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal menyimpan produk.");
      }

      setName("");
      setPrice("");
      setDescription("");
      setSelectedCategory("all");
      setSearchQuery("");
      setNotification({
        type: "success",
        message: `Produk "${data.product?.name ?? trimmedName}" berhasil disimpan ke PostgreSQL.`,
      });

      await refreshProducts();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan produk.";
      setNotification({
        type: "error",
        message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const parsedPreviewPrice = Number(price.replace(/[^\d]/g, ""));

  return (
    <div id="home" className="min-h-screen flex flex-col bg-white text-[#14171C]">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a
            href="#home"
            className="flex items-center gap-3 focus:outline-none"
            aria-label="ARENIO Home"
          >
            <ShoeEmblem />
            <div className="flex flex-col leading-none">
              <span className="text-xl font-extrabold tracking-[0.14em] text-[#14171C]">
                ARENIO
              </span>
              <span className="text-[10px] font-medium tracking-[0.2em] text-[#6E4226] uppercase">
                Men&apos;s Shoes
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-neutral-700"
          >
            <a
              href="#home"
              className="transition-colors hover:text-[#14171C]"
            >
              Home
            </a>
            <a
              href="#shop"
              className="transition-colors hover:text-[#14171C]"
            >
              Shop
            </a>
            <a
              href="#about"
              className="transition-colors hover:text-[#14171C]"
            >
              About
            </a>
            <a
              href="#contact"
              className="transition-colors hover:text-[#14171C]"
            >
              Contact
            </a>
          </nav>

          {/* Right Actions: Search & Cart */}
          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full p-2 text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-[#14171C]"
              aria-label="Cari produk"
            >
              <Search className="h-4 w-4" />
              <span className="hidden lg:inline text-sm font-medium">Search</span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-[#14171C] transition-colors hover:bg-neutral-100"
              aria-label="Buka keranjang pratinjau"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Cart</span>
              {totalCartCount > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6E4226] px-1.5 text-[11px] font-bold text-white">
                  {totalCartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-lg p-2 text-neutral-700 hover:bg-neutral-100 md:hidden"
              aria-label="Buka menu navigasi"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Search Bar */}
        {searchOpen && (
          <div className="border-t border-neutral-100 bg-neutral-50/80 py-3">
            <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
              <Search className="h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari model sepatu ARENIO (contoh: Oxford, Loafer, Derby, Boots)..."
                className="w-full bg-transparent text-sm text-[#14171C] placeholder:text-neutral-400 focus:outline-none"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs font-medium text-neutral-500 hover:text-[#14171C]"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-neutral-100 bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium text-neutral-700">
              <a
                href="#home"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-neutral-100"
              >
                Home
              </a>
              <a
                href="#shop"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-neutral-100"
              >
                Shop
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-neutral-100"
              >
                About
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-neutral-100"
              >
                Contact
              </a>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-6 pb-6 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl bg-[#EDEDED]">
            <div className="grid grid-cols-1 items-center md:grid-cols-12">
              <div className="md:col-span-7">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EDEDED]">
                  <Image
                    src="/images/hero-oxford.jpg"
                    alt="Sepatu kulit pria ARENIO Oxford cokelat tua"
                    fill
                    priority
                    className="object-cover object-center"
                  />
                </div>
              </div>

              <div className="px-6 pb-10 pt-2 text-center md:col-span-5 md:py-12 md:pr-12 md:pl-4 md:text-left">
                <p className="mb-2 text-xs font-bold tracking-[0.22em] text-[#6E4226] uppercase">
                  ARENIO Craftsmanship • Handcrafted in Indonesia
                </p>
                <h1 className="text-3xl font-extrabold tracking-tight text-[#14171C] uppercase sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
                  STEP INTO YOUR STYLE
                </h1>
                <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
                  Temukan tren terbaru sepatu kulit pria dengan siluet modern,
                  jahitan presisi, dan kenyamanan sepanjang hari.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                  <a
                    href="#shop"
                    className="inline-flex items-center justify-center rounded-lg bg-[#14171C] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#6E4226]"
                  >
                    Shop Now
                  </a>
                  <a
                    href="#tambah-produk"
                    className="inline-flex items-center justify-center rounded-lg border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-[#14171C] transition-colors hover:border-[#14171C]"
                  >
                    + Tambah Produk
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three Product Categories */}
        <section
          aria-label="Kategori Produk"
          className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {CATEGORY_CARDS.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`group overflow-hidden rounded-xl bg-[#EDEDED] text-center transition-all hover:-translate-y-0.5 hover:shadow-md focus:outline-none ${
                    isActive
                      ? "ring-2 ring-[#6E4226] ring-offset-2"
                      : "ring-1 ring-transparent"
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EDEDED]">
                    <Image
                      src={cat.image}
                      alt={cat.title}
                      fill
                      className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="px-4 pt-2 pb-5">
                    <h2 className="text-sm font-bold tracking-[0.14em] text-[#14171C] uppercase sm:text-base">
                      {cat.title}
                    </h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      {cat.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Featured Collection (Database Catalog) */}
        <section
          id="shop"
          className="mx-auto max-w-6xl px-4 pt-14 pb-12 sm:px-6 lg:px-8"
        >
          <div className="text-center">
            <h2 className="text-2xl font-extrabold tracking-[0.08em] text-[#14171C] uppercase sm:text-3xl">
              FEATURED COLLECTION
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-neutral-500">
              Seluruh produk ditampilkan secara langsung dari database PostgreSQL.
            </p>
          </div>

          {/* Filter & Action Toolbar */}
          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-b border-neutral-200 pb-5 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(
                [
                  { key: "all", label: "Semua Produk" },
                  { key: "new-arrivals", label: "New Arrivals" },
                  { key: "dress-shoes", label: "Dress Shoes" },
                  { key: "boots", label: "Boots" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSelectedCategory(tab.key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    selectedCategory === tab.key
                      ? "bg-[#14171C] text-white"
                      : "bg-[#F3F4F6] text-neutral-700 hover:bg-neutral-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-neutral-500">
              <span>
                Menampilkan{" "}
                <strong className="text-[#14171C]">
                  {filteredProducts.length}
                </strong>{" "}
                dari {products.length} produk
              </span>
              <button
                type="button"
                onClick={refreshProducts}
                disabled={isRefreshing}
                className="rounded-md border border-neutral-200 px-2.5 py-1 font-medium text-neutral-700 transition-colors hover:border-[#14171C] disabled:opacity-50"
              >
                {isRefreshing ? "Memuat..." : "Refresh"}
              </button>
            </div>
          </div>

          {/* Database Connection Alert */}
          {dbError && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">
                  Koneksi PostgreSQL belum aktif atau bermasalah
                </p>
                <p className="mt-1 text-amber-800">{dbError}</p>
                <p className="mt-2 text-xs text-amber-700">
                  Pastikan environment variable{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                    DATABASE_URL
                  </code>{" "}
                  sudah diatur pada <code className="font-mono">.env.local</code>{" "}
                  atau Vercel Environment Variables, lalu periksa{" "}
                  <a href="/health" className="underline font-semibold">
                    /health
                  </a>
                  .
                </p>
              </div>
            </div>
          )}

          {/* 3-Column Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-neutral-300 bg-[#FAFAFA] px-6 py-14 text-center">
              <p className="text-base font-semibold text-[#14171C]">
                Belum ada produk yang sesuai filter.
              </p>
              <p className="mt-1 text-sm text-neutral-500">
                Ubah kata kunci pencarian, pilih kategori lain, atau tambahkan
                produk baru melalui formulir di bawah.
              </p>
              {(selectedCategory !== "all" || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                  }}
                  className="mt-4 rounded-lg bg-[#14171C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6E4226]"
                >
                  Reset Filter
                </button>
              )}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const imageSrc = resolveShoeImage(
                  product.name,
                  product.description,
                  product.id
                );
                return (
                  <article
                    key={product.id}
                    className="group flex flex-col justify-between rounded-xl border border-neutral-100 bg-white p-3 transition-all hover:border-neutral-200 hover:shadow-sm"
                  >
                    <div>
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#EDEDED]">
                        <Image
                          src={imageSrc}
                          alt={product.name}
                          fill
                          className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>

                      <div className="mt-4 px-1 text-center">
                        <h3 className="text-sm font-bold tracking-[0.06em] text-[#14171C] uppercase sm:text-base">
                          {product.name}
                        </h3>
                        <p className="mt-1.5 text-base font-bold text-[#6E4226]">
                          {formatRupiah(product.price)}
                        </p>
                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-neutral-600 sm:text-sm">
                          {product.description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 px-1 pt-2">
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="flex w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-[#FAFAFA] px-4 py-2.5 text-xs font-semibold text-[#14171C] transition-colors hover:border-[#14171C] hover:bg-[#14171C] hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add to Cart</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Form Tambah Produk */}
        <section
          id="tambah-produk"
          className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="rounded-2xl border border-neutral-200 bg-[#F7F7F7] p-6 sm:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <span className="inline-block rounded-full bg-[#6E4226]/10 px-3 py-1 text-[11px] font-bold tracking-[0.16em] text-[#6E4226] uppercase">
                  Manajemen Katalog
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#14171C] sm:text-3xl">
                  Tambah Produk Sepatu
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                  Tambahkan koleksi sepatu pria terbaru ke katalog UMKM ARENIO.
                  Setiap data disimpan langsung ke database PostgreSQL melalui
                  server-side API sehingga tetap tersimpan meski halaman
                  di-refresh atau aplikasi di-deploy ulang.
                </p>

                <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-4 text-xs text-neutral-600">
                  <p className="font-semibold text-[#14171C]">
                    Informasi Teknis Penyimpanan
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    <li>
                      • Tabel PostgreSQL:{" "}
                      <code className="rounded bg-neutral-100 px-1 py-0.5 font-mono text-[#14171C]">
                        products
                      </code>
                    </li>
                    <li>
                      • Endpoint API:{" "}
                      <code className="rounded bg-neutral-100 px-1 py-0.5 font-mono text-[#14171C]">
                        POST /api/products
                      </code>
                    </li>
                    <li>
                      • Health Check:{" "}
                      <a
                        href="/health"
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono font-semibold text-[#6E4226] underline"
                      >
                        GET /health
                      </a>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-7">
                <form
                  onSubmit={handleSubmitProduct}
                  className="rounded-xl border border-neutral-200 bg-white p-6 shadow-xs sm:p-8"
                  noValidate
                >
                  {notification && (
                    <div
                      role="alert"
                      className={`mb-5 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${
                        notification.type === "success"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-red-200 bg-red-50 text-red-900"
                      }`}
                    >
                      {notification.type === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      )}
                      <span>{notification.message}</span>
                    </div>
                  )}

                  <div className="space-y-5">
                    <div>
                      <label
                        htmlFor="product-name"
                        className="block text-xs font-bold tracking-[0.08em] text-[#14171C] uppercase"
                      >
                        Nama Produk
                      </label>
                      <input
                        id="product-name"
                        name="name"
                        type="text"
                        required
                        maxLength={120}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Contoh: Arenio Cognac Chelsea Boots"
                        className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm text-[#14171C] placeholder:text-neutral-400 focus:border-[#6E4226] focus:outline-none focus:ring-2 focus:ring-[#6E4226]/20"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="product-price"
                          className="block text-xs font-bold tracking-[0.08em] text-[#14171C] uppercase"
                        >
                          Harga Produk (Rupiah)
                        </label>
                        {parsedPreviewPrice > 0 && (
                          <span className="text-xs font-semibold text-[#6E4226]">
                            {formatRupiah(parsedPreviewPrice)}
                          </span>
                        )}
                      </div>
                      <input
                        id="product-price"
                        name="price"
                        type="number"
                        required
                        min={1000}
                        step={1000}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="Contoh: 750000"
                        className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm text-[#14171C] placeholder:text-neutral-400 focus:border-[#6E4226] focus:outline-none focus:ring-2 focus:ring-[#6E4226]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="product-description"
                        className="block text-xs font-bold tracking-[0.08em] text-[#14171C] uppercase"
                      >
                        Deskripsi Produk
                      </label>
                      <textarea
                        id="product-description"
                        name="description"
                        required
                        rows={4}
                        maxLength={1000}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Jelaskan bahan kulit, model sepatu, kenyamanan sol, dan keunggulan produk..."
                        className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm text-[#14171C] placeholder:text-neutral-400 focus:border-[#6E4226] focus:outline-none focus:ring-2 focus:ring-[#6E4226]/20"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#14171C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#6E4226] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Menyimpan Produk...</span>
                        </>
                      ) : (
                        <span>Simpan Produk</span>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* About & Contact Sections */}
        <section
          id="about"
          className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 gap-8 border-t border-neutral-200 pt-12 md:grid-cols-2">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-[#6E4226] uppercase">
                Tentang UMKM
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#14171C]">
                Kualitas Kulit Lokal, Desain Minimalis Modern
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-neutral-600">
                <strong>ARENIO</strong> adalah brand UMKM sepatu pria yang
                memadukan keahlian perajin kulit lokal dengan estetika minimalis
                kontemporer. Setiap pasang Oxford, Loafer, Derby, dan Boots
                dirancang untuk menemani langkah profesional maupun kasual Anda
                dengan ketahanan tinggi.
              </p>
            </div>

            <div
              id="contact"
              className="rounded-2xl bg-[#EDEDED] p-6 sm:p-8"
            >
              <p className="text-xs font-bold tracking-[0.2em] text-[#6E4226] uppercase">
                Hubungi Kami
              </p>
              <h3 className="mt-2 text-xl font-bold text-[#14171C]">
                Showroom & Workshop ARENIO
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-neutral-700">
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6E4226]" />
                  <span>
                    Jl. Surya Kencana No. 18, Pamulang, Tangerang Selatan,
                    Banten
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-[#6E4226]" />
                  <span>hello@arenio-footwear.id</span>
                </li>
                <li className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[#6E4226]" />
                  <span>+62 812-0000-2410</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* Footer dengan Identitas Mahasiswa */}
      <footer className="border-t border-neutral-800 bg-[#14171C] text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:items-center">
            <div>
              <p className="text-lg font-extrabold tracking-[0.16em]">ARENIO</p>
              <p className="mt-1 text-xs text-neutral-400">
                Katalog Produk UMKM Sepatu Pria • Next.js & PostgreSQL on Vercel
              </p>
            </div>

            <div className="rounded-xl border border-neutral-800 bg-white/5 px-5 py-4 text-xs leading-relaxed text-neutral-200">
              <p className="font-semibold text-white">
                Identitas Mahasiswa — Tugas Cloud Computing
              </p>
              <div className="mt-1.5 grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                <span>Brand: ARENIO</span>
                <span>Nama: Muhammad Fakhri</span>
                <span>NIM: 241011701106</span>
                <span>Program Studi: Sistem Informasi</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-400 md:justify-end">
              <a href="#home" className="hover:text-white">
                Home
              </a>
              <a href="#shop" className="hover:text-white">
                Shop
              </a>
              <a href="/health" className="hover:text-white">
                /health
              </a>
              <a href="/api/products" className="hover:text-white">
                /api/products
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Lightweight Cart Preview Drawer (No Checkout / Payment) */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#14171C]" />
                <h2 className="text-base font-bold text-[#14171C]">
                  Ringkasan Pilihan ({totalCartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-[#14171C]"
                aria-label="Tutup panel"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {cartItems.length === 0 ? (
                <div className="py-16 text-center text-sm text-neutral-500">
                  Belum ada sepatu yang dipilih. Klik{" "}
                  <strong>Add to Cart</strong> pada produk di katalog untuk
                  menyimpan daftar pilihan Anda.
                </div>
              ) : (
                <ul className="space-y-4">
                  {cartItems.map(({ product, quantity }) => (
                    <li
                      key={product.id}
                      className="flex items-center gap-4 rounded-xl border border-neutral-200 p-3"
                    >
                      <Image
                        src={resolveShoeImage(
                          product.name,
                          product.description,
                          product.id
                        )}
                        alt={product.name}
                        width={80}
                        height={64}
                        className="h-16 w-20 rounded-lg bg-[#EDEDED] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#14171C]">
                          {product.name}
                        </p>
                        <p className="text-xs font-semibold text-[#6E4226]">
                          {formatRupiah(product.price)} × {quantity}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Hapus ${product.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-neutral-200 bg-neutral-50 px-6 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-600">Estimasi Total</span>
                <span className="text-base font-extrabold text-[#14171C]">
                  {formatRupiah(totalCartValue)}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-neutral-500">
                Mode pratinjau katalog (tidak menggunakan sistem checkout atau
                pembayaran).
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
