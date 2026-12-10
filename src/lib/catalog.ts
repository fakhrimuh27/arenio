export type ShoeCategory = "all" | "new-arrivals" | "dress-shoes" | "boots";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function resolveShoeImage(name: string, description: string, id: number): string {
  const text = `${name} ${description}`.toLowerCase();

  if (text.includes("boot") || text.includes("highland") || text.includes("chelsea")) {
    return "/images/cat-boots.jpg";
  }
  if (text.includes("loafer") || text.includes("slip") || text.includes("hitam") || text.includes("black")) {
    return "/images/shoe-black-loafer.jpg";
  }
  if (text.includes("tan") || text.includes("nusantara") || text.includes("baru") || text.includes("arrival")) {
    return "/images/cat-new-arrivals.jpg";
  }
  if (text.includes("derby") || text.includes("suede")) {
    return "/images/shoe-brown-derby.jpg";
  }
  if (text.includes("executive") || text.includes("dark") || text.includes("tua")) {
    return "/images/hero-oxford.jpg";
  }
  if (text.includes("oxford") || text.includes("dress") || text.includes("formal")) {
    return "/images/shoe-brown-oxford.jpg";
  }

  const fallbacks = [
    "/images/shoe-brown-oxford.jpg",
    "/images/shoe-black-loafer.jpg",
    "/images/shoe-brown-derby.jpg",
    "/images/cat-new-arrivals.jpg",
    "/images/cat-boots.jpg",
  ];
  return fallbacks[Math.abs(id) % fallbacks.length];
}

export function resolveShoeCategory(name: string, description: string): Exclude<ShoeCategory, "all"> {
  const text = `${name} ${description}`.toLowerCase();
  if (text.includes("boot") || text.includes("chelsea") || text.includes("highland")) {
    return "boots";
  }
  if (
    text.includes("arrival") ||
    text.includes("terbaru") ||
    text.includes("suede") ||
    text.includes("tan") ||
    text.includes("derby")
  ) {
    return "new-arrivals";
  }
  return "dress-shoes";
}
