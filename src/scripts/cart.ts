export type CartItem = { id: string; qty: number; color?: string };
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

export function addToCart(id: string, qty = 1, color?: string) {
  const items = getCart();
  const found = items.find((i) => i.id === id && i.color === color);
  if (found) found.qty = Math.min(found.qty + qty, MAX_QTY);
  else items.push({ id, qty: Math.min(qty, MAX_QTY), color });
  saveCart(items);
}

export function cartCount() {
  return getCart().reduce((n, i) => n + i.qty, 0);
}

export type ProductInfo = { id: string; title: string; price: number; image: string | null; thumb: string | null; inStock: boolean };

export async function loadProducts(): Promise<Record<string, ProductInfo>> {
  const res = await fetch('/products.json');
  const list: ProductInfo[] = await res.json();
  return Object.fromEntries(list.map((p) => [p.id, p]));
}
