/**
 * Sprint 0 spike — Dodo webhook signature verification on a Worker.
 *
 * Dodo's SDK verifies the raw body against the webhook signing secret and the
 * three webhook headers. The raw body must not be JSON-parsed before unwrap.
 * Idempotency by `webhook-id` is applied in Sprint 1 when the table exists.
 */

import DodoPayments from 'dodopayments';

export interface WebhookHeaders {
  webhookId: string;
  webhookSignature: string;
  webhookTimestamp: string;
}

export interface WebhookEvent {
  id: string;
  type: string;
  data: Record<string, unknown>;
}

export type VerificationResult =
  | { ok: true; event: WebhookEvent }
  | { ok: false };

export function createWebhookVerifier(webhookKey: string, apiKey = ''): {
  verify: (rawBody: string, headers: WebhookHeaders) => VerificationResult;
} {
  const client = new DodoPayments({
    bearerToken: apiKey,
    webhookKey,
  });

  return {
    verify(rawBody, headers): VerificationResult {
      try {
        const event = client.webhooks.unwrap(rawBody, {
          headers: {
            'webhook-id': headers.webhookId,
            'webhook-signature': headers.webhookSignature,
            'webhook-timestamp': headers.webhookTimestamp,
          },
        });
        if (!event || typeof event !== 'object') return { ok: false };
        const candidate = event as unknown as Partial<WebhookEvent>;
        if (typeof candidate.id !== 'string' || typeof candidate.type !== 'string') {
          return { ok: false };
        }
        return {
          ok: true,
          event: {
            id: candidate.id,
            type: candidate.type,
            data: (candidate.data ?? {}) as Record<string, unknown>,
          },
        };
      } catch {
        return { ok: false };
      }
    },
  };
}
