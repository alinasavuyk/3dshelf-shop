// Спільні типи для сайту й серверних функцій (netlify/functions/order.ts).
// /products.json будується за цим описом, а кошик і сервер замовлень його читають,
// тож якщо змінити тут, TypeScript підкаже всі місця, які треба оновити.

// Підписи поля персоналізації: власниця обирає в адмінці («Що вписує покупець»).
// Ключі ті самі, що в public/admin/config.yml; змінюючи список, оновлюй обидва місця.
export const PERSONAL_LABELS = {
  text: 'Ваш текст',
  name: "Ім'я",
  inscription: 'Напис',
  comment: 'Коментар',
} as const;
export const PERSONAL_LABEL_KEYS = ['text', 'name', 'inscription', 'comment'] as const;

// Персоналізація товару: що покупець може вписати і скільки коштує (null, якщо вимкнена).
// name: чи є текстове поле; label: його підпис («Ваш текст», «Ім'я»…); hint: приклад у полі.
export type Personal = {
  name: boolean;
  label: string;
  hint: string;
  nameMax: number;
  date: boolean;
  price: number;
} | null;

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
