// Підказки міст і відділень Нової пошти. Ключ API живе лише тут, на сервері.
const API = 'https://api.novaposhta.ua/v2.0/json/';

async function call(modelName: string, calledMethod: string, methodProperties: Record<string, unknown>) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey: process.env.NOVAPOSHTA_API_KEY, modelName, calledMethod, methodProperties }),
  });
  return res.json();
}

const json = (data: unknown) =>
  new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' } });

export default async (req: Request) => {
  if (!process.env.NOVAPOSHTA_API_KEY) return json([]);
  const url = new URL(req.url);
  const type = url.searchParams.get('type');
  const q = (url.searchParams.get('q') ?? '').slice(0, 80);

  try {
    if (type === 'city') {
      if (q.length < 2) return json([]);
      const r = await call('Address', 'searchSettlements', { CityName: q, Limit: '10' });
      const list = r?.data?.[0]?.Addresses ?? [];
      return json(list.map((a: any) => ({ label: a.Present, ref: a.DeliveryCity })).filter((a: any) => a.label && a.ref));
    }
    if (type === 'wh') {
      const city = (url.searchParams.get('city') ?? '').slice(0, 60);
      if (!/^[0-9a-f-]{36}$/i.test(city)) return json([]);
      const r = await call('Address', 'getWarehouses', { CityRef: city, FindByString: q, Limit: '30', Page: '1', Language: 'UA' });
      return json((r?.data ?? []).map((w: any) => ({ label: w.Description })));
    }
  } catch {
    return json([]);
  }
  return json([]);
};

export const config = {
  path: '/api/np',
  // Підказки викликаються під час набору тексту, тому ліміт щедріший: 60 запитів за хвилину з однієї IP
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
