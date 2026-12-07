import { getCollection } from 'astro:content';
import { imgSrc } from '../data/site';

export async function GET() {
  const products = await getCollection('products');
  const data = products.map((p) => ({
    id: p.id,
    title: p.data.title,
    price: p.data.price,
    image: p.data.images[0] ?? null,
    // маленьке стиснене фото для кошика
    thumb: p.data.images[0] ? imgSrc(p.data.images[0], 160, 160) : null,
    inStock: p.data.inStock,
  }));
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
}
