// Тут змінюються контакти та спільні налаштування сайту
export const SITE = {
  name: '3DShelf.shop',
  telegram: 'alina_bondarenko07', // нік без @, наприклад: alina_3d
  tiktok: '3dshelf.shop',
};

export const CATEGORIES = [
  { slug: 'toys', name: 'Іграшки', text: 'Дракончики, конструктори, головоломки', bg: '#FFE3CF' },
  { slug: 'organizers', name: 'Органайзери', text: 'Підставки для ручок, кабелів, дрібниць', bg: '#D6F3F0' },
  { slug: 'decor', name: 'Декор', text: "Вази, кашпо, фігурки для інтер'єру", bg: '#E6DDFF' },
  { slug: 'keychains', name: 'Брелоки', text: 'З іменем, логотипом, на подарунок', bg: '#FFD9E8' },
] as const;

// Адреса фото товару: з адмінки приходить повний шлях (/images/products/x.jpg),
// у старих товарах може бути лише назва файлу (x.jpg)
export const imgSrc = (img: string) => (img.startsWith('/') ? img : `/images/products/${img}`);

export const categoryBySlug =(slug: string) => CATEGORIES.find((c) => c.slug === slug);
