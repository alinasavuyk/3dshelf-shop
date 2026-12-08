// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // Адреса сайту для прев'ю посилань і карти сайту. На Netlify змінна URL містить
  // головну адресу (…netlify.app, а після підключення домену https://3dshelf.shop).
  site: process.env.URL || 'http://localhost:4321',
  // Сторінки як delivery.html (а не delivery/index.html): Netlify тоді віддає /delivery одразу,
  // без перенаправлення на /delivery/, і адреси збігаються з посиланнями й canonical.
  build: { format: 'file' },
});
