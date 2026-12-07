// Кнопка «Опублікувати сайт» в адмінці: запускає збірку сайту через Build hook Netlify.
// Звичайні push і збереження в адмінці сайт не публікують (див. ignore у netlify.toml),
// щоб не витрачати кредити Netlify (15 за кожну публікацію).
// Адреса хука в змінній середовища BUILD_HOOK_URL (Netlify: Environment variables), у код не вписувати.
// Функція в старому форматі (handler), бо лише в ньому Netlify передає користувача Identity
// (context.clientContext.user), коли адмінка шле заголовок Authorization: Bearer <токен>.
export const handler = async (event: { httpMethod: string }, context: { clientContext?: { user?: { email?: string } } }) => {
  const json = (statusCode: number, data: unknown) => ({
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (event.httpMethod !== 'POST') return json(405, { error: 'Метод не підтримується' });
  if (!context.clientContext?.user) return json(401, { error: 'Увійдіть в адмінку' });

  const hook = process.env.BUILD_HOOK_URL;
  if (!hook) return json(500, { error: 'Не налаштовано BUILD_HOOK_URL на Netlify' });

  const res = await fetch(`${hook}?trigger_title=${encodeURIComponent('Публікація з адмінки')}`, { method: 'POST' });
  if (!res.ok) return json(502, { error: 'Netlify не прийняв запит, спробуйте ще раз' });
  return json(200, { ok: true });
};
