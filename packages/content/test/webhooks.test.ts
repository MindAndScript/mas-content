import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyWebhook, WebhookVerificationError } from '../src/webhooks.js';

const secret = 'whsec_test';
const body = JSON.stringify({ id: '1', event: 'post.published', createdAt: '', organization: { slug: 'acme' }, data: { slug: 'a' } });
// Same scheme as the backend: sha256=HMAC-SHA256(secret, `${timestamp}.${body}`).
const sign = (ts: number, b = body) => `sha256=${createHmac('sha256', secret).update(`${ts}.${b}`).digest('hex')}`;
const now = () => Math.floor(Date.now() / 1000);

describe('verifyWebhook', () => {
  it('accepts a genuine delivery with a Headers object or a plain record', async () => {
    const ts = now();
    const event = await verifyWebhook({ body, secret, headers: new Headers({ 'X-MAS-Signature': sign(ts), 'X-MAS-Timestamp': String(ts) }) });
    expect(event.event).toBe('post.published');
    await expect(verifyWebhook({ body, secret, headers: { 'x-mas-signature': sign(ts), 'x-mas-timestamp': String(ts) } })).resolves.toBeTruthy();
  });

  it('narrows ping events apart from post events', async () => {
    const ts = now();
    const ping = JSON.stringify({ id: '2', event: 'ping', createdAt: '', organization: { slug: 'acme' }, data: { message: 'hi' } });
    const event = await verifyWebhook({ body: ping, secret, headers: { 'x-mas-signature': sign(ts, ping), 'x-mas-timestamp': String(ts) } });
    if (event.event === 'ping') expect(event.data.message).toBe('hi');
    else throw new Error('expected a ping');
  });

  it('rejects a changed body, a wrong secret and old timestamps', async () => {
    const ts = now();
    const headers = { 'x-mas-signature': sign(ts), 'x-mas-timestamp': String(ts) };
    await expect(verifyWebhook({ body: body + ' ', secret, headers })).rejects.toThrow(WebhookVerificationError);
    await expect(verifyWebhook({ body, secret: 'whsec_other', headers })).rejects.toThrow(/does not match/);
    const old = ts - 600;
    await expect(verifyWebhook({ body, secret, headers: { 'x-mas-signature': sign(old), 'x-mas-timestamp': String(old) } })).rejects.toThrow(/too old/);
    await expect(verifyWebhook({ body, secret, headers: {} })).rejects.toThrow(/Missing/);
  });
});
