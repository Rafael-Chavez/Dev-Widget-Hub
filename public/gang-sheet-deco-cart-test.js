(() => {
  'use strict';

  const script = document.currentScript;
  if (!script) return;
  const merchantMount = script.previousElementSibling;
  const merchant = merchantMount?.matches('[data-gang-sheet-checkout]') ? merchantMount.dataset : null;
  const popupOrigin = script.getAttribute('data-builder-origin');
  const builder = new URL('/gang-sheet-builder', popupOrigin || script.src);
  if (popupOrigin && builder.protocol !== 'https:') return;
  const productIdFromPath = path => /^\/blank_product\/([1-9][0-9]*)(?:\/[^/]*)?\/?$/.exec(path)?.[1];
  const legacyProductId = '346243446';
  const legacyPath = '/blank_product/' + legacyProductId + '/DTF-Gang-Sheet-22-24-in-';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  let productUrl;
  const width = merchant ? Number(merchant.width) : 22;
  const length = merchant ? Number(merchant.length) : 24;
  const pixelWidth = Math.round(width * 300);
  const pixelHeight = Math.round(length * 300);
  if (merchant) {
    try {
      productUrl = new URL(merchant.product);
      if (location.protocol !== 'https:' || productUrl.origin !== location.origin ||
          productUrl.username || productUrl.password || !productIdFromPath(productUrl.pathname) ||
          !Number.isFinite(width) || width < 4 || width > 24 ||
          !Number.isFinite(length) || length < 4 || length > 60 || pixelWidth * pixelHeight > 130_000_000 ||
          (merchant.uploadField && !/^[1-9][0-9]*$/.test(merchant.uploadField)) ||
          (merchant.quantityInput && !/^mq_[0-9]+$/.test(merchant.quantityInput))) throw new Error();
    } catch {
      status.textContent = 'Automatic checkout needs a valid product URL from this storefront and valid sheet settings.';
      merchantMount.append(status);
      return;
    }
  }
  const productId = productUrl ? productIdFromPath(productUrl.pathname) : legacyProductId;
  const productPath = productUrl?.pathname || legacyPath;
  const stores = ['https://www.detailatl.com', 'https://dnpreview_rchavez-d.secure-decoration.com'];
  const isProductTest = stores.includes(location.origin) &&
    location.pathname.startsWith('/blank_product/' + productId + '/') &&
    new URLSearchParams(location.search).get('gangSheetCartTest') === '1';
  const isFixture = location.origin === builder.origin &&
    location.pathname === '/gang-sheet-cart-test.html';
  const isCafeBlue = stores.includes(location.origin) && location.pathname === '/page/cafe-blue' && !popupOrigin;
  const isCafeBlueProduct = isCafeBlue && productId === legacyProductId && width === 22 && length === 24;
  const uploadField = merchant?.uploadField || (isCafeBlueProduct ? '1016196' : '');
  const quantityInput = merchant?.quantityInput || (isCafeBlueProduct ? 'mq_2' : '');
  const useNativeCart = !!merchant || isCafeBlue;
  if (!merchant && !isProductTest && !isFixture && !isCafeBlue) return;

  const mount = merchant ? merchantMount : document.getElementById(isCafeBlue ? 'cafe-blue-gang-sheet' : 'gang-sheet-cart-test');
  if (!mount || mount.dataset.cartBridge || (!useNativeCart && mount.hasChildNodes())) return;
  mount.dataset.cartBridge = '1';
  let builderWindow;
  const requestedHandoff = new URLSearchParams(location.search).get('gangSheetCheckout');
  const directId = useNativeCart && /^[a-f0-9-]{36}$/.test(requestedHandoff ?? '') && window.opener
    ? requestedHandoff : null;
  status.textContent = directId ? 'Waiting for the finished PNG from Dev Widget Hub…'
    : useNativeCart ? '' : 'Test product only. Set the quantity on the product form before adding the sheet.';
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
    const actual = page && new URL(page.URL);
    if (!actual || actual.origin !== location.origin || productIdFromPath(actual.pathname) !== productId) {
      throw new Error('The gang sheet product is unavailable.');
    }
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
          if (cart?.includes(filename) && (!isCafeBlueProduct || cart.includes('DTF Gang Sheet - 22 * 24 in.'))) return;
        }
      } catch {
        // Retry the read while DecoNetwork finishes saving. The Add to Cart action is called once.
      }
      await new Promise(resolve => setTimeout(resolve, 800));
    }
    throw new Error('DecoNetwork did not confirm the new cart line. Check your cart before trying again.');
  }

  function uploadInputs(page) {
    return [...page.querySelectorAll('input[type="file"][id^="fvalue_"]')].filter(input => {
      const fieldId = /^fvalue_([1-9][0-9]*)$/.exec(input.id)?.[1];
      if (!fieldId || input.disabled || !input.form || !input.closest('#pt_foc_' + fieldId)) return false;
      const action = new URL(input.form.action);
      return action.origin === location.origin && action.pathname === '/designer/upload_file' &&
        action.searchParams.get('s_product_id') === productId && action.searchParams.get('field_id') === fieldId;
    });
  }

  function quantityInputs(page) {
    return [...page.querySelectorAll('input[id^="mq_"]')].filter(input =>
      /^mq_[0-9]+$/.test(input.id) && !input.disabled && input.type !== 'hidden');
  }

  function fieldLabel(input, nearby, fallback) {
    return (input.getAttribute('aria-label') || input.labels?.[0]?.textContent ||
      nearby?.textContent || fallback).replace(/\s+/g, ' ').trim().slice(0, 100) || fallback;
  }

  const setupId = new URLSearchParams(location.search).get('gangSheetSetup');
  if (useNativeCart && /^[a-f0-9-]{36}$/.test(setupId ?? '') && window.opener) {
    builderWindow = window.opener;
    const fallbackFrame = mount.querySelector('iframe');
    if (fallbackFrame) fallbackFrame.hidden = true;
    const frame = document.createElement('iframe');
    status.textContent = 'Finding the product’s upload and quantity fields…';
    openProductFrame(frame).then(page => {
      if (!page.getElementById('add_to_cart_button')) throw new Error('This product is missing its native Add to Cart control.');
      const uploads = uploadInputs(page).map(input => {
        const id = input.id.slice('fvalue_'.length);
        const title = input.closest('#pt_foc_' + id)?.parentElement?.querySelector('h4');
        return { id, label: fieldLabel(input, title, 'Upload field ' + id) };
      });
      const quantities = quantityInputs(page).map(input => ({
        id: input.id,
        label: fieldLabel(input, input.closest('li') || input.parentElement, 'Quantity ' + input.id),
      }));
      reply({ type: 'gang-sheet-cart:setup', id: setupId, uploads, quantities, uploadField, quantityInput });
      status.textContent = 'Product fields sent to Dev Widget Hub.';
    }).catch(error => {
      status.textContent = error instanceof Error ? error.message : 'Could not read the product fields.';
      reply({ type: 'gang-sheet-cart:setup', id: setupId, error: status.textContent });
    }).finally(() => frame.remove());
    return;
  }

  async function upload(png, id, page, test) {
    const available = merchant ? uploadInputs(page).filter(input =>
      !uploadField || input.id === 'fvalue_' + uploadField) : [page.querySelector('#fvalue_1016196[type="file"]')];
    if (merchant && available.length !== 1) {
      throw new Error('Select one PNG upload field for this product in the builder’s storefront setup.');
    }
    const input = available[0];
    const field = input?.closest('#pt_foc_' + input.id.slice('fvalue_'.length));
    const cartButton = page.getElementById('add_to_cart_button');
    if (!input || !field || input.disabled || !cartButton) throw new Error('The product upload or cart control is unavailable.');
    if (field.querySelector('.file_remove') || input.files.length) {
      throw new Error('This product form already has an attachment. Clear it or use a fresh product page before testing.');
    }
    if (useNativeCart) {
      const quantities = merchant ? quantityInputs(page).filter(input =>
        !quantityInput || quantityInput === input.id) : [page.querySelector('#mq_2')];
      if (merchant && quantities.length !== 1) {
        throw new Error('Select one quantity input for this product in the builder’s storefront setup.');
      }
      const action = new URL(input.form.action);
      const quantity = quantities[0];
      if (action.origin !== location.origin || action.pathname !== '/designer/upload_file' ||
          action.searchParams.get('s_product_id') !== productId ||
          action.searchParams.get('field_id') !== input.id.slice('fvalue_'.length) || !quantity || quantity.disabled) {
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
        size.getUint32(16) !== pixelWidth || size.getUint32(20) !== pixelHeight) {
      throw new Error('The PNG size does not match the configured product.');
    }

    const namedPng = !test && png instanceof File && /^[a-z0-9][a-z0-9_.-]{0,115}\.png$/i.test(png.name);
    const stem = namedPng ? png.name.slice(0, -4) : 'gang-sheet-' + (test ? 'setup-test-' : '') + width + 'x' + length;
    const name = stem + '-' + id + '.png';
    const files = new DataTransfer();
    files.items.add(new File([png], name, { type: 'image/png' }));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));

    // DecoNetwork renders the uploaded file link and Remove action after its upload callback succeeds.
    const confirmed = () => {
      const form = page.getElementById(field.id);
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
    if (useNativeCart) await confirmCart(name);
  }

  window.addEventListener('message', async event => {
    if (!builderWindow || event.source !== builderWindow || event.origin !== builder.origin) return;
    const data = event.data;
    if (!data || data.productId !== productId) return;
    if (directId && data.id !== directId) return;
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
      status.textContent = directId || !useNativeCart ? 'Uploading the PNG to the product…' : '';
      const productFrame = useNativeCart ? document.createElement('iframe') : null;
      try {
        await upload(png, id, productFrame ? await openProductFrame(productFrame) : document, !!directId && data.setupTest === true);
        ok = true;
        status.textContent = directId ? 'Sheet added. Opening your cart…'
          : useNativeCart ? '' : 'PNG upload confirmed. Check the test cart for the product and attachment.';
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : 'The test handoff stopped.';
      } finally {
        busy = false;
        productFrame?.remove();
      }
    }
    reply({ type: 'gang-sheet-cart:result', id, ok, checkCart: useNativeCart && cartRequested && !ok });
    if (directId && ok) location.assign('/shop/verify');
  });

  if (directId) {
    builderWindow = window.opener;
    const fallbackFrame = mount.querySelector('iframe');
    if (fallbackFrame) fallbackFrame.hidden = true;
    reply({ type: 'gang-sheet-cart:direct-ready', id: directId, uploadField, quantityInput, width, length });
    return;
  }

  builder.search = new URLSearchParams({
    embed: '1',
    width: String(width),
    length: String(length),
    [useNativeCart ? 'cart' : 'cartTest']: merchant ? 'merchant' : '1',
  });
  if (useNativeCart) builder.searchParams.set('product', new URL(productPath, location.origin).href);
  if (merchant?.instructions === '0') builder.searchParams.set('instructions', '0');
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
    const frame = (merchant ? mount.querySelector('iframe') : isCafeBlue && mount.querySelector('#cafe-blue-gang-sheet-builder')) ||
      document.createElement('iframe');
    if (merchant) {
      const branding = frame.getAttribute('src')?.split('#', 2)[1];
      if (branding) builder.hash = branding;
    }
    const embedHeight = merchant ? Number(frame.getAttribute('height')) : 0;
    const height = Number.isInteger(embedHeight) && embedHeight >= 600 && embedHeight <= 1800
      ? embedHeight : useNativeCart ? 1000 : 1100;
    frame.title = merchant && frame.title ? frame.title : useNativeCart ? 'Gang Sheet Builder' : 'Gang Sheet Builder cart test';
    frame.style = 'width:100%;height:' + height + 'px;border:0';
    frame.src = builder.href;
    if (!frame.isConnected) mount.append(frame);
    builderWindow = frame.contentWindow;
  }
})();
