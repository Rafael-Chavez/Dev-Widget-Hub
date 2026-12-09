(() => {
  'use strict';

  const script = document.currentScript;
  if (!script) return;
  const popupOrigin = script.getAttribute('data-builder-origin');
  const builder = new URL('/gang-sheet-builder', popupOrigin || script.src);
  if (popupOrigin && builder.protocol !== 'https:') return;
  const productId = '346243446';
  const productPath = '/blank_product/' + productId + '/DTF-Gang-Sheet-22-24-in-';
  const stores = ['https://www.detailatl.com', 'https://dnpreview_rchavez-d.secure-decoration.com'];
  const isProductTest = stores.includes(location.origin) &&
    location.pathname.startsWith('/blank_product/' + productId + '/') &&
    new URLSearchParams(location.search).get('gangSheetCartTest') === '1';
  const isFixture = location.origin === builder.origin &&
    location.pathname === '/gang-sheet-cart-test.html';
  const isCafeBlue = stores.includes(location.origin) && location.pathname === '/page/cafe-blue' && !popupOrigin;
  if (!isProductTest && !isFixture && !isCafeBlue) return;

  const mount = document.getElementById(isCafeBlue ? 'cafe-blue-gang-sheet' : 'gang-sheet-cart-test');
  if (!mount || mount.dataset.cartBridge || (!isCafeBlue && mount.hasChildNodes())) return;
  mount.dataset.cartBridge = '1';
  let builderWindow;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = isCafeBlue ? '' : 'Test product only. Set the quantity on the product form before adding the sheet.';
  mount.append(status);
  let busy = false;
  let cartRequested = false;

  function reply(message) {
    builderWindow.postMessage({ ...message, productId }, builder.origin);
  }

  async function openProductFrame(frame) {
    const loaded = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('The product page did not load.')), 15_000);
      frame.addEventListener('load', () => {
        clearTimeout(timeout);
        resolve();
      }, { once: true });
    });
    frame.hidden = true;
    frame.title = 'DecoNetwork gang sheet product form';
    frame.src = productPath;
    mount.append(frame);
    await loaded;
    const page = frame.contentDocument;
    if (!page || new URL(page.URL).pathname !== productPath) throw new Error('The gang sheet product is unavailable.');
    return page;
  }

  async function confirmCart(filename) {
    const deadline = Date.now() + 25_000;
    while (Date.now() < deadline) {
      try {
        const response = await fetch('/shop/verify', {
          credentials: 'same-origin',
          cache: 'no-store',
          signal: AbortSignal.timeout(Math.min(8_000, Math.max(1, deadline - Date.now()))),
        });
        if (response.ok) {
          const page = new DOMParser().parseFromString(await response.text(), 'text/html');
          const cart = page.querySelector('main')?.textContent;
          if (cart?.includes('DTF Gang Sheet - 22 * 24 in.') && cart.includes(filename)) return;
        }
      } catch {
        // Retry the read while DecoNetwork finishes saving. The Add to Cart action is called once.
      }
      await new Promise(resolve => setTimeout(resolve, 800));
    }
    throw new Error('DecoNetwork did not confirm the new cart line. Check your cart before trying again.');
  }

  async function upload(png, id, page) {
    const field = page.querySelector('#pt_foc_1016196');
    const input = field?.querySelector('#fvalue_1016196[type="file"]');
    const cartButton = page.getElementById('add_to_cart_button');
    if (!input || input.disabled || !cartButton) throw new Error('The product upload or cart control is unavailable.');
    if (field.querySelector('.file_remove') || input.files.length) {
      throw new Error('This product form already has an attachment. Clear it or use a fresh product page before testing.');
    }
    if (isCafeBlue) {
      const action = new URL(input.form.action);
      const quantity = page.querySelector('#mq_2');
      if (action.origin !== location.origin || action.pathname !== '/designer/upload_file' ||
          action.searchParams.get('s_product_id') !== productId ||
          action.searchParams.get('field_id') !== '1016196' || !quantity || quantity.disabled) {
        throw new Error('The configured gang sheet product options are unavailable.');
      }
      quantity.value = '1';
      quantity.dispatchEvent(new KeyboardEvent('keyup', { key: '1', bubbles: true }));
      quantity.dispatchEvent(new FocusEvent('blur'));
    }
    const header = new Uint8Array(await png.slice(0, 24).arrayBuffer());
    const size = new DataView(header.buffer);
    if (header.length !== 24 || size.getUint32(0) !== 0x89504e47 ||
        size.getUint32(4) !== 0x0d0a1a0a || size.getUint32(12) !== 0x49484452 ||
        size.getUint32(16) !== 6600 || size.getUint32(20) !== 7200) {
      throw new Error('The product requires a 6600 × 7200 PNG.');
    }

    const name = 'gang-sheet-22x24-' + id + '.png';
    const files = new DataTransfer();
    files.items.add(new File([png], name, { type: 'image/png' }));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));

    // DecoNetwork renders the uploaded file link and Remove action after its upload callback succeeds.
    const confirmed = () => {
      const form = page.getElementById('pt_foc_1016196');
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
    if (isCafeBlue) await confirmCart(name);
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
      status.textContent = 'Check the current upload or cart before adding another sheet.';
    } else if (!(png instanceof Blob) || png.type !== 'image/png' || png.size > 100 * 1024 * 1024) {
      status.textContent = 'The product requires a PNG of up to 100 MB.';
    } else {
      busy = true;
      status.textContent = isCafeBlue ? '' : 'Uploading the PNG to the product…';
      const productFrame = isCafeBlue ? document.createElement('iframe') : null;
      try {
        await upload(png, id, productFrame ? await openProductFrame(productFrame) : document);
        ok = true;
        status.textContent = isCafeBlue ? '' : 'PNG upload confirmed. Check the test cart for the product and attachment.';
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : 'The test handoff stopped.';
      } finally {
        busy = false;
        productFrame?.remove();
      }
    }
    reply({ type: 'gang-sheet-cart:result', id, ok, checkCart: isCafeBlue && cartRequested && !ok });
  });

  builder.search = new URLSearchParams({
    embed: '1',
    width: '22',
    length: '24',
    [isCafeBlue ? 'cart' : 'cartTest']: '1',
  });
  if (isCafeBlue) builder.searchParams.set('product', new URL(productPath, location.origin).href);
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
    const frame = isCafeBlue && mount.querySelector('#cafe-blue-gang-sheet-builder') || document.createElement('iframe');
    frame.title = isCafeBlue ? 'Gang Sheet Builder' : 'Gang Sheet Builder cart test';
    frame.style = isCafeBlue ? 'width:100%;height:1000px;border:0' : 'width:100%;height:1100px;border:0';
    frame.src = builder.href;
    if (!frame.isConnected) mount.append(frame);
    builderWindow = frame.contentWindow;
  }
})();
