(() => {
  'use strict';

  const script = document.currentScript;
  if (!script) return;
  const popupOrigin = script.getAttribute('data-builder-origin');
  const builder = new URL('/gang-sheet-builder', popupOrigin || script.src);
  if (popupOrigin && builder.protocol !== 'https:') return;
  const productId = '346243446';
  const stores = ['https://www.detailatl.com', 'https://dnpreview_rchavez-d.secure-decoration.com'];
  const isProductTest = stores.includes(location.origin) &&
    location.pathname.startsWith('/blank_product/' + productId + '/') &&
    new URLSearchParams(location.search).get('gangSheetCartTest') === '1';
  const isFixture = location.origin === builder.origin &&
    location.pathname === '/gang-sheet-cart-test.html';
  if (!isProductTest && !isFixture) return;

  const mount = document.getElementById('gang-sheet-cart-test');
  if (!mount || mount.hasChildNodes()) return;
  let builderWindow;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Test product only. Set the quantity on the product form before adding the sheet.';
  mount.append(status);
  let busy = false;
  let cartRequested = false;

  function reply(message) {
    builderWindow.postMessage({ ...message, productId }, builder.origin);
  }

  async function upload(png, id) {
    const field = document.querySelector('#pt_foc_1016196');
    const input = field?.querySelector('#fvalue_1016196[type="file"]');
    const cartButton = document.getElementById('add_to_cart_button');
    if (!input || input.disabled || !cartButton) throw new Error('The product upload or cart control is unavailable.');
    if (field.querySelector('.file_remove') || input.files.length) {
      throw new Error('This product form already has an attachment. Clear it or use a fresh product page before testing.');
    }
    const header = new Uint8Array(await png.slice(0, 24).arrayBuffer());
    const size = new DataView(header.buffer);
    if (header.length !== 24 || size.getUint32(0) !== 0x89504e47 ||
        size.getUint32(4) !== 0x0d0a1a0a || size.getUint32(12) !== 0x49484452 ||
        size.getUint32(16) !== 6600 || size.getUint32(20) !== 7200) {
      throw new Error('The test product requires a 6600 × 7200 PNG.');
    }

    const name = 'gang-sheet-22x24-' + id + '.png';
    const files = new DataTransfer();
    files.items.add(new File([png], name, { type: 'image/png' }));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));

    // DecoNetwork renders the uploaded file link and Remove action after its upload callback succeeds.
    const confirmed = () => {
      const form = document.getElementById('pt_foc_1016196');
      return form?.querySelector('.file_remove') &&
        [...form.querySelectorAll('a[href]:not(.file_remove)')].some(link =>
          link.textContent.trim() === name && link.getAttribute('href') !== '#');
    };
    await new Promise((resolve, reject) => {
      const observer = new MutationObserver(check);
      const timer = setTimeout(() => {
        observer.disconnect();
        reject(new Error('DecoNetwork did not confirm the PNG upload. Check the product field before retrying.'));
      }, 60_000);
      function check() {
        if (!confirmed()) return;
        clearTimeout(timer);
        observer.disconnect();
        resolve();
      }
      observer.observe(field, { childList: true, subtree: true, characterData: true, attributes: true });
      check();
    });
    if (!cartButton.isConnected || cartButton.getAttribute('aria-disabled') === 'true' || !confirmed()) {
      throw new Error('The upload finished, but Add to Cart is unavailable. Check the product options.');
    }
    cartRequested = true;
    cartButton.click();
  }

  window.addEventListener('message', async event => {
    if (!builderWindow || event.source !== builderWindow || event.origin !== builder.origin) return;
    const data = event.data;
    if (!data || data.productId !== productId) return;
    if (data.type === 'gang-sheet-cart:hello') {
      reply({ type: 'gang-sheet-cart:ready' });
      return;
    }
    if (data.type !== 'gang-sheet-cart:add' || typeof data.id !== 'string' ||
        !/^[a-f0-9-]{36}$/.test(data.id)) return;
    const { id, png } = data;
    let ok = false;
    if (busy || cartRequested) {
      status.textContent = 'Check the current upload or cart before starting another test.';
    } else if (!(png instanceof Blob) || png.type !== 'image/png' || png.size > 100 * 1024 * 1024) {
      status.textContent = 'The test requires a PNG of up to 100 MB.';
    } else {
      busy = true;
      status.textContent = 'Uploading the PNG to the product…';
      try {
        await upload(png, id);
        ok = true;
        status.textContent = 'PNG upload confirmed. Check the test cart for the product and attachment.';
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : 'The test handoff stopped.';
      } finally {
        busy = false;
      }
    }
    reply({ type: 'gang-sheet-cart:result', id, ok });
  });

  builder.search = new URLSearchParams({
    embed: '1',
    width: '22',
    length: '24',
    cartTest: '1',
  });
  if (popupOrigin) {
    const open = document.createElement('button');
    open.type = 'button';
    open.textContent = 'Open Gang Sheet Builder test';
    open.onclick = () => {
      if (builderWindow && !builderWindow.closed) {
        builderWindow.focus();
        return;
      }
      builderWindow = window.open(builder.href, '_blank');
      if (!builderWindow) status.textContent = 'Allow the test window to open and try again.';
    };
    mount.append(open);
  } else {
    const frame = document.createElement('iframe');
    frame.title = 'Gang Sheet Builder cart test';
    frame.style = 'width:100%;height:1100px;border:0';
    frame.src = builder.href;
    mount.append(frame);
    builderWindow = frame.contentWindow;
  }
})();
