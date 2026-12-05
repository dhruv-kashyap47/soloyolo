/**
 * Sprint 0 spike — Tigris presigned PUT/GET from a Worker-compatible SDK.
 *
 * Uses aws4fetch (Web Crypto, no Node APIs) so the same function runs in a
 * Cloudflare Worker and in the local Vitest suite. Credentials are passed in at
 * call time from Worker secrets; no value is stored in this file.
 */

import { AwsV4Signer } from 'aws4fetch';

export interface TigrisCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
}

export interface PresignOptions extends TigrisCredentials {
  endpoint?: string;
  region?: string;
  bucket: string;
  key: string;
  method: 'PUT' | 'GET';
  contentType?: string;
  expiresInSeconds?: number;
}

export function objectUrl(options: Pick<PresignOptions, 'endpoint' | 'bucket' | 'key'>): URL {
  const endpoint = options.endpoint ?? 'https://t3.storage.dev';
  const url = new URL(endpoint);
  url.hostname = `${options.bucket}.${url.hostname}`;
  url.pathname = `/${options.key.split('/').map(encodeURIComponent).join('/')}`;
  return url;
}

export async function presign(options: PresignOptions): Promise<string> {
  const url = objectUrl(options);
  const headers: Record<string, string> = {
    'x-amz-expires': String(options.expiresInSeconds ?? 3600),
  };
  if (options.method === 'PUT' && options.contentType) {
    headers['content-type'] = options.contentType;
  }

  const signer = new AwsV4Signer({
    url: url.toString(),
    method: options.method,
    headers,
    accessKeyId: options.accessKeyId,
    secretAccessKey: options.secretAccessKey,
    sessionToken: options.sessionToken,
    service: 's3',
    region: options.region ?? 'auto',
    signQuery: true,
  });
  const signed = await signer.sign();
  return signed.url.toString();
}
