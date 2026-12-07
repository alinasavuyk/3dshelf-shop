import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z.object({
    sku: z.string().optional(),
    title: z.string(),
    category: z.enum(['toys', 'organizers', 'decor', 'keychains', 'clickers', 'other']),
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
