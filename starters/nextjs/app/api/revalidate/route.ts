import { revalidateTag } from 'next/cache';
import { verifyWebhook, WebhookVerificationError } from '@mindandscript/content/webhooks';
import { CONTENT_TAG } from '@/lib/mas';

/**
 * Point a webhook in your MAS for Business workspace at https://<your site>/api/revalidate
 * and put its signing secret in MAS_WEBHOOK_SECRET. Each publish, edit or removal then
 * refreshes the blog within seconds.
 */
export async function POST(request: Request) {
  const secret = process.env.MAS_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: 'MAS_WEBHOOK_SECRET is not set.' }, { status: 501 });

  let event;
  try {
    event = await verifyWebhook({ body: await request.text(), headers: request.headers, secret });
  } catch (error) {
    if (error instanceof WebhookVerificationError) return Response.json({ error: error.message }, { status: 401 });
    throw error;
  }

  if (event.event !== 'ping') {
    // `expire: 0`: the next visitor waits for fresh content instead of seeing the old version,
    // so an edit or a removed post shows at once. Lists, tags and the sitemap refresh too.
    revalidateTag(CONTENT_TAG, { expire: 0 });
  }
  return Response.json({ received: true, event: event.event });
}
