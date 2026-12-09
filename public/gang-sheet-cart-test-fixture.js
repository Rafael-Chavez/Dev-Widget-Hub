(() => {
  'use strict';

  const field = document.getElementById('pt_foc_1016196');
  const input = document.getElementById('fvalue_1016196');
  const result = document.getElementById('mock-cart');
  const cartFile = document.getElementById('mock-cart-file');
  let attachment;

  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    // Read the bytes before confirming the attachment, as a real upload would.
    const content = await file.arrayBuffer();
    if (document.getElementById('reject-upload').checked) {
      input.value = '';
      result.textContent = 'Mock upload rejected. Mock cart is empty.';
      return;
    }
    if (attachment) URL.revokeObjectURL(attachment.url);
    attachment = { file, url: URL.createObjectURL(new Blob([content], { type: file.type })) };
    const link = document.createElement('a');
    link.href = attachment.url;
    link.textContent = file.name;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'file_remove';
    remove.textContent = 'Remove';
    remove.onclick = () => {
      if (cartFile.href !== attachment.url) URL.revokeObjectURL(attachment.url);
      attachment = undefined;
      input.value = '';
      link.remove();
      remove.remove();
    };
    field.append(link, remove);
  });

  document.getElementById('add_to_cart_button').onclick = () => {
    if (!attachment) return;
    result.textContent = 'Mock cart · DTF Gang Sheet · 22 × 24 in. · Product 346243446 · ' +
      attachment.file.name + ' (' + attachment.file.size + ' bytes)';
    cartFile.href = attachment.url;
    cartFile.download = attachment.file.name;
    cartFile.hidden = false;
  };
})();
