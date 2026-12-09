type StorefrontCartResult = { ok: boolean; checkCart: boolean };

export function sendSheetToStorefront(
  storefront: URL, productId: string, renderPng: () => Promise<Blob>, signal: AbortSignal,
) {
  const id = window.crypto.randomUUID();
  const url = new URL(storefront);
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
        popup.postMessage({ type: 'gang-sheet-cart:add', id, productId, png }, url.origin);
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
