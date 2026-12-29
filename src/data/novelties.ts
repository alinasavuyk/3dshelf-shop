// Новинки: товари за датою додавання (поле added), від найновіших.
// Блок «Новинки» на головній і значок «Новинка» на картці товару.
import { getCollection, type CollectionEntry } from 'astro:content';
import { NEW_DAYS, NEW_MAX } from './site';

type Product = CollectionEntry<'products'>;

/** Порядок «Спочатку нові»: за датою додавання, товари без дати в кінці, однакові дати за назвою. */
export function byNewest(a: Product, b: Product): number {
  return (b.data.added ?? '').localeCompare(a.data.added ?? '') || a.data.title.localeCompare(b.data.title, 'uk');
}

/** Товари з датою додавання, найновіші першими (товари без дати не потрапляють). */
export async function getNewest(): Promise<Product[]> {
  const all = await getCollection('products');
  return all.filter((p) => p.data.added).sort(byNewest);
}

function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Для товарів, які зараз «Новинка»: id → останній день показу значка (YYYY-MM-DD).
 * Лише NEW_MAX найновіших і не старші за NEW_DAYS днів на момент збірки.
 * У браузері дата перевіряється ще раз, тож значок зникає вчасно і без нової публікації.
 */
export async function getNewBadges(): Promise<Map<string, string>> {
  const today = new Date().toISOString().slice(0, 10);
  const map = new Map<string, string>();
  for (const p of (await getNewest()).slice(0, NEW_MAX)) {
    const until = addDays(p.data.added!, NEW_DAYS - 1);
    if (until >= today) map.set(p.id, until);
  }
  return map;
}
