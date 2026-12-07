// This function runs inside both the preview and the copied snippet.
export function initBlogReader(root: HTMLElement, preview: boolean) {
  const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
  const article = dialog.querySelector<HTMLElement>('[data-article-body]')!;
  const share = dialog.querySelector<HTMLButtonElement>('[data-share]')!;
  const shareCode = dialog.querySelector<HTMLInputElement>('[data-share-url]')!;
  const status = dialog.querySelector<HTMLElement>('[role="status"]')!;
  const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-post]'));
  const filters = root.querySelectorAll<HTMLButtonElement>('[data-category-filter]');
  const empty = root.querySelector<HTMLElement>('[data-empty]')!;
  let activeCard: HTMLElement | undefined;

  function open(card: HTMLElement) {
    if (activeCard === card && dialog.open) return;
    const content = card.querySelector<HTMLTemplateElement>('template')!;
    activeCard = card;
    status.textContent = '';
    shareCode.hidden = true;
    article.replaceChildren(content.content.cloneNode(true));
    const cover = card.querySelector('.dwh-blog-media');
    if (cover) {
      const image = cover.cloneNode() as HTMLImageElement;
      image.removeAttribute('class');
      image.loading = 'eager';
      article.querySelector('[data-article-cover]')?.replaceWith(image);
    }
    const heading = article.querySelector<HTMLElement>('h2')!;
    dialog.setAttribute('aria-label', heading.textContent || 'Article');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    window.requestAnimationFrame(() => {
      if (dialog.open && activeCard === card) heading.focus();
    });
  }

  function followLink() {
    const id = window.location.hash.slice(1);
    const card = cards.find((item) => item.id === id);
    if (card) open(card);
    else if (dialog.open) dialog.close();
  }

  cards.forEach((card) => {
    const link = card.querySelector<HTMLAnchorElement>('a')!;
    link.addEventListener('click', (event) => {
      if (!preview && (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
      event.preventDefault();
      if (!preview && window.location.hash !== '#' + card.id) {
        const url = new URL(window.location.href);
        url.hash = card.id;
        window.history.pushState(window.history.state, '', url.href);
      }
      open(card);
    });
  });

  filters.forEach((button) => button.addEventListener('click', () => {
    const category = button.dataset.categoryFilter;
    filters.forEach((filter) => filter.setAttribute('aria-pressed', String(filter === button)));
    let shown = 0;
    cards.forEach((card) => {
      card.hidden = Boolean(category && category !== card.dataset.category);
      if (!card.hidden) shown++;
    });
    empty.hidden = shown > 0;
  }));

  share.addEventListener('click', () => {
    if (!activeCard) return;
    const url = new URL(window.location.href);
    url.hash = activeCard.id;
    function showUrl() {
      shareCode.hidden = false;
      shareCode.value = url.href;
      shareCode.select();
      status.textContent = 'Link selected for copying.';
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url.href).then(() => {
        status.textContent = 'Article link copied.';
      }, showUrl);
    } else showUrl();
  });

  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    if (!preview && activeCard && window.location.hash === '#' + activeCard.id) {
      const url = new URL(window.location.href);
      url.hash = '';
      window.history.replaceState(window.history.state, '', url.href);
    }
    const link = activeCard && !activeCard.hidden ? activeCard.querySelector<HTMLElement>('a') : undefined;
    (link || root).focus({ preventScroll: true });
    activeCard = undefined;
  });

  if (!preview) {
    window.addEventListener('hashchange', followLink);
    window.addEventListener('popstate', followLink);
    followLink();
  }
}
