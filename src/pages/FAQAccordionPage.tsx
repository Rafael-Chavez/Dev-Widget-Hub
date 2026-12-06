import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, DragEvent, FormEvent, MouseEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import './FAQAccordionPage.css';
import { faqAccordionEmbed, faqAnswerLink, faqSearchStatus, faqSearchTerms, faqSearchText, safeFAQAnswer } from './faqAccordionEmbed';
import { createFAQPreviewPayload } from './faqEmbedShare';
import {
  createFAQDraftBackup, createFAQId, faqDraftNameLimit, faqDraftUrl, faqEmbedTestUrl, findFAQCopyName, getFAQOpeningDefaults, importFAQDraftBackup,
  listFAQDrafts, readFAQDraft, saveFAQDraft, saveFAQEmbedTest,
} from './faqAccordionDrafts';
import type { FAQCategory, FAQItem, FAQSettings } from './faqAccordionDrafts';

interface Template {
  name: string;
  accentColor: string;
  bgColor: string;
  textColor: string;
  questionColor: string;
  borderRadius: number;
  rowStyle?: FAQSettings['rowStyle'];
  columns?: FAQSettings['columns'];
}

const templates: Template[] = [
  { name: 'Clean List', accentColor: '#1d4ed8', bgColor: '#ffffff', textColor: '#334155', questionColor: '#0f172a', borderRadius: 6, rowStyle: 'dividers' },
  { name: 'Knowledge Base', accentColor: '#4338ca', bgColor: '#eef2ff', textColor: '#373069', questionColor: '#252053', borderRadius: 10, columns: 2 },
  { name: 'Support Topics', accentColor: '#0f766e', bgColor: '#f0fdfa', textColor: '#134e4a', questionColor: '#102f30', borderRadius: 12, rowStyle: 'accent' },
  { name: 'Night Desk', accentColor: '#a5b4fc', bgColor: '#182236', textColor: '#dbe5f5', questionColor: '#f8faff', borderRadius: 12, rowStyle: 'accent', columns: 2 },
  {
    name: 'Modern',
    accentColor: '#3498db',
    bgColor: '#ffffff',
    textColor: '#333333',
    questionColor: '#2c3e50',
    borderRadius: 8
  },
  {
    name: 'Minimal',
    accentColor: '#2c2c2c',
    bgColor: '#fafafa',
    textColor: '#6c6c6c',
    questionColor: '#1f1f1f',
    borderRadius: 16
  },
  {
    name: 'Dark',
    accentColor: '#f39c12',
    bgColor: '#2d3748',
    textColor: '#e2e8f0',
    questionColor: '#f7fafc',
    borderRadius: 10
  },
  { name: 'Coastal', accentColor: '#0e7490', bgColor: '#ecfeff', textColor: '#164e63', questionColor: '#083344', borderRadius: 14 },
  { name: 'Studio', accentColor: '#6d28d9', bgColor: '#f5f3ff', textColor: '#4c1d95', questionColor: '#2e1065', borderRadius: 18 },
  { name: 'Editorial', accentColor: '#475569', bgColor: '#ffffff', textColor: '#334155', questionColor: '#0f172a', borderRadius: 0 },
];

const defaults: FAQSettings = {
  title: 'Frequently Asked Questions',
  titleTag: 'h2',
  faqs: [
    {
      id: '1',
      question: 'What is your return policy?',
      answer: 'We offer a 30-day money-back guarantee. If you\'re not satisfied with your purchase, you can return it for a full refund within 30 days of delivery.'
    },
    {
      id: '2',
      question: 'How long does shipping take?',
      answer: 'Standard shipping typically takes 5-7 business days. Express shipping options are available at checkout for 2-3 day delivery.'
    },
    {
      id: '3',
      question: 'Do you ship internationally?',
      answer: 'Yes! We ship to over 100 countries worldwide. International shipping times vary by location but typically range from 7-14 business days.'
    },
    {
      id: '4',
      question: 'What payment methods do you accept?',
      answer: 'We accept all major credit cards (Visa, MasterCard, American Express, Discover), PayPal, Apple Pay, and Google Pay.'
    }
  ],
  categories: [],
  useCategories: false,
  accentColor: '#3498db',
  bgColor: '#ffffff',
  textColor: '#333333',
  questionColor: '#2c3e50',
  borderRadius: 8,
  showIcon: true,
  allowMultipleOpen: false,
  defaultOpen: false,
  showSearch: false,
  showBulkControls: false,
};

function FAQAccordionPage() {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const draftId = params.get('draft');
  return <FAQAccordionEditor key={draftId ?? state?.newDraftKey ?? 'new'} draftId={draftId} />;
}

function FAQAccordionEditor({ draftId }: { draftId: string | null }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [savedDraft, setSavedDraft] = useState(() => draftId ? readFAQDraft(draftId) : null);
  const [widgetId] = useState(() => savedDraft?.id ?? createFAQId());
  const [savedList, setSavedList] = useState(listFAQDrafts);
  const [selectedDraftId, setSelectedDraftId] = useState(savedDraft?.id ?? '');
  const [draftName, setDraftName] = useState(savedDraft?.name ?? '');
  const [draftStatus, setDraftStatus] = useState<string>(state?.draftNotice ??
    (draftId && !savedDraft ? 'This draft is unavailable in this browser.' : ''));
  const [backupStatus, setBackupStatus] = useState('');
  const [importingBackup, setImportingBackup] = useState(false);
  const backupInput = useRef<HTMLInputElement>(null);
  const [settings, setSettings] = useState(savedDraft?.settings ?? defaults);
  const testPayload = useMemo(() => createFAQPreviewPayload(settings), [settings]);
  const [searchQuery, setSearchQuery] = useState('');
  const [closedSearchCategories, setClosedSearchCategories] = useState(() => new Set<string>());
  const terms = settings.showSearch ? faqSearchTerms(searchQuery) : [];
  const searchActive = terms.length > 0;
  const activeQuestions = useMemo(() => (
    settings.useCategories ? settings.categories.flatMap((category) => category.faqs) : settings.faqs
  ), [settings.useCategories, settings.categories, settings.faqs]);
  const searchIndex = useMemo(() => {
    if (!settings.showSearch) return [];
    return activeQuestions.map(({ id, question, answer }) => ({ id, text: faqSearchText(question, safeFAQAnswer(answer)) }));
  }, [settings.showSearch, activeQuestions]);
  const matches = new Set(searchActive ? searchIndex.filter(({ text }) => terms.every((term) => text.includes(term))).map(({ id }) => id) : []);
  const hasBulkTargets = searchActive ? matches.size > 0 : activeQuestions.length > 0 || (settings.useCategories && settings.categories.length > 0);
  const [drag, setDrag] = useState<{ list: string; sourceId: string; categoryId?: string; targetId?: string } | null>(null);
  const [previewStatus, setPreviewStatus] = useState('');
  const reorderFocus = useRef<HTMLButtonElement | null>(null);
  const movedQuestionFocus = useRef<string | null>(null);
  const configuredOpen = useMemo(() => getFAQOpeningDefaults(settings), [settings]);
  const embedField = useRef<HTMLTextAreaElement>(null);
  const [copyFeedback, setCopyFeedback] = useState<{ embed: string; message: string }>();
  const [testEmbedError, setTestEmbedError] = useState('');
  const [activeTab, setActiveTab] = useState<'content' | 'style' | 'drafts'>(state?.draftTab || (draftId && !savedDraft) ? 'drafts' : 'content');
  const [openFAQs, setOpenFAQs] = useState(configuredOpen.questionIds);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<'question' | 'answer' | null>(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkTarget, setLinkTarget] = useState('');
  const [linkText, setLinkText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');
  const [openCategories, setOpenCategories] = useState(configuredOpen.categoryIds);
  const dirty = draftName.trim() !== (savedDraft?.name ?? '') ||
    JSON.stringify(settings) !== JSON.stringify(savedDraft?.settings ?? defaults);

  useEffect(() => {
    const refresh = () => setSavedList(listFAQDrafts());
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  useEffect(() => {
    reorderFocus.current?.focus();
    reorderFocus.current = null;
    if (movedQuestionFocus.current) {
      document.getElementById('faq-move-' + movedQuestionFocus.current)?.focus();
      movedQuestionFocus.current = null;
    }
  }, [settings]);

  function moveQuestion(sourceId: string, questionId: string, destinationId: string, beforeId?: string, focus = false) {
    if (sourceId === destinationId) return;
    const source = settings.categories.find((category) => category.id === sourceId);
    const destination = settings.categories.find((category) => category.id === destinationId);
    const question = source?.faqs.find((item) => item.id === questionId);
    if (!question || !destination) return;
    const index = beforeId ? destination.faqs.findIndex((item) => item.id === beforeId) : destination.faqs.length;
    if (index < 0) return;
    const ordered = [...destination.faqs];
    ordered.splice(index, 0, question);
    const categories = settings.categories.map((category) => {
      if (category.id === sourceId) return { ...category, faqs: category.faqs.filter((item) => item.id !== questionId) };
      if (category.id === destinationId) return { ...category, faqs: ordered };
      return category;
    });
    movedQuestionFocus.current = focus ? questionId : null;
    setSettings({ ...settings, categories });
    setOpenCategories((current) => new Set(current).add(destinationId));
    setPreviewStatus(`${question.question.trim() || 'Question'} moved to ${destination.name.trim() || 'Category'}, position ${index + 1} of ${ordered.length}.`);
  }

  function crossCategoryDrop(destinationId: string, beforeId?: string) {
    const sourceId = drag?.categoryId;
    if (!drag || !sourceId || sourceId === destinationId) return undefined;
    return () => moveQuestion(sourceId, drag.sourceId, destinationId, beforeId);
  }

  function dropTarget(id: string, drop: (() => void) | undefined, placement: 'row' | 'before' | 'append' = 'row') {
    return {
      'data-faq-drop-target': drop && drag?.targetId === id ? placement : undefined,
      onDragOver(event: DragEvent<HTMLDivElement>) {
        if (!drag || !drop) return;
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
        if (drag.targetId !== id) setDrag({ ...drag, targetId: id });
      },
      onDragLeave(event: DragEvent<HTMLDivElement>) {
        if (drop && drag?.targetId === id && !(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
          setDrag({ ...drag, targetId: undefined });
        }
      },
      onDrop(event: DragEvent<HTMLDivElement>) {
        if (!drop) return;
        event.preventDefault();
        event.stopPropagation();
        drop();
        setDrag(null);
      },
    };
  }

  function reorderRow<Item extends { id: string }>(
    list: string, items: Item[], index: number, label: (item: Item) => string, commit: (ordered: Item[]) => void, categoryId?: string,
  ) {
    const { id } = items[index];

    function move(from: number, to: number, button?: HTMLButtonElement) {
      if (from < 0 || to < 0 || to >= items.length || from === to) return;
      const ordered = [...items];
      const [item] = ordered.splice(from, 1);
      ordered.splice(to, 0, item);
      reorderFocus.current = button ?? null;
      commit(ordered);
      setPreviewStatus(`${label(item)} moved to position ${to + 1} of ${items.length}.`);
    }

    const crossDrop = categoryId ? crossCategoryDrop(categoryId, id) : undefined;
    const localDrop = drag?.list === list && drag.sourceId !== id
      ? () => move(items.findIndex((item) => item.id === drag.sourceId), index)
      : undefined;
    const canDrag = !searchActive && (items.length > 1 || (categoryId && settings.categories.length > 1));
    return {
      dropProps: dropTarget(id, crossDrop ?? localDrop, crossDrop ? 'before' : 'row'),
      controls: canDrag && (
        <div className="faq-reorder-controls">
          <span className="faq-drag-handle" draggable aria-hidden="true" title={`Drag to reorder ${label(items[index])}`}
            onDragStart={(event) => {
              event.stopPropagation();
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', id);
              setDrag({ list, sourceId: id, categoryId });
            }}
            onDragEnd={() => setDrag(null)}>⠿</span>
          {items.length > 1 && <>
            <button type="button" aria-label={`Move ${label(items[index])} up`} aria-disabled={index === 0}
              onClick={(event) => move(index, index - 1, event.currentTarget)}>↑</button>
            <button type="button" aria-label={`Move ${label(items[index])} down`} aria-disabled={index === items.length - 1}
              onClick={(event) => move(index, index + 1, event.currentTarget)}>↓</button>
          </>}
        </div>
      ),
    };
  }

  function confirmLeavingDraft() {
    return !dirty || window.confirm('Leave this FAQ without saving your changes?');
  }

  function openDraft(id?: string) {
    if (!confirmLeavingDraft()) return;
    if (id) navigate(faqDraftUrl(id), { state: { draftTab: true } });
    else navigate('/faq-accordion', { state: { draftTab: true, newDraftKey: createFAQId() } });
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draftName.trim()) {
      setDraftStatus('Enter a name for this draft.');
      return;
    }
    try {
      const draft = saveFAQDraft(widgetId, draftName, settings);
      if (!savedDraft) {
        navigate(faqDraftUrl(draft.id), { replace: true, state: { draftTab: true, draftNotice: 'Draft saved.' } });
        return;
      }
      setSavedDraft(draft);
      setSavedList(listFAQDrafts());
      setDraftName(draft.name);
      setDraftStatus('Draft saved.');
    } catch {
      setDraftStatus('Could not save the draft. Check that browser storage is available.');
    }
  }

  function renameDraft() {
    if (!savedDraft || !draftName.trim()) return;
    const latest = readFAQDraft(savedDraft.id);
    if (!latest) {
      setDraftStatus('This draft is unavailable in this browser.');
      return;
    }
    try {
      const renamed = saveFAQDraft(latest.id, draftName, latest.settings);
      setSavedDraft({ ...savedDraft, name: renamed.name, updatedAt: renamed.updatedAt });
      setSavedList(listFAQDrafts());
      setDraftName(renamed.name);
      setDraftStatus('Draft renamed.');
    } catch {
      setDraftStatus('Could not rename the draft. Check that browser storage is available.');
    }
  }

  function duplicateDraft() {
    if (!savedDraft) return;
    try {
      const name = findFAQCopyName(draftName.trim() || savedDraft.name, listFAQDrafts());
      const duplicate = saveFAQDraft(createFAQId(), name, settings);
      navigate(faqDraftUrl(duplicate.id), { state: { draftTab: true, draftNotice: 'Draft duplicated.' } });
    } catch {
      setDraftStatus('Could not duplicate the draft. Check that browser storage is available.');
    }
  }

  function exportBackup() {
    const drafts = listFAQDrafts();
    if (drafts.length === 0) {
      setBackupStatus('There are no saved drafts to export.');
      return;
    }
    try {
      const url = URL.createObjectURL(new Blob([createFAQDraftBackup(drafts)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'decostudio-faq-accordion-drafts-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setBackupStatus('Backup downloaded.');
    } catch {
      setBackupStatus('Could not download the backup.');
    }
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || importingBackup) return;
    setImportingBackup(true);
    setBackupStatus('');
    try {
      const { imported, skipped, failed } = importFAQDraftBackup(await file.text());
      setSavedList(listFAQDrafts());
      const count = (number: number) => number + (number === 1 ? ' draft' : ' drafts');
      setBackupStatus([
        imported ? 'Imported ' + count(imported) + '.' : '',
        skipped ? 'Skipped ' + count(skipped) + ' already saved here.' : '',
        failed ? 'Could not save ' + count(failed) + '. Check browser storage and try again.' : '',
      ].filter(Boolean).join(' ') || 'This backup contains no drafts.');
    } catch (error) {
      setBackupStatus(error instanceof Error ? error.message : 'Could not read this backup.');
    } finally {
      setImportingBackup(false);
    }
  }

  const applyTemplate = (template: Template) => {
    setSettings({
      ...settings,
      accentColor: template.accentColor,
      bgColor: template.bgColor,
      textColor: template.textColor,
      questionColor: template.questionColor,
      borderRadius: template.borderRadius,
      rowStyle: template.rowStyle,
      columns: template.columns,
    });
  };

  const openEmbedTest = (event: MouseEvent<HTMLAnchorElement>) => {
    try {
      if (!testPayload) saveFAQEmbedTest(widgetId, settings, savedDraft?.id);
      setTestEmbedError('');
    } catch {
      event.preventDefault();
      setTestEmbedError('The test page could not be saved. Check browser storage and try again.');
    }
  };

  const addFAQ = () => {
    const newFAQ: FAQItem = {
      id: createFAQId(),
      question: 'New Question',
      answer: 'Answer goes here...'
    };
    setSettings({
      ...settings,
      faqs: [...settings.faqs, newFAQ]
    });
  };

  const removeFAQ = (id: string) => {
    if (settings.faqs.length <= 1) {
      alert('You must have at least one FAQ item');
      return;
    }
    setSettings({
      ...settings,
      faqs: settings.faqs.filter(faq => faq.id !== id)
    });
  };

  const updateFAQ = (id: string, field: keyof FAQItem, value: string) => {
    setSettings({
      ...settings,
      faqs: settings.faqs.map(faq =>
        faq.id === id ? { ...faq, [field]: value } : faq
      )
    });
  };

  const insertLink = () => {
    const link = faqAnswerLink(linkUrl, linkText.trim());
    if (!link || !linkText.trim()) {
      setLinkError('Enter link text and a valid URL.');
      return;
    }
    const category = settings.categories.find((group) => group.faqs.some((faq) => faq.id === linkTarget));
    const faq = (category?.faqs ?? settings.faqs).find((item) => item.id === linkTarget);
    if (faq) {
      const answer = faq.answer + ' ' + link;
      if (category) updateCategoryFAQ(category.id, faq.id, 'answer', answer);
      else updateFAQ(faq.id, 'answer', answer);
    }
    setShowLinkModal(false);
  };

  const openLinkEditor = (id: string) => {
    setLinkTarget(id);
    setLinkText('');
    setLinkUrl('');
    setLinkError('');
    setShowLinkModal(true);
  };

  function restorePreviewOpening({ questionIds, categoryIds } = configuredOpen) {
    setOpenFAQs(questionIds);
    setOpenCategories(categoryIds);
    setClosedSearchCategories(new Set());
  }

  function applyOpeningSettings(next: FAQSettings) {
    setSettings(next);
    restorePreviewOpening(getFAQOpeningDefaults(next));
  }

  function resetPreview() {
    setSearchQuery('');
    restorePreviewOpening();
    setPreviewStatus('Preview reset.');
  }

  function setOpeningDefault(kind: 'question' | 'category', id: string, opened: boolean) {
    // When editing a legacy draft, preserve the first-question choice in both layouts.
    const questionIds = new Set(settings.defaultOpenQuestionIds ?? Array.from(getFAQOpeningDefaults(settings, false).questionIds)
      .concat(Array.from(getFAQOpeningDefaults(settings, true).questionIds)));
    const categoryIds = new Set(settings.defaultOpenCategoryIds);
    const chosen = kind === 'question' ? questionIds : categoryIds;
    if (opened) {
      chosen.add(id);
    } else {
      chosen.delete(id);
      if (kind === 'category') {
        const category = settings.categories.find((group) => group.id === id);
        category?.faqs.forEach((faq) => questionIds.delete(faq.id));
      }
    }
    applyOpeningSettings({
      ...settings,
      defaultOpen: false,
      defaultOpenQuestionIds: Array.from(questionIds),
      defaultOpenCategoryIds: Array.from(categoryIds),
    });
  }

  function defaultQuestionOption(faq: FAQItem) {
    const label = faq.question.trim() || 'Question';
    return (
      <label key={faq.id} className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" className="mt-1 accent-indigo-700" checked={configuredOpen.questionIds.has(faq.id)}
          aria-label={`Open question ${label} by default`}
          onChange={(event) => setOpeningDefault('question', faq.id, event.target.checked)} />
        <span className="min-w-0 break-words">{label}</span>
      </label>
    );
  }

  const addCategory = () => {
    const newCategory: FAQCategory = {
      id: createFAQId(),
      name: 'New Category',
      faqs: []
    };
    setSettings({
      ...settings,
      categories: [...settings.categories, newCategory]
    });
    setOpenCategories((current) => new Set(current).add(newCategory.id));
  };

  const updateCategory = (id: string, name: string) => {
    setSettings({
      ...settings,
      categories: settings.categories.map(cat =>
        cat.id === id ? { ...cat, name } : cat
      )
    });
  };

  const removeCategory = (id: string) => {
    setSettings({
      ...settings,
      categories: settings.categories.filter(cat => cat.id !== id)
    });
  };

  const addFAQToCategory = (categoryId: string) => {
    const newFAQ: FAQItem = {
      id: createFAQId(),
      question: 'New Question',
      answer: 'Answer goes here...'
    };
    setSettings({
      ...settings,
      categories: settings.categories.map(cat =>
        cat.id === categoryId ? { ...cat, faqs: [...cat.faqs, newFAQ] } : cat
      )
    });
  };

  const updateCategoryFAQ = (categoryId: string, faqId: string, field: keyof FAQItem, value: string) => {
    setSettings({
      ...settings,
      categories: settings.categories.map(cat =>
        cat.id === categoryId
          ? { ...cat, faqs: cat.faqs.map(faq => faq.id === faqId ? { ...faq, [field]: value } : faq) }
          : cat
      )
    });
  };

  const removeCategoryFAQ = (categoryId: string, faqId: string) => {
    setSettings({
      ...settings,
      categories: settings.categories.map(cat =>
        cat.id === categoryId
          ? { ...cat, faqs: cat.faqs.filter(faq => faq.id !== faqId) }
          : cat
      )
    });
  };

  const toggleCategory = (id: string) => {
    if (searchActive) {
      setClosedSearchCategories((closed) => {
        const next = new Set(closed);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
      return;
    }
    const newOpenCategories = new Set(openCategories);
    if (newOpenCategories.has(id)) {
      newOpenCategories.delete(id);
    } else {
      newOpenCategories.add(id);
    }
    setOpenCategories(newOpenCategories);
  };

  const toggleFAQ = (id: string) => {
    setOpenFAQs((current) => {
      const updated = new Set(current);
      if (updated.has(id)) {
        updated.delete(id);
      } else {
        if (!settings.allowMultipleOpen) updated.clear();
        updated.add(id);
      }
      return updated;
    });
  };

  function setAllExpanded(expanded: boolean) {
    const ids = searchActive ? matches : activeQuestions.map(({ id }) => id);
    setOpenFAQs((current) => {
      const updated = new Set(current);
      ids.forEach((id) => {
        if (expanded) updated.add(id);
        else updated.delete(id);
      });
      return updated;
    });
    if (!settings.useCategories) return;
    const categoryIds = settings.categories.map(({ id }) => id);
    if (searchActive) {
      setClosedSearchCategories(new Set(expanded ? [] : categoryIds));
    } else {
      setOpenCategories(new Set(expanded ? categoryIds : []));
    }
  }

  const embed = useMemo(() => faqAccordionEmbed(settings, widgetId), [settings, widgetId]);
  const copyEmbedCode = async () => {
    try {
      await navigator.clipboard.writeText(embed);
      setCopyFeedback({ embed, message: 'Embed code copied.' });
    } catch {
      embedField.current?.focus();
      embedField.current?.select();
      setCopyFeedback({ embed, message: 'Code selected. Use your device?s copy shortcut.' });
    }
  };

  return (
    <div className="faq-accordion-page">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1>FAQ Accordion</h1>
          <button className="home-btn" onClick={() => { if (confirmLeavingDraft()) navigate('/'); }}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.293 2.293a1 1 0 011.414 0l7 7A1 1 0 0117 11h-1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-3a1 1 0 00-1-1H9a1 1 0 00-1 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-6H3a1 1 0 01-.707-1.707l7-7z"/>
            </svg>
            Home
          </button>
        </div>

        <div className="tab-navigation">
          <button
            className={`tab-nav-btn ${activeTab === 'content' ? 'active' : ''}`}
            onClick={() => setActiveTab('content')}
            aria-pressed={activeTab === 'content'}
          >
            Content
          </button>
          <button
            className={`tab-nav-btn ${activeTab === 'style' ? 'active' : ''}`}
            onClick={() => setActiveTab('style')}
            aria-pressed={activeTab === 'style'}
          >
            Style
          </button>
          <button className={`tab-nav-btn ${activeTab === 'drafts' ? 'active' : ''}`}
            onClick={() => setActiveTab('drafts')} aria-pressed={activeTab === 'drafts'}>
            Drafts
          </button>
        </div>
        <a href="#faq-preview" className="faq-preview-jump">Jump to live preview</a>

        <div className="tab-content">
          {activeTab === 'drafts' && (
            <section className="tab-pane active" aria-labelledby="faq-drafts-title">
              <h2 className="section-title" id="faq-drafts-title">Saved drafts</h2>
              <p className="faq-field-hint mb-4">Drafts are saved in this browser.</p>
              {savedList.length > 0 && (
                <div className="control-group">
                  <label htmlFor="faq-saved-draft">Saved draft</label>
                  <select id="faq-saved-draft" className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm"
                    value={selectedDraftId} onChange={(event) => setSelectedDraftId(event.target.value)}>
                    <option value="">Choose a draft</option>
                    {savedList.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                  </select>
                  <button type="button" className="faq-draft-button self-start"
                    disabled={!selectedDraftId || selectedDraftId === savedDraft?.id}
                    onClick={() => openDraft(selectedDraftId)}>Open draft</button>
                </div>
              )}
              <form onSubmit={saveDraft} className="space-y-3">
                <div className="control-group">
                  <label htmlFor="faq-draft-name">Draft name</label>
                  <input id="faq-draft-name" type="text" value={draftName} maxLength={faqDraftNameLimit}
                    onChange={(event) => { setDraftName(event.target.value); setDraftStatus(''); }} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className="rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-800">Save draft</button>
                  {savedDraft && <>
                    <button type="button" className="faq-draft-button"
                      disabled={!draftName.trim() || draftName.trim() === savedDraft.name} onClick={renameDraft}>Rename</button>
                    <button type="button" className="faq-draft-button" onClick={duplicateDraft}>Duplicate</button>
                  </>}
                  <button type="button" className="faq-draft-button" disabled={!draftId && !dirty}
                    onClick={() => openDraft()}>New draft</button>
                </div>
              </form>
              <p role="status" aria-label="Draft status" className="faq-field-hint mt-3">{draftStatus}</p>
              {dirty && <p className="faq-field-hint mt-1">Unsaved changes</p>}
              <section className="mt-4 border-t border-slate-200 pt-4" aria-labelledby="faq-backups-title">
                <h3 className="section-title" id="faq-backups-title">JSON backups</h3>
                <p className="faq-field-hint mb-3">Export all saved drafts to move them to another browser. Import keeps the drafts already saved here.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="faq-draft-button" disabled={!savedList.length || importingBackup}
                    onClick={exportBackup}>Export JSON</button>
                  <button type="button" className="faq-draft-button" disabled={importingBackup}
                    onClick={() => backupInput.current?.click()}>{importingBackup ? 'Importing…' : 'Import JSON'}</button>
                  <input type="file" accept=".json,application/json" ref={backupInput} hidden onChange={importBackup} />
                </div>
                <p role="status" className="faq-field-hint mt-2">{backupStatus}</p>
              </section>
            </section>
          )}
          {activeTab === 'content' && (
            <div className="tab-pane active">
              <div className="content-section">
                <h3 className="section-title">Heading</h3>
                <div className="control-group">
                  <label htmlFor="title">Title</label>
                  <input
                    type="text"
                    id="title"
                    value={settings.title}
                    onChange={(e) => setSettings({...settings, title: e.target.value})}
                    placeholder="Frequently Asked Questions"
                  />
                </div>
                <div className="control-group" role="group" aria-label="Heading level">
                  <span className="control-label-text">Heading level</span>
                  <div className="segmented-control">
                    {(['h1', 'h2', 'h3', 'p'] as const).map(tag => (
                      <div key={tag} className="segmented-option">
                        <input
                          type="radio"
                          id={`title-${tag}`}
                          name="titleTag"
                          checked={settings.titleTag === tag}
                          onChange={() => setSettings({...settings, titleTag: tag})}
                        />
                        <label htmlFor={`title-${tag}`}>{tag.toUpperCase()}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="content-section">
                <h3 className="section-title">Questions & categories</h3>
                <div className="control-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={settings.useCategories}
                      onChange={(event) => applyOpeningSettings({ ...settings, useCategories: event.target.checked })}
                    />
                    <span>Group questions into categories</span>
                  </label>
                </div>
                <div className="control-group">
                  <label>
                    <input type="checkbox" checked={Boolean(settings.showSearch)}
                      onChange={(event) => {
                        setSettings({ ...settings, showSearch: event.target.checked });
                        setSearchQuery('');
                        setClosedSearchCategories(new Set());
                      }} />
                    <span>Show search bar</span>
                  </label>
                </div>
              </div>

              {settings.useCategories ? (
                <div className="content-section">
                  <h3 className="section-title">Manage Categories</h3>
                  <p style={{ color: '#888', fontSize: '0.85rem', marginBottom: '12px' }}>
                    Add a category, then add questions inside it in the preview.
                  </p>
                  <button className="add-faq-btn" onClick={addCategory}>
                    + Add Category
                  </button>
                </div>
              ) : (
                <div className="content-section">
                  <h3 className="section-title">Manage FAQs</h3>
                  <p style={{ color: '#888', fontSize: '0.85rem', marginBottom: '12px' }}>
                    Click on questions or answers in the preview to edit them inline. Use the button below to add more FAQs.
                  </p>
                  <button className="add-faq-btn" onClick={addFAQ}>
                    + Add FAQ
                  </button>
                </div>
              )}
              <div className="content-section">
                <h3 className="section-title">Opening behavior</h3>
                <div className="control-group">
                  <label>
                    <input type="checkbox" checked={Boolean(settings.showBulkControls)}
                      onChange={(event) => setSettings({ ...settings, showBulkControls: event.target.checked })} />
                    <span>Show Expand All and Collapse All</span>
                  </label>
                </div>
                <div className="control-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={settings.allowMultipleOpen}
                      onChange={(e) => setSettings({...settings, allowMultipleOpen: e.target.checked})}
                    />
                    <span>Allow Multiple Items Open</span>
                  </label>
                </div>

                <details className="mb-4 rounded-lg border border-slate-200 px-3 py-2">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-800">Choose items to open by default</summary>
                  <div className="mt-3 space-y-3">
                    {settings.useCategories ? (
                      settings.categories.length > 0 ? <>
                        <p className="faq-field-hint">Selecting a question also opens its category. Unchecking a category also unchecks its questions.</p>
                        {settings.categories.map((category) => {
                          const label = category.name.trim() || 'Category';
                          return <div key={category.id} className="space-y-2 rounded-md bg-slate-50 p-2">
                            <label className="flex items-start gap-2 text-sm font-semibold text-slate-800">
                              <input type="checkbox" className="mt-1 accent-indigo-700" checked={configuredOpen.categoryIds.has(category.id)}
                                aria-label={`Open category ${label} by default`}
                                onChange={(event) => setOpeningDefault('category', category.id, event.target.checked)} />
                              <span className="min-w-0 break-words">{label}</span>
                            </label>
                            <div className="space-y-2 pl-5">{category.faqs.map(defaultQuestionOption)}</div>
                          </div>;
                        })}
                      </> : <p className="faq-field-hint">Add a category to choose what opens.</p>
                    ) : settings.faqs.map(defaultQuestionOption)}
                  </div>
                </details>

                <div className="control-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={settings.showIcon}
                      onChange={(e) => setSettings({...settings, showIcon: e.target.checked})}
                    />
                    <span>Show +/- Icons</span>
                  </label>
                </div>
              </div>

            </div>
          )}

          {activeTab === 'style' && (
            <div className="tab-pane active">
              <div className="content-section">
                <h3 className="section-title">Templates</h3>
                <div className="control-group">
                  <p className="faq-field-hint">Apply a layout and color preset to your current questions and categories.</p>
                  <div className="faq-template-grid" role="group" aria-label="Style templates">
                    {templates.map((template) => (
                      <button
                        key={template.name}
                        className="faq-template-card"
                        type="button"
                        onClick={() => applyTemplate(template)}
                        aria-pressed={settings.accentColor === template.accentColor && settings.bgColor === template.bgColor &&
                          settings.textColor === template.textColor && settings.questionColor === template.questionColor &&
                          settings.borderRadius === template.borderRadius &&
                          (settings.rowStyle ?? 'cards') === (template.rowStyle ?? 'cards') &&
                          (settings.columns ?? 1) === (template.columns ?? 1)}
                      >
                        <span className="faq-template-thumbnail" aria-hidden="true" data-row-style={template.rowStyle}
                          data-columns={template.columns} style={{
                            '--sample-bg': template.bgColor, '--sample-ink': template.questionColor,
                            '--sample-accent': template.accentColor, '--sample-radius': Math.min(5, template.borderRadius) + 'px',
                          } as CSSProperties}>
                          <span className="faq-template-thumbnail-title" />
                          <span className="faq-template-thumbnail-rows">
                            <span className="faq-template-thumbnail-row is-open"><span /></span>
                            <span className="faq-template-thumbnail-row" />
                            <span className="faq-template-thumbnail-row" />
                            {template.columns === 2 && <span className="faq-template-thumbnail-row" />}
                          </span>
                        </span>
                        <span className="faq-template-name">{template.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="content-section">
                <h3 className="section-title">Appearance</h3>
                <div className="control-group">
                  <label htmlFor="faq-row-style">Question style</label>
                  <select id="faq-row-style" value={settings.rowStyle ?? 'cards'}
                    onChange={(event) => setSettings({ ...settings, rowStyle: event.target.value as FAQSettings['rowStyle'] })}>
                    <option value="cards">Cards</option>
                    <option value="dividers">Dividers</option>
                    <option value="accent">Accent stripe</option>
                  </select>
                </div>
                <div className="control-group">
                  <label htmlFor="faq-columns">Layout</label>
                  <select id="faq-columns" value={settings.columns ?? 1}
                    onChange={(event) => setSettings({ ...settings, columns: event.target.value === '2' ? 2 : 1 })}>
                    <option value="1">One column</option>
                    <option value="2">Two columns when space allows</option>
                  </select>
                </div>
                <div className="control-group">
                  <label htmlFor="borderRadius">
                    <span className="control-label-text">Border Radius</span>
                    <span className="control-value">{settings.borderRadius}px</span>
                  </label>
                  <input
                    type="range"
                    id="borderRadius"
                    min="0"
                    max="30"
                    value={settings.borderRadius}
                    onChange={(e) => setSettings({...settings, borderRadius: parseInt(e.target.value)})}
                  />
                </div>
              </div>

              <div className="content-section">
                <h3 className="section-title">Colors</h3>
                <div className="control-group">
                  <label htmlFor="accentColor">Accent Color</label>
                  <input
                    type="color"
                    id="accentColor"
                    value={settings.accentColor}
                    onChange={(e) => setSettings({...settings, accentColor: e.target.value})}
                  />
                </div>

                <div className="control-group">
                  <label htmlFor="bgColor">Background Color</label>
                  <input
                    type="color"
                    id="bgColor"
                    value={settings.bgColor}
                    onChange={(e) => setSettings({...settings, bgColor: e.target.value})}
                  />
                </div>

                <div className="control-group">
                  <label htmlFor="questionColor">Question Color</label>
                  <input
                    type="color"
                    id="questionColor"
                    value={settings.questionColor}
                    onChange={(e) => setSettings({...settings, questionColor: e.target.value})}
                  />
                </div>

                <div className="control-group">
                  <label htmlFor="textColor">Answer Text Color</label>
                  <input
                    type="color"
                    id="textColor"
                    value={settings.textColor}
                    onChange={(e) => setSettings({...settings, textColor: e.target.value})}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="main-content">
        <div className="preview-area" id="faq-preview">
          <div className="mx-auto flex w-full max-w-[800px] flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-700">Live preview</h2>
            <button type="button" className="faq-draft-button" onClick={resetPreview}>Reset preview</button>
          </div>
          {!searchActive && (settings.useCategories
            ? settings.categories.length > 1 || settings.categories.some((category) => category.faqs.length > 1)
            : settings.faqs.length > 1) &&
            <p className="faq-preview-label faq-reorder-hint">
              Drag the dotted handles or use the arrow buttons to reorder.
              {settings.useCategories && settings.categories.length > 1 &&
                ' Drop a question on another category’s heading to add it at the end, or on a question to insert it before that question.'}
            </p>}
          <p className="sr-only" role="status">{previewStatus}</p>
          <div className="faq-widget-preview" data-row-style={settings.rowStyle ?? 'cards'} data-columns={settings.columns ?? 1}
            style={{
              '--preview-accent': settings.accentColor, '--preview-bg': settings.bgColor,
              '--preview-radius': settings.borderRadius + 'px',
            } as CSSProperties}>
            {settings.title && React.createElement(
              settings.titleTag,
              { className: 'faq-widget-heading', style: { color: settings.questionColor, background: settings.bgColor, borderRadius: settings.borderRadius } },
              settings.title
            )}
            {settings.showSearch && (
              <div className="mb-4 rounded-lg border border-slate-300 px-4 py-3 text-sm"
                style={{ background: settings.bgColor, color: settings.questionColor, borderRadius: settings.borderRadius }}>
                <label className="grid gap-1.5 font-semibold">Search FAQs
                  <input type="search" value={searchQuery} placeholder="Search questions and answers"
                    className="w-full rounded-md border border-slate-400 bg-transparent px-2.5 py-2 font-normal"
                    onChange={(event) => {
                      setSearchQuery(event.target.value);
                      setClosedSearchCategories(new Set());
                    }} />
                </label>
                <p role="status" className="mt-1.5 empty:mt-0">{searchActive ? faqSearchStatus(matches.size) : ''}</p>
              </div>
            )}
            {settings.showBulkControls && (
              <div role="group" aria-label="FAQ controls" className="mb-4 flex flex-wrap gap-2">
                <button type="button" className="faq-draft-button" disabled={!hasBulkTargets} onClick={() => setAllExpanded(true)}>Expand All</button>
                <button type="button" className="faq-draft-button" disabled={!hasBulkTargets} onClick={() => setAllExpanded(false)}>Collapse All</button>
              </div>
            )}
            {settings.useCategories ? (
              <div className="faq-categories">
                {settings.categories.map((category, categoryIndex) => {
                  if (searchActive && !category.faqs.some(({ id }) => matches.has(id))) return null;
                  const isCategoryOpen = searchActive ? !closedSearchCategories.has(category.id) : openCategories.has(category.id);
                  const categoryOrder = reorderRow('categories', settings.categories, categoryIndex,
                    (item) => 'category ' + (item.name.trim() || 'Category'),
                    (categories) => setSettings((current) => ({ ...current, categories })));
                  return (
                    <div key={category.id} className="faq-category" {...categoryOrder.dropProps}>
                      <div className="faq-category-header" style={{ background: settings.bgColor }}
                        {...dropTarget(category.id, crossCategoryDrop(category.id), 'append')}>
                        <h3
                          contentEditable
                          suppressContentEditableWarning
                          onBlur={(e) => updateCategory(category.id, e.currentTarget.textContent || '')}
                          style={{ color: settings.questionColor }}
                        >
                          {category.name}
                        </h3>
                        <div className="category-actions">
                          {categoryOrder.controls}
                          {settings.categories.length > 1 && (
                            <button
                              className="remove-faq-icon"
                              onClick={(e) => { e.stopPropagation(); removeCategory(category.id); }}
                              title="Remove Category"
                            >
                              ×
                            </button>
                          )}
                          <button
                            className="toggle-faq-icon"
                            onClick={() => toggleCategory(category.id)}
                            aria-expanded={isCategoryOpen}
                            aria-label={`Toggle category ${category.name}`}
                            style={{ color: settings.accentColor }}
                          >
                            {isCategoryOpen ? '−' : '+'}
                          </button>
                        </div>
                      </div>
                      {isCategoryOpen && (
                        <div className="category-faqs">
                          <div className="faq-grid">
                            {category.faqs.map((faq, index) => {
                              if (searchActive && !matches.has(faq.id)) return null;
                              const isOpen = openFAQs.has(faq.id);
                              const isEditingQuestion = editingId === faq.id && editingField === 'question';
                              const isEditingAnswer = editingId === faq.id && editingField === 'answer';
                              const order = reorderRow('category:' + category.id, category.faqs, index,
                                (item) => 'question ' + (item.question.trim() || 'Question'),
                                (faqs) => setSettings((current) => ({
                                  ...current, categories: current.categories.map((group) =>
                                    group.id === category.id ? { ...group, faqs } : group),
                                })), category.id);

                              return (
                                <div
                                  key={faq.id}
                                  className={`faq-card ${isOpen ? 'open' : ''}`}
                                  {...order.dropProps}
                                  style={{
                                    background: settings.bgColor,
                                    borderColor: isOpen ? settings.accentColor : '#e0e0e0'
                                  }}
                                >
                                  <div className="faq-card-header">
                                    <div
                                      className="faq-question-editable"
                                      onClick={() => {
                                        setEditingId(faq.id);
                                        setEditingField('question');
                                      }}
                                      style={{ color: settings.questionColor }}
                                    >
                                      {isEditingQuestion ? (
                                        <input
                                          type="text"
                                          value={faq.question}
                                          onChange={(e) => updateCategoryFAQ(category.id, faq.id, 'question', e.target.value)}
                                          onBlur={() => {
                                            setEditingId(null);
                                            setEditingField(null);
                                          }}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              setEditingId(null);
                                              setEditingField(null);
                                            }
                                          }}
                                          autoFocus
                                          className="inline-edit-input"
                                        />
                                      ) : (
                                        <span>{faq.question}</span>
                                      )}
                                    </div>
                                    <div className="faq-card-actions">
                                      {order.controls}
                                      {category.faqs.length > 0 && (
                                        <button
                                          className="remove-faq-icon"
                                          onClick={() => removeCategoryFAQ(category.id, faq.id)}
                                          title="Remove FAQ"
                                        >
                                          ×
                                        </button>
                                      )}
                                      <button
                                        className="toggle-faq-icon"
                                        onClick={() => toggleFAQ(faq.id)}
                                        aria-expanded={isOpen}
                                        aria-label={`Toggle answer for ${faq.question}`}
                                        style={{ color: settings.accentColor }}
                                      >
                                        {settings.showIcon ? (isOpen ? '−' : '+') : isOpen ? 'Hide' : 'Show'}
                                      </button>
                                    </div>
                                  </div>
                                  {!searchActive && settings.categories.length > 1 && (
                                    <select id={`faq-move-${faq.id}`} className="faq-move-category" value=""
                                      aria-label={`Move question ${faq.question.trim() || 'Question'} to category`}
                                      onChange={(event) => {
                                        if (event.target.value) moveQuestion(category.id, faq.id, event.target.value, undefined, true);
                                      }}>
                                      <option value="">Move to category</option>
                                      {settings.categories.filter((group) => group.id !== category.id).map((group) => (
                                        <option key={group.id} value={group.id}>{group.name.trim() || 'Category'}</option>
                                      ))}
                                    </select>
                                  )}
                                  {isOpen && (
                                    <div className="faq-answer-editable">
                                      {isEditingAnswer ? (
                                        <div onBlur={(event) => {
                                          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                                            setEditingId(null);
                                            setEditingField(null);
                                          }
                                        }}>
                                          <textarea
                                            aria-label="Edit answer"
                                            value={faq.answer}
                                            onChange={(e) => updateCategoryFAQ(category.id, faq.id, 'answer', e.target.value)}
                                            autoFocus
                                            className="inline-edit-textarea"
                                            style={{ color: settings.textColor }}
                                          />
                                          <button
                                            className="add-link-btn"
                                            onClick={() => openLinkEditor(faq.id)}
                                            onMouseDown={(e) => e.preventDefault()}
                                          >
                                            + Add Link
                                          </button>
                                        </div>
                                      ) : (
                                        <div
                                          onClick={(event) => {
                                            if (event.target instanceof Element && event.target.closest('a')) return;
                                            setEditingId(faq.id);
                                            setEditingField('answer');
                                          }}
                                          style={{ color: settings.textColor }}
                                          className="answer-text"
                                          dangerouslySetInnerHTML={{ __html: safeFAQAnswer(faq.answer) }}
                                        />
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          <button className="add-faq-to-category-btn" onClick={() => addFAQToCategory(category.id)}>
                            + Add FAQ to {category.name}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
            <div className="faq-grid">
              {settings.faqs.map((faq, index) => {
                if (searchActive && !matches.has(faq.id)) return null;
                const isOpen = openFAQs.has(faq.id);
                const isEditingQuestion = editingId === faq.id && editingField === 'question';
                const isEditingAnswer = editingId === faq.id && editingField === 'answer';
                const order = reorderRow('questions', settings.faqs, index,
                  (item) => 'question ' + (item.question.trim() || 'Question'),
                  (faqs) => setSettings((current) => ({ ...current, faqs })));

                return (
                  <div
                    key={faq.id}
                    className={`faq-card ${isOpen ? 'open' : ''}`}
                    {...order.dropProps}
                    style={{
                      background: settings.bgColor,
                      borderColor: isOpen ? settings.accentColor : '#e0e0e0'
                    }}
                  >
                    <div className="faq-card-header">
                      <div
                        className="faq-question-editable"
                        onClick={() => {
                          setEditingId(faq.id);
                          setEditingField('question');
                        }}
                        style={{ color: settings.questionColor }}
                      >
                        {isEditingQuestion ? (
                          <input
                            type="text"
                            value={faq.question}
                            onChange={(e) => updateFAQ(faq.id, 'question', e.target.value)}
                            onBlur={() => {
                              setEditingId(null);
                              setEditingField(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                setEditingId(null);
                                setEditingField(null);
                              }
                            }}
                            autoFocus
                            className="inline-edit-input"
                          />
                        ) : (
                          <span>{faq.question}</span>
                        )}
                      </div>
                      <div className="faq-card-actions">
                        {order.controls}
                        {settings.faqs.length > 1 && (
                          <button
                            className="remove-faq-icon"
                            onClick={() => removeFAQ(faq.id)}
                            title="Remove FAQ"
                          >
                            ×
                          </button>
                        )}
                        <button
                          className="toggle-faq-icon"
                          onClick={() => toggleFAQ(faq.id)}
                          aria-expanded={isOpen}
                          aria-label={`Toggle answer for ${faq.question}`}
                          style={{ color: settings.accentColor }}
                        >
                          {settings.showIcon ? (isOpen ? '−' : '+') : isOpen ? 'Hide' : 'Show'}
                        </button>
                      </div>
                    </div>
                    {isOpen && (
                      <div className="faq-answer-editable">
                        {isEditingAnswer ? (
                          <div onBlur={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                              setEditingId(null);
                              setEditingField(null);
                            }
                          }}>
                            <textarea
                              aria-label="Edit answer"
                              value={faq.answer}
                              onChange={(e) => updateFAQ(faq.id, 'answer', e.target.value)}
                              autoFocus
                              className="inline-edit-textarea"
                              style={{ color: settings.textColor }}
                            />
                            <button
                              className="add-link-btn"
                              onClick={() => openLinkEditor(faq.id)}
                              onMouseDown={(e) => e.preventDefault()}
                            >
                              + Add Link
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={(event) => {
                              if (event.target instanceof Element && event.target.closest('a')) return;
                              setEditingId(faq.id);
                              setEditingField('answer');
                            }}
                            style={{ color: settings.textColor }}
                            className="answer-text"
                            dangerouslySetInnerHTML={{ __html: safeFAQAnswer(faq.answer) }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            )}
          </div>

          <div className="export-section">
            <h2>Embed Code</h2>
            <p>On your site, visitors can open an answer and choose <strong>Copy link</strong> to share that question.</p>
            <p>Copy and paste this code into your website to display your FAQ accordion.</p>
            <textarea className="code-box" aria-label="Generated embed code" rows={5} ref={embedField} readOnly value={embed} onFocus={(event) => event.currentTarget.select()} />
            <div className="faq-export-actions">
              <button className="copy-btn" onClick={copyEmbedCode}>Copy embed code</button>
              <a className="faq-draft-button" href={faqEmbedTestUrl(widgetId, testPayload)} target="_blank" rel="noreferrer" onClick={openEmbedTest}>
                Test embed
              </a>
            </div>
            {testEmbedError && <p role="alert">{testEmbedError}</p>}
            <p role="status">{copyFeedback?.embed === embed ? copyFeedback.message : ''}</p>
          </div>
        </div>
      </div>

      {showLinkModal && (
        <div className="modal-overlay" onClick={() => setShowLinkModal(false)}>
          <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="faq-link-title"
            onClick={(e) => e.stopPropagation()} onKeyDown={(event) => { if (event.key === 'Escape') setShowLinkModal(false); }}>
            <h3 id="faq-link-title">Add link</h3>
            <div className="control-group">
              <label htmlFor="faq-link-text">Link text</label>
              <input
                id="faq-link-text"
                type="text"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                placeholder="Click here"
                autoFocus
              />
            </div>
            <div className="control-group">
              <label htmlFor="faq-link-url">URL</label>
              <input
                id="faq-link-url"
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
            {linkError && <p role="alert" className="faq-link-error">{linkError}</p>}
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowLinkModal(false)}>Cancel</button>
              <button className="insert-btn" onClick={insertLink}>Insert Link</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FAQAccordionPage;
