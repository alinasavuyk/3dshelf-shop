// Карта сайту для Google: усі сторінки, які варто показувати в пошуку.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { CATEGORIES } from '../data/site';
import { getSelections } from '../data/selections';

export const GET: APIRoute = async ({ site }) => {
  const products = await getCollection('products');
  const selections = await getSelections();
  const paths = ['/', '/catalog', ...CATEGORIES.map((c) => `/catalog/${c.slug}`), ...products.map((p) => `/product/${p.id}`), ...selections.map((s) => `/dobirka/${s.id}`), '/delivery', '/returns', '/faq', '/contacts', '/privacy'];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
