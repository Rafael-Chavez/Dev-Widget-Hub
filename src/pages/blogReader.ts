// This function runs inside both the preview and the copied snippet.
export function initBlogReader(root: HTMLElement, preview: boolean) {
  const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
  const article = dialog.querySelector<HTMLElement>('[data-article-body]')!;
  const share = dialog.querySelector<HTMLButtonElement>('[data-share]')!;
  const shareCode = dialog.querySelector<HTMLInputElement>('[data-share-url]')!;
  const status = dialog.querySelector<HTMLElement>('[role="status"]')!;
  const grid = root.querySelector<HTMLElement>('.dwh-blog-grid')!;
  const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-post]'));
  let orderedCards = cards;
  const filters = root.querySelectorAll<HTMLButtonElement>('[data-category-filter]');
  const search = root.querySelector<HTMLInputElement>('[data-post-search]');
  const searchStatus = root.querySelector<HTMLElement>('[data-search-status]');
  const sort = root.querySelector<HTMLSelectElement>('[data-post-sort]');
  const loadMore = root.querySelector<HTMLButtonElement>('[data-load-more]');
  const paginationStatus = root.querySelector<HTMLElement>('[data-pagination-status]');
  const empty = root.querySelector<HTMLElement>('[data-empty]')!;
  let activeCard: HTMLElement | undefined;
  let category = '';
  let terms: string[] = [];
  const pageSize = loadMore ? Number(loadMore.dataset.loadMore) : Infinity;
  let visibleLimit = pageSize;

  const normalize = (text: string) => text.normalize('NFKC').toLowerCase();
  const searchIndex = new Map(search ? cards.map((card) => {
    const content = card.querySelector<HTMLTemplateElement>('template')!.content;
    const articleText = Array.from(content.querySelectorAll('p, h3, li, blockquote, img'), (node) =>
      node.getAttribute('alt') ?? node.textContent ?? '');
    return [card, normalize([card.querySelector('.dwh-blog-copy')?.textContent, ...articleText].join(' '))] as const;
  }) : []);

  function open(card: HTMLElement) {
    if (activeCard === card && dialog.open) return;
    const content = card.querySelector<HTMLTemplateElement>('template')!;
    activeCard = card;
    status.textContent = '';
    shareCode.hidden = true;
    article.replaceChildren(content.content.cloneNode(true));
    const coverSlot = article.querySelector<HTMLTemplateElement>('[data-article-cover]');
    const cover = card.querySelector<HTMLImageElement>('.dwh-blog-media') ?? coverSlot?.content.querySelector('img');
    if (cover && coverSlot) {
      const image = cover.cloneNode() as HTMLImageElement;
      image.removeAttribute('class');
      image.loading = 'eager';
      coverSlot.replaceWith(image);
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

  function selectCategory(value: string) {
    category = value;
    filters.forEach((filter) => filter.setAttribute('aria-pressed', String(filter.dataset.categoryFilter === category)));
  }

  function updateResults() {
    let matches = 0;
    let firstRevealed: HTMLElement | undefined;
    orderedCards.forEach((card) => {
      const matchesFilters = (!category || category === card.dataset.category) &&
        terms.every((term) => searchIndex.get(card)?.includes(term));
      if (matchesFilters) matches++;
      const visible = matchesFilters && matches <= visibleLimit;
      if (visible && card.hidden && !firstRevealed) firstRevealed = card;
      card.hidden = !visible;
    });
    empty.hidden = matches > 0 || terms.length > 0;
    if (searchStatus) {
      let message = '';
      if (terms.length) message = matches ? matches + (matches === 1 ? ' matching post.' : ' matching posts.') : 'No posts match your search.';
      if (searchStatus.textContent !== message) searchStatus.textContent = message;
    }
    if (loadMore && paginationStatus) {
      const visible = Math.min(matches, visibleLimit);
      loadMore.hidden = visible >= matches;
      paginationStatus.textContent = matches > pageSize ? 'Showing ' + visible + ' of ' + matches + ' posts.' : '';
    }
    return firstRevealed;
  }

  filters.forEach((button) => button.addEventListener('click', () => {
    const next = button.dataset.categoryFilter || '';
    if (next === category) return;
    selectCategory(next);
    visibleLimit = pageSize;
    updateResults();
  }));
  if (search) {
    search.addEventListener('input', () => {
      const next = normalize(search.value).match(/\S+/g) ?? [];
      if (next.join(' ') === terms.join(' ')) return;
      if (!terms.length && next.length) selectCategory('');
      terms = next;
      visibleLimit = pageSize;
      updateResults();
    });
  }

  if (sort) {
    const datedCards = cards.map((card) => ({ card, date: card.dataset.postDate || '' }));
    sort.addEventListener('change', () => {
      if (sort.value === 'default') {
        orderedCards = cards;
      } else {
        const direction = sort.value === 'oldest' ? 1 : -1;
        orderedCards = [...datedCards].sort((first, second) => {
          if (!first.date || !second.date) return Number(!first.date) - Number(!second.date);
          return direction * first.date.localeCompare(second.date);
        }).map(({ card }) => card);
      }
      orderedCards.forEach((card) => grid.append(card));
      visibleLimit = pageSize;
      updateResults();
    });
  }

  if (loadMore) {
    updateResults();
    loadMore.addEventListener('click', () => {
      visibleLimit += pageSize;
      updateResults()?.querySelector('a')?.focus();
    });
  }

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
