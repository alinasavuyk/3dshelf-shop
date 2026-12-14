// Персоналізація в рядку кошика: ім'я та дата (рядок YYYY-MM-DD з поля дати)
export type CartItem = { id: string; qty: number; color?: string; name?: string; date?: string };
const KEY = '3dshelf-cart';
const MAX_QTY = 20;

export function getCart(): CartItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((i) => i && typeof i.id === 'string' && Number.isInteger(i.qty)) : [];
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {}
  window.dispatchEvent(new Event('cart:change'));
}

// Однакові товари з різним кольором, іменем чи датою це різні рядки кошика
export function addToCart(id: string, qty = 1, color?: string, extra: { name?: string; date?: string } = {}) {
  const name = extra.name?.trim() || undefined;
  const date = extra.date || undefined;
  const items = getCart();
  const found = items.find((i) => i.id === id && i.color === color && i.name === name && i.date === date);
  if (found) found.qty = Math.min(found.qty + qty, MAX_QTY);
  else items.push({ id, qty: Math.min(qty, MAX_QTY), color, name, date });
  saveCart(items);
}

export function cartCount() {
  return getCart().reduce((n, i) => n + i.qty, 0);
}

export type Personal = { name: boolean; nameMax: number; date: boolean; price: number } | null;
export type ProductInfo = { id: string; title: string; price: number; image: string | null; thumb: string | null; inStock: boolean; personal: Personal; colorThumbs?: Record<string, string> };

export async function loadProducts(): Promise<Record<string, ProductInfo>> {
  const res = await fetch('/products.json');
  const list: ProductInfo[] = await res.json();
  return Object.fromEntries(list.map((p) => [p.id, p]));
}

// Ціна за штуку: з доплатою, якщо покупець вписав ім'я чи дату (сервер рахує так само)
export function unitPrice(p: ProductInfo, it: CartItem) {
  return p.price + (p.personal && (it.name || it.date) ? p.personal.price : 0);
}

// «2025-05-12» → «12.05.2025»
export const formatDate = (d: string) => d.split('-').reverse().join('.');

// Підпис персоналізації для кошика й оформлення: «Ім'я: Соломія · Дата: 12.05.2025»
export function personalText(it: CartItem) {
  return [it.name && `Ім'я: ${it.name}`, it.date && `Дата: ${formatDate(it.date)}`].filter(Boolean).join(' · ');
}
