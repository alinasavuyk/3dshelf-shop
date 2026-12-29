// Тут змінюються контакти та спільні налаштування сайту
export const SITE = {
  name: '3DShelf.shop',
  telegram: 'shelf3d_ua', // нік без @, наприклад: alina_3d
  tiktok: '3dshelf.shop',
  instagram: '3dshelf.shop', // нік без @; якщо порожньо, іконка не показується
  viber: '+380956383647', // номер для кнопки Viber (сам номер на сайті текстом не показується)
  city: 'Кременчук',
  // Cloudflare Web Analytics (статистика відвідувань, без cookies). Токен не секретний: він видно в коді сторінки.
  // Кабінет: dash.cloudflare.com → Analytics & Logs → Web Analytics. Порожньо = статистика вимкнена.
  cfAnalytics: 'ab1ce78568114ef7a0a4958961dea423',
  // Cloudflare Turnstile (захист форми замовлення від ботів): Site Key, він публічний. Secret Key лише в Netlify (TURNSTILE_SECRET_KEY).
  // Порожньо = віконце не показується.
  turnstileSiteKey: '0x4AAAAAAGvE0dfvLTzSHHo6',
};

export const viberUrl = (phone: string) => `viber://chat?number=${encodeURIComponent(phone)}`;

// Посилання на соцмережі й месенджери (порожній нік або номер: пункт не показується)
export const SOCIALS = [
  SITE.telegram && { icon: 'tg', name: 'Telegram', href: `https://t.me/${SITE.telegram}`, note: 'Найшвидше відповідаємо тут' },
  SITE.viber && { icon: 'viber', name: 'Viber', href: viberUrl(SITE.viber), note: 'Відкриється чат у Viber' },
  SITE.instagram && { icon: 'ig', name: 'Instagram', href: `https://www.instagram.com/${SITE.instagram}/`, note: 'Новинки й процес друку' },
  SITE.tiktok && { icon: 'tt', name: 'TikTok', href: `https://www.tiktok.com/@${SITE.tiktok}`, note: 'Відео з друку' },
].filter(Boolean) as { icon: 'tg' | 'viber' | 'ig' | 'tt'; name: string; href: string; note: string }[];

// Умови магазину: використовуються на сторінках «Доставка й оплата», «Повернення», FAQ і на сторінці товару
// Новинки: значок «Новинка» мають лише NEW_MAX найновіших товарів і лише NEW_DAYS днів від дати додавання
export const NEW_DAYS = 30;
export const NEW_MAX = 8;

export const TERMS = {
  shipInStock: '1–2 робочі дні',
  shipToOrder: '3–7 робочих днів',
  returnDays: 14,
};

export const CATEGORIES = [
  { slug: 'toys', name: 'Іграшки', text: 'Дракончики, конструктори, головоломки', bg: '#FFE3CF' },
  { slug: 'organizers', name: 'Органайзери', text: 'Підставки для ручок, кабелів, дрібниць', bg: '#D6F3F0' },
  { slug: 'decor', name: 'Декор', text: "Вази, кашпо, фігурки для інтер'єру", bg: '#E6DDFF' },
  { slug: 'keychains', name: 'Брелоки', text: 'З іменем, логотипом, на подарунок', bg: '#FFD9E8' },
  { slug: 'clickers', name: 'Клікери', text: 'Антистрес-клікери й фіджети', bg: '#FFF1B8' },
  { slug: 'other', name: 'Інше', text: 'Усе, що не ввійшло в інші категорії', bg: '#E2ECFF' },
] as const;

// Фото з Cloudinary: адреса виду https://res.cloudinary.com/<cloud>/image/upload/[обробки/]v123/назва.jpg.
// Після обробок, які зробила власниця в Cloudinary (наприклад, ручна обрізка c_crop),
// додаємо свою: розмір, формат (f_auto: WebP/AVIF) і якість (q_auto).
const TRANSFORM = /^[a-z]{1,3}_[^/]*$/;
function cloudinarySrc(url: string, w?: number, h?: number) {
  const [base, rest] = url.split('/image/upload/');
  const parts = rest.split('/');
  let i = 0;
  while (i < parts.length - 1 && TRANSFORM.test(parts[i]) && !/^v\d+$/.test(parts[i])) i++;
  const ours = ['f_auto', 'q_auto', w && `w_${w}`, h && `h_${h}`, w && h ? 'c_fill,g_auto' : w && 'c_limit']
    .filter(Boolean)
    .join(',');
  parts.splice(i, 0, ours);
  return `${base}/image/upload/${parts.join('/')}`;
}

// Адреса фото товару. Варіанти:
// - з Cloudinary (повна адреса https://res.cloudinary.com/...): стискає Cloudinary;
// - з сайту: повний шлях (/images/products/x.jpg) або лише назва файлу (x.jpg) у старих товарах,
//   їх зменшує й стискає Netlify Image CDN (https://docs.netlify.com/build/image-cdn/overview/).
// w, h задають розмір; якщо є обидва, фото обрізається під цю форму.
// У `npm run dev` Netlify CDN немає, тому там для фото з сайту показуємо оригінал.
export function imgSrc(img: string, w?: number, h?: number) {
  if (img.startsWith('https://res.cloudinary.com/') && img.includes('/image/upload/')) return cloudinarySrc(img, w, h);
  const path = img.startsWith('/') ? img : `/images/products/${img}`;
  if (import.meta.env.DEV || !w) return path;
  const params = new URLSearchParams({ url: path, w: String(w) });
  if (h) {
    params.set('h', String(h));
    params.set('fit', 'cover');
  }
  return `/.netlify/images?${params}`;
}

// Набір розмірів для srcset: браузер сам обере потрібний (телефон менший, комп'ютер більший).
// ratio = висота / ширина (наприклад 4 / 3 для рамки 3:4): фото обрізається під цю форму.
export const imgSrcset = (img: string, widths: number[], ratio?: number) =>
  import.meta.env.DEV && !img.startsWith('https://')
    ? undefined
    : widths.map((w) => `${imgSrc(img, w, ratio ? Math.round(w * ratio) : undefined)} ${w}w`).join(', ');

export const categoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug);

// «1 товар», «2 товари», «5 товарів»
export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}
export const productsCount = (n: number) => `${n} ${plural(n, 'товар', 'товари', 'товарів')}`;
