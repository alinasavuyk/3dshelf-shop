// Спільні типи для сайту й серверних функцій (netlify/functions/order.ts).
// /products.json будується за цим описом, а кошик і сервер замовлень його читають,
// тож якщо змінити тут, TypeScript підкаже всі місця, які треба оновити.

// Персоналізація товару: що покупець може вписати і скільки коштує (null, якщо вимкнена)
export type Personal = { name: boolean; nameMax: number; date: boolean; price: number } | null;

// Один товар у /products.json
export type ProductInfo = {
  id: string;
  title: string;
  price: number;
  image: string | null;
  thumb: string | null;
  inStock: boolean;
  // назви кольорів (порожній список, якщо колір не обирається)
  colors: string[];
  // мініатюри кольорів, у яких є власне фото
  colorThumbs: Record<string, string>;
  personal: Personal;
};
