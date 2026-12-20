/**
 * Verifies webhooks from MAS for Business. Uses Web Crypto, so it runs on
 * Node 20+, Next.js route handlers (Node or Edge), Cloudflare Workers and Deno.
 */

export type PostEventName = 'post.published' | 'post.updated' | 'post.unpublished' | 'post.deleted';
export type WebhookEventName = PostEventName | 'ping';

interface EventBase {
  /** The delivery id. Retries of one delivery share it, so use it to skip repeats. */
  id: string;
  createdAt: string;
  organization: { slug: string };
}

/** A live post changed. */
export interface PostWebhookEvent extends EventBase {
  event: PostEventName;
  data: {
    slug: string;
    canonicalUrl: string | null;
    updatedAt: string;
    publishedAt: string | null;
    /** Set when the slug changed: also refresh or redirect the old URL. */
    previousSlug?: string;
  };
}

/** Sent when someone presses Send test in the workspace. Answer 2xx and do nothing else. */
export interface PingWebhookEvent extends EventBase {
  event: 'ping';
  data: { message: string };
}

/** Check `event.event` to tell them apart: `if (event.event === 'ping') return …`. */
export type WebhookEvent = PostWebhookEvent | PingWebhookEvent;

export class WebhookVerificationError extends Error {
  override readonly name = 'WebhookVerificationError';
}

export interface VerifyWebhookOptions {
  /** The raw request body, exactly as received. Parsing and re-serialising it breaks the signature. */
  body: string;
  /** Your endpoint's signing secret from the portal, `whsec_…`. */
  secret: string;
  /** The request's headers: a `Headers` object or a plain record. */
  headers: Headers | Record<string, string | string[] | undefined>;
  /** How old a delivery may be, in seconds. Default 300. */
  toleranceSeconds?: number;
}

const header = (headers: VerifyWebhookOptions['headers'], name: string): string | null => {
  if (typeof (headers as Headers).get === 'function') return (headers as Headers).get(name);
  const record = headers as Record<string, string | string[] | undefined>;
  const key = Object.keys(record).find((k) => k.toLowerCase() === name.toLowerCase());
  const value = key ? record[key] : undefined;
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
};

const toHex = (buffer: ArrayBuffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');

/** Compares in time that does not depend on where the strings differ. */
const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

/**
 * Checks `X-MAS-Signature` and `X-MAS-Timestamp`, then returns the parsed event.
 * Throws `WebhookVerificationError` when the request is not a genuine, recent delivery.
 */
export async function verifyWebhook(options: VerifyWebhookOptions): Promise<WebhookEvent> {
  const { body, secret, headers, toleranceSeconds = 300 } = options;
  if (!secret) throw new WebhookVerificationError('Missing webhook secret.');

  const signature = header(headers, 'x-mas-signature');
  const timestamp = header(headers, 'x-mas-timestamp');
  if (!signature || !timestamp) throw new WebhookVerificationError('Missing X-MAS-Signature or X-MAS-Timestamp header.');

  const sent = Number(timestamp);
  if (!Number.isInteger(sent)) throw new WebhookVerificationError('Malformed X-MAS-Timestamp header.');
  if (Math.abs(Date.now() / 1000 - sent) > toleranceSeconds) {
    throw new WebhookVerificationError('Webhook timestamp is too old or in the future.');
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = `sha256=${toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${body}`)))}`;
  if (!safeEqual(expected, signature)) throw new WebhookVerificationError('Webhook signature does not match.');

  try {
    return JSON.parse(body) as WebhookEvent;
  } catch {
    throw new WebhookVerificationError('Webhook body is not valid JSON.');
  }
}
