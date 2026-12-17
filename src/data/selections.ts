// Добірки для сторінок, головної, банера й карти сайту: лише увімкнені, з товарами, що ще існують.
import { getCollection, type CollectionEntry } from 'astro:content';

export type Selection = {
  id: string;
  title: string;
  description: string;
  featured: boolean;
  products: CollectionEntry<'products'>[];
};

export async function getSelections(): Promise<Selection[]> {
  const [all, products] = await Promise.all([getCollection('selections'), getCollection('products')]);
  const byId = new Map(products.map((p) => [p.id, p]));
  return all
    .filter((s) => s.data.enabled)
    .map((s) => ({
      id: s.id,
      title: s.data.title,
      description: s.data.description,
      featured: s.data.featured,
      // без повторів і без товарів, яких уже немає в каталозі
      products: [...new Set(s.data.products)].map((id) => byId.get(id)).filter((p): p is CollectionEntry<'products'> => !!p),
    }));
}
