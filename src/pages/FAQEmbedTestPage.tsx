import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { faqDraftUrl, readFAQEmbedTest } from './faqAccordionDrafts';
import { faqAccordionEmbed } from './faqAccordionEmbed';

function FAQEmbedTestPage() {
  const [params] = useSearchParams();
  const id = params.get('widget') ?? '';
  const snapshot = readFAQEmbedTest(id);
  const embed = snapshot ? faqAccordionEmbed(snapshot.settings, id) : '';
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = container.current;
    if (!host || !embed) return;

    // Insert the generated snippet. A script parsed from HTML is inert until replaced.
    const snippet = document.createElement('template');
    snippet.innerHTML = embed;
    const parsedScript = snippet.content.querySelector('script');
    if (!parsedScript) return;
    const script = document.createElement('script');
    script.textContent = parsedScript.textContent;
    parsedScript.remove();
    host.replaceChildren(snippet.content, script);

    return () => {
      host.querySelector('.dwh-faq')?.dispatchEvent(new Event('dwh-faq-dispose'));
      host.replaceChildren();
    };
  }, [embed]);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:py-12">
      <header className="mx-auto mb-6 max-w-[52rem] rounded-2xl border border-slate-200 bg-white p-6">
        <Link className="text-sm font-semibold text-indigo-700 underline" to={snapshot?.draftId ? faqDraftUrl(snapshot.draftId) : '/faq-accordion'}>
          Back to FAQ builder
        </Link>
        <h1 className="mb-2 mt-4 text-2xl font-bold">Test FAQ embed</h1>
        {snapshot ? (
          <p className="text-sm leading-relaxed text-slate-600">
            Expand an answer, select <strong>Copy link</strong>, and open the link in a new tab in this browser.
            To test newer edits, open Test embed again from the builder.
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-slate-600">
            This test embed is unavailable here. Open Test embed from the FAQ builder in this browser to create a preview.
          </p>
        )}
      </header>
      <div ref={container} />
    </main>
  );
}

export default FAQEmbedTestPage;
