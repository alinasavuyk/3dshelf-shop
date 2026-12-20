// Приймає замовлення з сайту, перевіряє дані, рахує суму за каталогом і шле повідомлення в Telegram.
import type { ProductInfo } from '../../src/data/types';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

const clean = (v: unknown, max: number) =>
  String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

function normalizePhone(raw: string): string | null {
  const d = raw.replace(/\D/g, '');
  let n = d;
  if (d.length === 10 && d.startsWith('0')) n = '38' + d;
  if (!/^380\d{9}$/.test(n)) return null;
  return '+' + n;
}

export default async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Метод не підтримується' }, 405);

  const origin = new URL(req.url).origin;
  const reqOrigin = req.headers.get('origin');
  if (reqOrigin && reqOrigin !== origin) return json({ error: 'Заборонено' }, 403);

  const text = await req.text();
  if (text.length > 10_000) return json({ error: 'Занадто великий запит' }, 413);
  let body: any;
  try { body = JSON.parse(text); } catch { return json({ error: 'Некоректні дані' }, 400); }

  // Пастка для ботів: людина це поле не бачить і не заповнює
  if (body.website) return json({ ok: true, orderId: 'OK' });

  const c = body.customer ?? {};
  const lastName = clean(c.lastName, 60);
  const firstName = clean(c.firstName, 60);
  const middleName = clean(c.middleName, 60);
  const phone = normalizePhone(String(c.phone ?? ''));
  const carrier = c.carrier === 'ukrposhta' ? 'ukrposhta' : 'novaposhta';
  const city = clean(c.city, 150);
  const warehouse = clean(c.warehouse, 200);
  const postIndex = clean(c.postIndex, 10);
  const comment = clean(c.comment, 500);
  const payment = c.payment === 'card' || c.payment === 'prepay' ? 'Оплата на картку (надіслати реквізити)' : 'Накладений платіж';

  if (lastName.length < 2 || firstName.length < 2) return json({ error: 'Вкажіть прізвище та ім\'я' }, 400);
  if (!phone) return json({ error: 'Вкажіть телефон у форматі +380XXXXXXXXX' }, 400);
  if (city.length < 2) return json({ error: 'Вкажіть місто' }, 400);
  if (carrier === 'novaposhta' && warehouse.length < 1) return json({ error: 'Вкажіть відділення Нової пошти' }, 400);
  if (carrier === 'ukrposhta' && !/^\d{5}$/.test(postIndex)) return json({ error: 'Вкажіть індекс відділення Укрпошти (5 цифр)' }, 400);
  if (body.consent !== true) return json({ error: 'Потрібна згода на обробку даних' }, 400);

  // Cloudflare Turnstile: перевірка, що форму надіслала людина, а не бот.
  // Без TURNSTILE_SECRET_KEY (наприклад, локально) перевірка пропускається.
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    const response = clean(body.turnstile, 2048);
    if (!response) return json({ error: 'Підтвердьте, що ви не робот (віконце над кнопкою)' }, 400);
    const form = new URLSearchParams({ secret: turnstileSecret, response });
    const ip = req.headers.get('x-nf-client-connection-ip');
    if (ip) form.set('remoteip', ip);
    let ok = false;
    try {
      const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
      ok = (await r.json()).success === true;
    } catch {
      return json({ error: 'Тимчасова помилка перевірки, спробуйте ще раз' }, 502);
    }
    if (!ok) return json({ error: 'Перевірка «я не робот» не пройшла, спробуйте ще раз' }, 403);
  }

  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
  if (!rawItems.length) return json({ error: 'Кошик порожній' }, 400);

  // Ціни й кольори беремо з каталогу на сервері, а не від клієнта
  let catalog: Record<string, ProductInfo> = {};
  try {
    const list: ProductInfo[] = await (await fetch(`${origin}/products.json`)).json();
    catalog = Object.fromEntries(list.map((p) => [p.id, p]));
  } catch {
    return json({ error: 'Тимчасова помилка, спробуйте пізніше' }, 502);
  }

  let total = 0;
  const lines: string[] = [];
  for (const it of rawItems) {
    const p = catalog[String(it?.id)];
    const qty = Number(it?.qty);
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 20) return json({ error: 'Некоректний товар у кошику' }, 400);
    // Колір: лише один із кольорів товару. Товар без кольорів колір ігнорує.
    // Якщо колір не вказано, замовлення приймається (власниця уточнить), а невідомий колір відхиляємо:
    // так буває, коли колір перейменували чи прибрали, поки товар лежав у кошику.
    const colors = p.colors ?? [];
    const color = colors.length ? clean(it?.color, 40) : '';
    if (color && !colors.includes(color)) {
      return json({ error: `Колір «${color}» для «${p.title}» більше недоступний. Видаліть товар із кошика й додайте знову.` }, 400);
    }
    // Персоналізація: лише там, де товар її дозволяє; довжину й дату перевіряємо тут, а не в браузері
    const pers = p.personal ?? null;
    // name: текст покупця (ім'я, «Ваш текст»…); label: його підпис із каталогу, не від покупця
    const label = pers?.label || "Ім'я";
    const name = pers?.name ? clean(it?.name, 200) : '';
    if (name && [...name].length > pers!.nameMax) return json({ error: `${label} для «${p.title}»: забагато символів, можна до ${pers!.nameMax}` }, 400);
    let date = '';
    if (pers?.date && it?.date) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(it.date));
      const dt = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
      if (!m || !dt || dt.getUTCDate() !== +m[3] || +m[1] < 1950 || +m[1] > 2100) return json({ error: `Некоректна дата для «${p.title}»` }, 400);
      date = `${m[3]}.${m[2]}.${m[1]}`;
    }
    const extra = pers && (name || date) ? pers.price : 0;
    const unit = p.price + extra;
    total += unit * qty;
    lines.push(`• ${p.title}${color ? ` (${color})` : ''} × ${qty} = ${unit * qty} грн`);
    if (name || date) {
      const parts = [name && `${label}: ${name}`, date && `Дата: ${date}`].filter(Boolean).join(', ');
      lines.push(`   ✏️ ${parts}${extra ? ` (+${extra} грн/шт. за персоналізацію)` : ''}`);
    }
  }

  const orderId = `${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const message = [
    `Нове замовлення ${orderId}`,
    '',
    ...lines,
    `Разом: ${total} грн (без доставки)`,
    `Оплата: ${payment}`,
    '',
    `Отримувач: ${lastName} ${firstName} ${middleName}`.trim(),
    `Телефон: ${phone}`,
    carrier === 'ukrposhta' ? `Доставка: Укрпошта, ${city}, індекс ${postIndex}` : `Доставка: Нова пошта, ${city}, ${warehouse}`,
    comment ? `Коментар: ${comment}` : '',
  ].join('\n');

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return json({ error: 'Сервер не налаштований' }, 500);

  const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: message }),
  });
  if (!tg.ok) return json({ error: 'Не вдалося відправити замовлення, напишіть нам у Telegram' }, 502);

  return json({ ok: true, orderId });
};

export const config = {
  path: '/api/order',
  // Обмеження частоти: не більше 5 спроб за хвилину з однієї IP-адреси, далі Netlify відповідає 429
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
