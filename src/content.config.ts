import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { PERSONAL_LABELS, PERSONAL_LABEL_KEYS } from './data/types';

// Список категорій також є в src/data/site.ts і public/admin/config.yml
const category = z.enum(['toys', 'organizers', 'decor', 'keychains', 'clickers', 'other']);

// Тексти часто копіюються з ChatGPT чи Word разом з невидимими символами (U+200B тощо).
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF]/g;
// Назва, колір: без невидимих символів і зайвих пробілів
const line = z.string().transform((s) => s.replace(INVISIBLE, '').replace(/\s+/g, ' ').trim());
// Опис: абзаци розділені "\n". Невидимий символ після пробілу там, де колись був перенос рядка
// (так буває після копіювання списків), теж вважаємо початком нового абзацу.
const paragraphs = z.string().transform((s) =>
  s
    .replace(/(^|\s)[\u200B\u2060\uFEFF]+/g, '\n')
    .replace(INVISIBLE, '')
    .split(/\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n'),
);

// Колір: у старих товарах просто назва («Білий»), у нових назва + необов'язкове фото цього кольору
const color = z.union([line, z.object({ name: line, photo: z.string().nullish() })]);

// Персоналізація (наприклад, ім'я й дата на органайзері, «Ваш текст» на ангелочку).
// Усе вимкнене, якщо в товарі нічого не задано.
// label: що вписує покупець (підпис поля), з готового списку PERSONAL_LABELS; hint: приклад сірим у полі.
const personalization = z.preprocess(
  (v) => v ?? {},
  z.object({
    name: z.boolean().nullish().transform((v) => !!v), // покупець може вписати текст (ім'я, напис…)
    label: z.enum(PERSONAL_LABEL_KEYS).nullish().transform((v) => PERSONAL_LABELS[v ?? 'name']),
    hint: z.preprocess((v) => v ?? '', line),
    nameMax: z.number().int().min(1).max(100).nullish().transform((v) => v ?? 10), // максимум символів
    date: z.boolean().nullish().transform((v) => !!v), // покупець може вписати дату
    price: z.number().int().min(0).nullish().transform((v) => v ?? 0), // доплата, грн, якщо вписали текст або дату
  }),
);

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z
    .object({
      sku: z.string().optional(),
      title: line,
      category, // головна категорія: шлях угорі сторінки товару, підпис на картці
      // додаткові категорії, де товар теж показується (наприклад, клікер-брелок)
      extraCategories: z.preprocess((v) => v ?? [], z.array(category)),
      price: z.number(),
      description: paragraphs,
      size: line.optional(),
      material: line.optional(),
      colors: z.preprocess((v) => v ?? [], z.array(color)),
      images: z.preprocess((v) => v ?? [], z.array(z.string())),
      inStock: z.boolean().default(true),
      featured: z.boolean().default(false),
      // Дата додавання (YYYY-MM-DD): адмінка ставить сьогоднішню сама. Для блоку «Новинки» і значка «Новинка».
      // YAML читає дату без лапок як Date, тому приводимо до рядка.
      added: z.preprocess(
        (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v || undefined),
        z.string().regex(/^\d{4}-\d{2}-\d{2}/).transform((s) => s.slice(0, 10)).optional(),
      ),
      personalization,
    })
    .transform((d) => {
      const list = d.colors.map((c) => (typeof c === 'string' ? { name: c, photo: null } : c)).filter((c) => c.name);
      // Фото кольорів додаються в кінець галереї товару (якщо їх там ще немає),
      // тож решта сайту (картка, галерея, кошик) працює з одним списком images
      const images = [...d.images];
      for (const c of list) if (c.photo && !images.includes(c.photo)) images.push(c.photo);
      return {
        ...d,
        colors: list.map((c) => c.name),
        // номер фото в галереї для кожного кольору (якщо в кольору є фото)
        colorPhoto: Object.fromEntries(list.filter((c) => c.photo).map((c) => [c.name, images.indexOf(c.photo!)])) as Record<string, number>,
        images,
        personal: d.personalization.name || d.personalization.date ? d.personalization : null,
      };
    }),
});

// Добірки: святкові й тематичні підбірки товарів («Новорічний декор», «Подарунки до Дня Валентина»).
// Власниця створює їх в адмінці сама. Товари лишаються у своїх категоріях, добірка лише показує їх ще й на /dobirka/<код>.
const selections = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/selections' }),
  schema: z.object({
    sku: z.string().optional(),
    title: line,
    description: z.preprocess((v) => v ?? '', line),
    // коди товарів у тому порядку, як їх додали; видалені товари сторінка просто пропускає
    products: z.preprocess((v) => v ?? [], z.array(z.string())),
    enabled: z.boolean().default(true), // «Показувати»: вимкнена добірка не має сторінки, але лишається в адмінці
    featured: z.boolean().default(false), // блок на головній над «Популярним»
  }),
});

export const collections = { products, selections };
