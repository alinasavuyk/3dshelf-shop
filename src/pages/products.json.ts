import { getCollection } from 'astro:content';

export async function GET() {
  const products = await getCollection('products');
  const data = products.map((p) => ({
    id: p.id,
    title: p.data.title,
    price: p.data.price,
    image: p.data.images[0] ?? null,
    inStock: p.data.inStock,
  }));
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
}
