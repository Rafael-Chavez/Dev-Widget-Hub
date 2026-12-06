import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { faqDraftUrl, faqEmbedTestUrl, isFAQId, readFAQDraft, readFAQEmbedTest } from './faqAccordionDrafts';
import { faqAccordionEmbed } from './faqAccordionEmbed';
import { createFAQPreviewPayload, readFAQPreviewPayload } from './faqEmbedShare';

function FAQEmbedTestPage() {
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const id = params.get('widget') ?? '';
  const sharedPayload = new URLSearchParams(hash.slice(1)).get('preview');
  const snapshot = useMemo(() => sharedPayload === null ? readFAQEmbedTest(id) : null, [id, sharedPayload]);
  const settings = useMemo(() => {
    if (sharedPayload === null) return snapshot?.settings ?? null;
    return isFAQId(id) ? readFAQPreviewPayload(sharedPayload) : null;
  }, [id, sharedPayload, snapshot]);
  const payload = useMemo(() => settings ? sharedPayload ?? createFAQPreviewPayload(settings) : null, [settings, sharedPayload]);
  const embed = useMemo(() => settings ? faqAccordionEmbed(settings, id, payload) : '', [settings, id, payload]);
  const container = useRef<HTMLDivElement>(null);
  const savedDraftId = snapshot?.draftId ?? readFAQDraft(id)?.id;
  const shareUrl = payload ? new URL(faqEmbedTestUrl(id, payload), window.location.origin).href : '';
  const [copyResult, setCopyResult] = useState<{ url: string; copied: boolean }>();
  const feedback = copyResult?.url === shareUrl ? copyResult : undefined;

  const copyPreview = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyResult({ url: shareUrl, copied: true });
    } catch {
      setCopyResult({ url: shareUrl, copied: false });
    }
  };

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
        <Link className="text-sm font-semibold text-indigo-700 underline" to={savedDraftId ? faqDraftUrl(savedDraftId) : '/faq-accordion'}>
          Back to FAQ builder
        </Link>
        <h1 className="mb-2 mt-4 text-2xl font-bold">Test FAQ embed</h1>
        {settings ? (
          <div className="space-y-3 text-sm leading-relaxed text-slate-600">
            {payload ? (
              <>
                <p>Share the whole preview, or expand an answer and select <strong>Copy link</strong> to open that question directly.
                  Anyone with the link can see this snapshot of the FAQ.</p>
                <button type="button" className="faq-draft-button" onClick={copyPreview}>Copy preview link</button>
                <p role="status">{feedback?.copied ? 'Preview link copied.' : ''}</p>
                {feedback?.copied === false && (
                  <label className="block">Copy the preview URL
                    <input className="mt-1 block w-full rounded border border-slate-300 px-2 py-1" readOnly value={shareUrl}
                      onFocus={(event) => event.currentTarget.select()} />
                  </label>
                )}
              </>
            ) : (
              <p>This FAQ is too large for a shareable preview link. You can still test its question links in this browser.</p>
            )}
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-slate-600">
            {sharedPayload === null
              ? 'This test embed is unavailable here. Ask for a new link copied from the Test Embed page.'
              : 'This preview link is invalid or incomplete. Ask for a fresh link from the Test Embed page.'}
          </p>
        )}
      </header>
      <div ref={container} />
    </main>
  );
}

export default FAQEmbedTestPage;
