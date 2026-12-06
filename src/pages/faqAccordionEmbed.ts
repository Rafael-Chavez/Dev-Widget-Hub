import { getFAQOpeningDefaults } from './faqAccordionDrafts';
import type { FAQSettings } from './faqAccordionDrafts';

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function faqAnswerLink(url: string, label: string) {
  const href = url.trim();
  if (!href || href.includes('\\') || href.split('').some((char) => char.charCodeAt(0) <= 32)) return '';
  if (!href.startsWith('#') && !(href.startsWith('/') && !href.startsWith('//'))) {
    try {
      if (!['https:', 'http:', 'mailto:', 'tel:'].includes(new URL(href).protocol)) return '';
    } catch {
      return '';
    }
  }
  return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
}

export function safeFAQAnswer(answer: string) {
  const template = document.createElement('template');
  template.innerHTML = answer;
  function render(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.textContent ?? '');
    if (!(node instanceof Element)) return '';
    const tag = node.localName;
    if (tag === 'a') return faqAnswerLink(node.getAttribute('href') ?? '', node.textContent ?? '') || escapeHtml(node.textContent ?? '');
    if (tag === 'br') return '<br>';
    if (['script', 'style', 'iframe', 'object', 'svg', 'math'].includes(tag)) return '';
    const content = Array.from(node.childNodes, render).join('');
    return ['b', 'strong', 'i', 'em', 'p', 'ul', 'ol', 'li', 'code'].includes(tag) ? `<${tag}>${content}</${tag}>` : content;
  }
  return Array.from(template.content.childNodes, render).join('');
}

// The standalone embed uses the same query and result text as the builder.
export function faqSearchTerms(query: string) {
  return query.normalize('NFKC').toLowerCase().match(/\S+/g) ?? [];
}

export function faqSearchStatus(count: number) {
  if (count === 0) return 'No matching questions.';
  return count + (count === 1 ? ' matching question.' : ' matching questions.');
}

export function faqSearchText(question: string, safeAnswer: string) {
  const template = document.createElement('template');
  template.innerHTML = safeAnswer.replace(/<br>|<\/(?:p|li|ul|ol)>/g, '$& ');
  return ((question.trim() || 'Question') + ' ' + (template.content.textContent ?? '')).normalize('NFKC').toLowerCase();
}

export function faqAccordionEmbed(settings: FAQSettings, widgetId: string, testPreviewPayload?: string | null) {
  const title = settings.title.trim();
  const stacks = settings.useCategories ? settings.categories : [{ id: '', name: '', faqs: settings.faqs }];
  const hasBulkTargets = settings.useCategories ? stacks.length > 0 : settings.faqs.length > 0;
  const openingDefaults = getFAQOpeningDefaults(settings);
  const content = stacks.map(({ id: categoryId, name, faqs }) => {
    const openGroup = openingDefaults.categoryIds.has(categoryId);
    const items = faqs.map(({ id, question, answer }) => {
      const open = openingDefaults.questionIds.has(id);
      const questionTitle = escapeHtml(question.trim() || 'Question');
      const anchor = escapeHtml(`faq-${widgetId}:${id}`);
      const safeAnswer = safeFAQAnswer(answer);
      const searchText = settings.showSearch ? ` data-faq-search="${escapeHtml(faqSearchText(question, safeAnswer))}"` : '';
      return `<details class="dwh-faq-item" id="${anchor}"${open ? ' open' : ''}${searchText}>
    <summary>${questionTitle}${settings.showIcon ? '<span class="dwh-faq-icon" aria-hidden="true"></span>' : ''}</summary>
    <div class="dwh-faq-answer">${safeAnswer}</div>
    <div class="dwh-faq-share">
      <a href="#${anchor}" aria-label="Copy link to ${questionTitle}">Copy link</a>
      <span role="status"></span>
    </div>
  </details>`;
    }).join('\n  ');
    return settings.useCategories ? `<details class="dwh-faq-group"${openGroup ? ' open' : ''}>
    <summary>${escapeHtml(name.trim() || 'Category')}</summary>
    <div class="dwh-faq-list">${items}</div>
  </details>` : items;
  }).join('\n  ');
  return `<!-- Dev Widget Hub FAQ Accordion -->
<style>
.dwh-faq { box-sizing:border-box; width:100%; max-width:52rem; margin:0 auto; padding:clamp(12px,4vw,24px); font:1rem/1.55 system-ui,sans-serif; overflow-wrap:anywhere; }
.dwh-faq[data-columns="2"] > .dwh-faq-list { grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr)); align-items:start; }
.dwh-faq-title { margin:0 0 20px; text-align:center; background:var(--faq-bg); color:var(--faq-question); border-radius:var(--faq-radius); padding:8px; font-size:clamp(1.45rem,5vw,2rem); font-weight:700; }
.dwh-faq-list { display:grid; gap:10px; }
.dwh-faq-item,.dwh-faq-group { border:1px solid #64748b66; border-radius:var(--faq-radius); background:var(--faq-bg); color:var(--faq-question); }
.dwh-faq-item[open] { border-color:var(--faq-accent); }
.dwh-faq[data-row-style="dividers"] .dwh-faq-list { gap:0; }
.dwh-faq[data-row-style="dividers"] :is(.dwh-faq-item,.dwh-faq-group) { border-width:0 0 1px; border-radius:0; }
.dwh-faq[data-row-style="accent"] :is(.dwh-faq-item,.dwh-faq-group) { border-inline-start:4px solid var(--faq-accent); }
.dwh-faq-item > summary,.dwh-faq-group > summary { padding:14px 16px; font-weight:650; cursor:pointer; }
.dwh-faq-item > summary { display:flex; align-items:center; justify-content:space-between; gap:12px; list-style:none; }
.dwh-faq-item > summary::-webkit-details-marker { display:none; }
.dwh-faq summary:focus-visible { outline:2px solid var(--faq-accent); outline-offset:2px; border-radius:var(--faq-radius); }
.dwh-faq-icon { flex:none; color:var(--faq-accent); font-size:1.25em; line-height:1; }
.dwh-faq-icon::before { content:'+'; }
.dwh-faq-item[open] > summary .dwh-faq-icon::before { content:'−'; }
.dwh-faq-group > .dwh-faq-list { padding:0 12px 12px; }
.dwh-faq-answer { padding:0 16px 16px; color:var(--faq-text); white-space:pre-wrap; }
.dwh-faq-answer a { color:inherit; text-decoration:underline; }
.dwh-faq-item { scroll-margin-top:1rem; }
.dwh-faq-share { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 12px; margin:0 16px; padding:10px 0 12px; border-top:1px solid #64748b55; color:var(--faq-text); font-size:.875rem; }
.dwh-faq-share a { color:inherit; font-weight:650; text-decoration:underline; text-underline-offset:2px; }
.dwh-faq-share a:focus-visible { outline:2px solid var(--faq-accent); outline-offset:3px; }
${settings.showSearch ? `.dwh-faq-item[hidden],.dwh-faq-group[hidden] { display:none; }
.dwh-faq-search { margin:0 0 16px; padding:12px 16px; border:1px solid #64748b66; border-radius:var(--faq-radius); background:var(--faq-bg); color:var(--faq-question); font-size:.9rem; }
.dwh-faq-search label { display:grid; gap:6px; font-weight:650; }
.dwh-faq-search input { box-sizing:border-box; width:100%; padding:8px 10px; border:1px solid #64748b88; border-radius:6px; background:var(--faq-bg); color:var(--faq-question); font:inherit; }
.dwh-faq-search input:focus-visible { outline:2px solid var(--faq-accent); outline-offset:2px; }
.dwh-faq-search-status { margin:0; }
.dwh-faq-search-status:not(:empty) { margin-top:6px; }` : ''}
${settings.showBulkControls ? `.dwh-faq-controls { display:flex; flex-wrap:wrap; gap:8px; margin:0 0 16px; }
.dwh-faq-controls button { padding:8px 12px; border:1px solid #64748b88; border-radius:6px; background:var(--faq-bg); color:var(--faq-question); font:650 .875rem/1.25 system-ui,sans-serif; cursor:pointer; }
.dwh-faq-controls button:focus-visible { outline:2px solid var(--faq-accent); outline-offset:2px; }
.dwh-faq-controls button:disabled { opacity:.55; cursor:default; }` : ''}
</style>
<section class="dwh-faq" aria-label="${escapeHtml(title || 'Frequently asked questions')}"${testPreviewPayload ? ` data-faq-test-preview="${escapeHtml(testPreviewPayload)}"` : ''} data-row-style="${settings.rowStyle ?? 'cards'}" data-columns="${settings.columns ?? 1}" style="--faq-accent:${settings.accentColor};--faq-bg:${settings.bgColor};--faq-question:${settings.questionColor};--faq-text:${settings.textColor};--faq-radius:${settings.borderRadius}px">
  ${title ? `<${settings.titleTag} class="dwh-faq-title">${escapeHtml(title)}</${settings.titleTag}>` : ''}
  ${settings.showSearch ? `<div class="dwh-faq-search"><label>Search FAQs
    <input type="search" placeholder="Search questions and answers"></label>
    <p class="dwh-faq-search-status" role="status"></p></div>` : ''}
  ${settings.showBulkControls ? `<div class="dwh-faq-controls" role="group" aria-label="FAQ controls">
    <button type="button" data-faq-bulk="expand"${hasBulkTargets ? '' : ' disabled'}>Expand All</button>
    <button type="button" data-faq-bulk="collapse"${hasBulkTargets ? '' : ' disabled'}>Collapse All</button>
  </div>` : ''}
  <div class="dwh-faq-list">${content}</div>
</section>
<script>
(function () {
  const root = document.currentScript.previousElementSibling;
  const questions = root.querySelectorAll('.dwh-faq-item');
  function prepareToOpen(question) {
    if (${settings.allowMultipleOpen} || question.open) return;
    questions.forEach(function (other) {
      if (other !== question) other.open = false;
    });
  }
  ${settings.allowMultipleOpen ? '' : `questions.forEach(function (question) {
    question.querySelector('summary').addEventListener('click', function (event) {
      if (!event.defaultPrevented) prepareToOpen(question);
    });
  });`}
  ${settings.showBulkControls ? `const bulkButtons = root.querySelectorAll('[data-faq-bulk]');
  bulkButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      const open = button.dataset.faqBulk === 'expand';
      root.querySelectorAll('.dwh-faq-item:not([hidden]), .dwh-faq-group:not([hidden])').forEach(function (item) {
        item.open = open;
      });
    });
  });` : ''}
  ${settings.showSearch ? `const search = root.querySelector('.dwh-faq-search input');
  const status = root.querySelector('.dwh-faq-search-status');
  const groups = Array.from(root.querySelectorAll('.dwh-faq-group'), function (node) {
    return { node, questions: Array.from(node.querySelectorAll('.dwh-faq-item')) };
  });
  const termsFor = (${faqSearchTerms.toString()});
  const statusFor = (${faqSearchStatus.toString()});
  let previouslyOpen = null;
  function updateSearch() {
    const terms = termsFor(search.value);
    if (terms.length && previouslyOpen === null) previouslyOpen = groups.map(function (group) { return group.node.open; });
    let count = 0;
    questions.forEach(function (question) {
      const matches = terms.every(function (term) { return question.dataset.faqSearch.includes(term); });
      question.hidden = !matches;
      if (matches) count++;
    });
    groups.forEach(function (group, index) {
      group.node.hidden = terms.length > 0 && !group.questions.some(function (question) { return !question.hidden; });
      if (terms.length) group.node.open = !group.node.hidden;
      else if (previouslyOpen) group.node.open = previouslyOpen[index];
    });
    if (!terms.length) previouslyOpen = null;
    status.textContent = terms.length ? statusFor(count) : '';
    ${settings.showBulkControls ? `bulkButtons.forEach(function (button) {
      button.disabled = terms.length ? count === 0 : ${!hasBulkTargets};
    });` : ''}
  }
  search.addEventListener('input', updateSearch);
  updateSearch();` : ''}

  function linkedQuestionId() {
    const hash = window.location.hash.slice(1);
    return root.dataset.faqTestPreview ? new URLSearchParams(hash).get('question') || hash : hash;
  }

  function openLinkedQuestion() {
    const question = document.getElementById(linkedQuestionId());
    if (!question || !root.contains(question) || !question.classList.contains('dwh-faq-item')) return;
    ${settings.showSearch ? `if (question.hidden) {
      search.value = '';
      updateSearch();
    }` : ''}
    const category = question.closest('.dwh-faq-group');
    if (category) category.open = true;
    prepareToOpen(question);
    question.open = true;
    requestAnimationFrame(function () {
      if (!root.isConnected || linkedQuestionId() !== question.id) return;
      question.querySelector('summary').focus({ preventScroll: true });
      question.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  questions.forEach(function (question) {
    const link = question.querySelector('.dwh-faq-share a');
    const feedback = question.querySelector('.dwh-faq-share [role="status"]');
    function questionUrl() {
      const url = new URL(window.location.href);
      const preview = root.dataset.faqTestPreview;
      url.hash = preview ? new URLSearchParams({ preview, question: question.id }).toString() : question.id;
      return url;
    }
    link.href = questionUrl().href;
    link.addEventListener('click', async function (event) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const url = questionUrl();
      try {
        await navigator.clipboard.writeText(url.href);
        feedback.textContent = 'Link copied.';
      } catch {
        if (window.location.hash === url.hash) openLinkedQuestion();
        else window.location.hash = url.hash;
        feedback.textContent = 'Copy the link from your address bar.';
      }
    });
  });
  window.addEventListener('hashchange', openLinkedQuestion);
  root.addEventListener('dwh-faq-dispose', function () {
    window.removeEventListener('hashchange', openLinkedQuestion);
  }, { once: true });
  openLinkedQuestion();
})();
</script>`;
}
