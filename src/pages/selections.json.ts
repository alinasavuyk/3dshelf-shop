import { getCollection } from 'astro:content';

// Коди всіх добірок (і прихованих теж): поле «Код добірки» в адмінці перевіряє за ним, щоб код не повторився
export async function GET() {
  const list = await getCollection('selections');
  return new Response(JSON.stringify(list.map((s) => ({ id: s.id }))), { headers: { 'Content-Type': 'application/json' } });
}
