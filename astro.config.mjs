// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // Адреса сайту для прев'ю посилань і карти сайту. На Netlify змінна URL містить
  // головну адресу (…netlify.app, а після підключення домену https://3dshelf.shop).
  site: process.env.URL || 'http://localhost:4321',
});
