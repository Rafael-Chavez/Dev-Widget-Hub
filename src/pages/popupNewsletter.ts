export const newsletterRequestOptions = {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'omit',
  redirect: 'error',
  referrerPolicy: 'no-referrer',
} as const;

export const newsletterTimeoutMs = 10000;

export function newsletterEndpoint(input: string): string {
  try {
    const url = new URL(input.trim());
    return url.protocol === 'https:' && !url.username && !url.password && !url.hash ? url.href : '';
  } catch {
    return '';
  }
}

export async function sendNewsletterTest(destination: string, email: string, campaignId: string): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), newsletterTimeoutMs);
  try {
    const response = await fetch(destination, {
      ...newsletterRequestOptions,
      signal: controller.signal,
      body: JSON.stringify({ email: email.trim(), campaignId, test: true }),
    });
    if (!response.ok) throw new Error('Test submission failed.');
  } finally {
    clearTimeout(timer);
  }
}
