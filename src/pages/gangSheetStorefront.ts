import { renderSetupTestSheet } from './gangSheet';

type StorefrontCartResult = { ok: boolean; checkCart: boolean };
export type StorefrontField = { id: string; label: string };
export type StorefrontFields = {
  uploads: StorefrontField[];
  quantities: StorefrontField[];
  uploadField: string;
  quantityInput: string;
};
type SetupTest = { uploadField: string; quantityInput: string; width: number; length: number };

export function testStorefrontCheckout(storefront: URL, productId: string, setup: SetupTest, signal: AbortSignal) {
  return sendSheetToStorefront(storefront, productId, () => renderSetupTestSheet(setup), signal, setup);
}

export function discoverStorefrontFields(storefront: URL, productId: string, signal: AbortSignal) {
  const id = window.crypto.randomUUID();
  const url = new URL(storefront);
  url.searchParams.delete('gangSheetCheckout');
  url.searchParams.set('gangSheetSetup', id);
  const opened = window.open(url.href, '_blank');
  if (!opened) return Promise.reject(new Error('Allow pop-ups for Dev Widget Hub and try finding fields again.'));
  const popup: Window = opened;

  return new Promise<StorefrontFields>((resolve, reject) => {
    const timer = window.setTimeout(() => fail('The storefront did not respond. Publish the checkout embed on this page and try again.'), 30_000);
    const closeCheck = window.setInterval(() => {
      if (popup.closed) fail('The storefront window was closed before it sent the fields.');
    }, 500);

    function finish() {
      window.clearTimeout(timer);
      window.clearInterval(closeCheck);
      window.removeEventListener('message', receive);
      signal.removeEventListener('abort', cancel);
      if (!popup.closed) popup.close();
    }
    function fail(message: string) {
      finish();
      reject(new Error(message));
    }
    function cancel() {
      fail('Finding fields was interrupted.');
    }
    function receive(event: MessageEvent) {
      if (event.source !== popup || event.origin !== url.origin) return;
      const data = event.data;
      if (!data || data.type !== 'gang-sheet-cart:setup' || data.productId !== productId || data.id !== id) return;
      if (typeof data.error === 'string') {
        fail(data.error.slice(0, 200));
        return;
      }
      const fields = (value: unknown, pattern: RegExp): StorefrontField[] => Array.isArray(value)
        ? value.filter((field): field is StorefrontField => field && typeof field.id === 'string' &&
          pattern.test(field.id) && typeof field.label === 'string')
          .map(({ id: fieldId, label }) => ({ id: fieldId, label: label.slice(0, 100) }))
        : [];
      finish();
      resolve({
        uploads: fields(data.uploads, /^[1-9][0-9]*$/),
        quantities: fields(data.quantities, /^mq_[0-9]+$/),
        uploadField: typeof data.uploadField === 'string' ? data.uploadField : '',
        quantityInput: typeof data.quantityInput === 'string' ? data.quantityInput : '',
      });
    }
    window.addEventListener('message', receive);
    signal.addEventListener('abort', cancel, { once: true });
  });
}

export function sendSheetToStorefront(
  storefront: URL, productId: string, renderPng: () => Promise<Blob>, signal: AbortSignal, setupTest?: SetupTest,
) {
  const id = window.crypto.randomUUID();
  const url = new URL(storefront);
  url.searchParams.delete('gangSheetSetup');
  url.searchParams.set('gangSheetCheckout', id);
  const opened = window.open(url.href, '_blank');
  if (!opened) return Promise.reject(new Error('Allow pop-ups for Dev Widget Hub, then try Add to Cart again.'));
  const popup: Window = opened;

  return new Promise<StorefrontCartResult>((resolve, reject) => {
    let ready = false;
    let sent = false;
    let png: Blob | undefined;
    let settled = false;
    let timeout = window.setTimeout(() => fail('The storefront did not connect. Use the page where the checkout embed is installed.'), 40_000);
    const closeCheck = window.setInterval(() => {
      if (popup.closed) fail('The storefront window was closed before checkout was ready.');
    }, 500);

    function cleanUp() {
      settled = true;
      window.clearTimeout(timeout);
      window.clearInterval(closeCheck);
      window.removeEventListener('message', receive);
      signal.removeEventListener('abort', cancel);
    }

    function fail(message: string) {
      if (settled) return;
      cleanUp();
      if (sent) resolve({ ok: false, checkCart: true });
      else reject(new Error(message));
    }

    function cancel() {
      if (settled) return;
      if (!sent) popup.close();
      fail('Checkout was interrupted.');
    }

    function send() {
      if (settled || sent || !ready || !png) return;
      try {
        popup.postMessage({ type: 'gang-sheet-cart:add', id, productId, png, setupTest: !!setupTest }, url.origin);
        sent = true;
        window.clearTimeout(timeout);
        timeout = window.setTimeout(() => fail('The storefront did not confirm the cart.'), 110_000);
      } catch {
        fail('The PNG could not be sent to the storefront.');
      }
    }

    function receive(event: MessageEvent) {
      if (event.source !== popup || event.origin !== url.origin) return;
      const data = event.data;
      if (!data || data.productId !== productId || data.id !== id) return;
      if (data.type === 'gang-sheet-cart:direct-ready') {
        if (setupTest && (data.uploadField !== setupTest.uploadField || data.quantityInput !== setupTest.quantityInput ||
            data.width !== setupTest.width || data.length !== setupTest.length)) {
          popup.close();
          fail('Publish the updated embed on this page with the selected fields and sheet size, then run the test again.');
          return;
        }
        ready = true;
        send();
      } else if (data.type === 'gang-sheet-cart:result' && sent) {
        cleanUp();
        resolve({ ok: data.ok === true, checkCart: data.checkCart === true });
      }
    }

    window.addEventListener('message', receive);
    signal.addEventListener('abort', cancel, { once: true });
    renderPng().then((blob) => {
      png = blob;
      send();
    }).catch((error: unknown) => {
      if (!settled) popup.close();
      fail(error instanceof Error ? error.message : 'The PNG could not be exported.');
    });
  });
}
