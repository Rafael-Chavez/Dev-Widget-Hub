type Item = { question: string; answer: string };
type Category = { name: string; faqs: Item[] };

interface EmbedSettings {
  title: string;
  titleTag: 'h1' | 'h2' | 'h3' | 'p';
  faqs: Item[];
  categories: Category[];
  useCategories: boolean;
  accentColor: string;
  bgColor: string;
  textColor: string;
  questionColor: string;
  borderRadius: number;
  showIcon: boolean;
  allowMultipleOpen: boolean;
  defaultOpen: boolean;
}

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

export function faqAccordionEmbed(settings: EmbedSettings) {
  const title = settings.title.trim();
  const stacks = settings.useCategories ? settings.categories : [{ name: '', faqs: settings.faqs }];
  let first = true;
  const content = stacks.map(({ name, faqs }) => {
    const openGroup = settings.defaultOpen && first && faqs.length > 0;
    const items = faqs.map(({ question, answer }) => {
      const open = settings.defaultOpen && first;
      first = false;
      return `<details class="dwh-faq-item"${open ? ' open' : ''}>
    <summary>${escapeHtml(question.trim() || 'Question')}${settings.showIcon ? '<span class="dwh-faq-icon" aria-hidden="true"></span>' : ''}</summary>
    <div class="dwh-faq-answer">${safeFAQAnswer(answer)}</div>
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
.dwh-faq-title { margin:0 0 20px; text-align:center; background:var(--faq-bg); color:var(--faq-question); border-radius:var(--faq-radius); padding:8px; font-size:clamp(1.45rem,5vw,2rem); font-weight:700; }
.dwh-faq-list { display:grid; gap:10px; }
.dwh-faq-item,.dwh-faq-group { border:1px solid #64748b66; border-radius:var(--faq-radius); background:var(--faq-bg); color:var(--faq-question); }
.dwh-faq-item[open] { border-color:var(--faq-accent); }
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
</style>
<section class="dwh-faq" aria-label="${escapeHtml(title || 'Frequently asked questions')}" style="--faq-accent:${settings.accentColor};--faq-bg:${settings.bgColor};--faq-question:${settings.questionColor};--faq-text:${settings.textColor};--faq-radius:${settings.borderRadius}px">
  ${title ? `<${settings.titleTag} class="dwh-faq-title">${escapeHtml(title)}</${settings.titleTag}>` : ''}
  <div class="dwh-faq-list">${content}</div>
</section>${settings.allowMultipleOpen ? '' : `
<script>
(function () {
  const root = document.currentScript.previousElementSibling;
  const questions = root.querySelectorAll('.dwh-faq-item');
  questions.forEach(function (question) {
    question.addEventListener('toggle', function () {
      if (!question.open) return;
      questions.forEach(function (other) {
        if (other !== question) other.open = false;
      });
    });
  });
})();
</script>`}`;
}
