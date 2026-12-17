const validPhone = require('../../phone.js');
const reply = (statusCode, accepted = false) => ({
  statusCode, headers: {'Content-Type':'application/json','Cache-Control':'no-store'},
  body: JSON.stringify({accepted})
});
exports.handler = async event => {
  if (event.httpMethod !== 'POST') return reply(405);
  if (!event.body || event.body.length > 20000) return reply(400);
  const fields = new URLSearchParams(event.body);
  const get = name => (fields.get(name) || '').trim();
  if (get('trap') || !validPhone(get('phone')) || !get('client') ||
      get('client').length > 70 || get('note').length > 750) return reply(422);
  const payload = new URLSearchParams({'form-name':'remont'});
  for (const key of ['client','phone','note','interior','kind','area','state','design','scope','repairType','estimate','start']) {
    if (get(key)) payload.set(key,get(key));
  }
  try {
    const dest = new URL('/thanks/', process.env.URL);
    if (dest.protocol !== 'https:') return reply(503);
    const res = await fetch(dest, {method:'POST',body:payload,redirect:'manual',signal:AbortSignal.timeout(8000)});
    const redirected = [302,303].includes(res.status) && res.headers.get('location') &&
      new URL(res.headers.get('location'),dest).href === dest.href;
    if (redirected || (res.ok && (await res.text()).includes('data-remont-receipt'))) return reply(200,true);
  } catch { /* В ответ и журнал не попадают данные заявки. */ }
  return reply(502);
};
