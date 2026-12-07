import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Список категорій також є в src/data/site.ts і public/admin/config.yml
const category = z.enum(['toys', 'organizers', 'decor', 'keychains', 'clickers', 'other']);

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z.object({
    sku: z.string().optional(),
    title: z.string(),
    category, // головна категорія: шлях угорі сторінки товару, підпис на картці
    // додаткові категорії, де товар теж показується (наприклад, клікер-брелок)
    extraCategories: z.preprocess((v) => v ?? [], z.array(category)),
    price: z.number(),
    description: z.string(),
    size: z.string().optional(),
    material: z.string().optional(),
    colors: z.array(z.string()).default([]),
    images: z.array(z.string()).default([]),
    inStock: z.boolean().default(true),
    featured: z.boolean().default(false),
  }),
});

export const collections = { products };
