// palli cron: Pages Functions cron'ni qo'llamaydi, shuning uchun alohida Worker
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(tick(env));
  },
};

async function tick(env) {
  const r = await fetch(env.TICK_URL, { method: 'POST', headers: { 'x-cron-key': env.CRON_KEY || '' } });
  if (!r.ok) console.error('tick', r.status, await r.text().catch(() => ''));
  else console.log('tick', await r.text());
}
