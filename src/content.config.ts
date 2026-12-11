import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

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

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z.object({
    sku: z.string().optional(),
    title: line,
    category, // головна категорія: шлях угорі сторінки товару, підпис на картці
    // додаткові категорії, де товар теж показується (наприклад, клікер-брелок)
    extraCategories: z.preprocess((v) => v ?? [], z.array(category)),
    price: z.number(),
    description: paragraphs,
    size: line.optional(),
    material: line.optional(),
    colors: z.array(line).default([]),
    images: z.array(z.string()).default([]),
    inStock: z.boolean().default(true),
    featured: z.boolean().default(false),
  }),
});

export const collections = { products };
