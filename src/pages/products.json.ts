import { getCollection } from 'astro:content';
import { imgSrc } from '../data/site';

// Список товарів для кошика, оформлення й сервера замовлень (ціни на сервері беруться звідси)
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
    // мініатюри кольорів, у яких є власне фото: кошик показує фото обраного кольору
    colorThumbs: Object.fromEntries(Object.entries(p.data.colorPhoto).map(([c, i]) => [c, imgSrc(p.data.images[i], 160, 160)])),
    // персоналізація: що можна вписати і скільки коштує (null, якщо вимкнена)
    personal: p.data.personal,
  }));
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
}
