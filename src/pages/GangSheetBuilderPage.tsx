import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { PointerEvent, Ref } from 'react';
import { flushSync } from 'react-dom';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  arrangeItems, decoCartProduct, defaultSheet, defaultSheetSpacing, findPosition, fitArtworkToSheet, fitsSheet, footprint,
  gangSheetCustomerLink, gangSheetFilename, gangSheetStorefront, maxSheetItems, maxSheetSpacing, overlaps, populatePositions, productUrl,
  renderSheet, resetArtworkToPrintSize, resizePlacement, sheetDpi, snapArtwork, validSheet,
} from './gangSheet';
import type { Placement, ResizeCorner, SheetItem, SheetSize, SnapGuides } from './gangSheet';
import {
  defaultGangSheetBranding, gangSheetAlignments, gangSheetContrastColor, gangSheetTitleLimit, maxGangSheetEmbedHeight,
  maxGangSheetLogoSize, maxGangSheetTitleFontSize, minGangSheetEmbedHeight, minGangSheetLogoSize, minGangSheetTitleFontSize,
  normalizeGangSheetBranding, prepareGangSheetLogo, readGangSheetBrandingFragment,
} from './gangSheetBranding';
import { emptySheetHistory, gangSheetHistory, hasPendingLayoutEdit } from './gangSheetHistory';
import { sendSheetToStorefront } from './gangSheetStorefront';
import type { StorefrontFields } from './gangSheetStorefront';
import GangSheetCheckoutGuide from './GangSheetCheckoutGuide';
import SavedGangSheetSetups from './SavedGangSheetSetups';
import { gangSheetSetupContext, gangSheetSetupEmbed, gangSheetVerificationKey } from './gangSheetSetups';
import type { GangSheetSetupSnapshot } from './gangSheetSetups';
import './GangSheetBuilderPage.css';

const cartStores = ['https://www.detailatl.com', 'https://dnpreview_rchavez-d.secure-decoration.com'];
const maxFileSize = 20 * 1024 * 1024;
const snapDistancePx = 8;
const zoomOptions = [50, 75, 100, 125, 150, 200, 250, 300];
const maxSheetViewWidthRem = 36;
const wheelZoomStepPx = 40;
type CanvasZoom = number | 'fit';
const roundPosition = (value: number) => Math.round(value * 1000) / 1000;
const resizeCorners: ResizeCorner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const arrowMoves = new Map([
  ['ArrowLeft', [-0.125, 0]], ['ArrowRight', [0.125, 0]],
  ['ArrowUp', [0, -0.125]], ['ArrowDown', [0, 0.125]],
]);

function resizeHandlePosition(start: number, length: number, total: number, trailing: boolean) {
  const edge = (start + (trailing ? length : 0)) / total * 100;
  const midpoint = (start + length / 2) / total * 100;
  // Leave a gap between opposing handles on artwork narrower than the pointer targets.
  const center = `clamp(28px, ${midpoint}%, calc(100% - 28px))`;
  const ideal = `calc(${edge}% - 13px)`;
  const position = trailing ? `max(${ideal}, calc(${center} + 2px))` : `min(${ideal}, calc(${center} - 28px))`;
  return `clamp(0px, ${position}, calc(100% - 26px))`;
}

function ArtworkNumber({ label, value, min = 0, inputRef, onChange, onCommit }: {
  label: string; value: number; min?: number; inputRef?: Ref<HTMLInputElement>;
  onChange: (value: number) => void; onCommit: () => void;
}) {
  const [input, setInput] = useState<string>();
  return <label>{label}<input ref={inputRef} type="number" min={min} step="any" value={input ?? roundPosition(value)}
    onChange={(event) => {
      setInput(event.target.value);
      const next = event.target.valueAsNumber;
      if (Number.isFinite(next) && next >= min && next <= 1000) onChange(next);
    }} onBlur={() => { setInput(undefined); onCommit(); }}
    onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} /></label>;
}

function artworkResolution(item: SheetItem) {
  const dpi = item.image.naturalWidth / item.width;
  const roundedDpi = Math.floor(dpi + 1e-7);
  return { dpi, displayedDpi: roundedDpi || '<1', belowTarget: roundedDpi < sheetDpi };
}

function ArtworkResolution({ item }: { item: SheetItem }) {
  const { dpi, displayedDpi, belowTarget } = artworkResolution(item);
  const meterValue = Math.min(dpi, sheetDpi);
  const fillPercent = meterValue / sheetDpi * 100;
  const redDpi = 75;
  const hue = 130 * Math.max(0, (meterValue - redDpi) / (sheetDpi - redDpi));

  return <div className="gang-dpi">
    <div className="gang-dpi-label">
      <strong>{displayedDpi} DPI</strong>
      <span>{belowTarget ? `Below the ${sheetDpi} DPI target` : 'Effective resolution'}</span>
    </div>
    <div className="gang-dpi-track" role="meter" aria-label="Effective artwork resolution"
      aria-valuemin={0} aria-valuemax={sheetDpi} aria-valuenow={meterValue}
      aria-valuetext={`${displayedDpi} DPI, ${belowTarget ? 'below' : 'meets or exceeds'} the ${sheetDpi} DPI target`}>
      <span style={{ width: fillPercent + '%', backgroundColor: `hsl(${hue} 75% 32%)` }} />
    </div>
  </div>;
}

export default function GangSheetBuilderPage() {
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const embedded = params.get('embed') === '1';
  const [branding, setBranding] = useState(() => embedded || params.get('cart') === 'direct'
    ? readGangSheetBrandingFragment(hash) : defaultGangSheetBranding);
  const [preparingLogo, setPreparingLogo] = useState(false);
  const [logoError, setLogoError] = useState('');
  const requested = { width: Number(params.get('width')), length: Number(params.get('length')) };
  const [size, setSize] = useState<SheetSize>(embedded || validSheet(requested) ? requested : defaultSheet);
  const [product, setProduct] = useState(params.get('product') ?? '');
  const [checkoutEnabled, setCheckoutEnabled] = useState(params.get('cart') === 'direct');
  const [showEmbedInstructions, setShowEmbedInstructions] = useState(true);
  const [storefrontPage, setStorefrontPage] = useState(params.get('storefront') ?? '');
  const [uploadField, setUploadField] = useState('');
  const [quantityInput, setQuantityInput] = useState('');
  const [discovery, setDiscovery] = useState<{ context: string; fields: StorefrontFields }>();
  const [verifiedKey, setVerifiedKey] = useState<string>();
  const [setupRevision, setSetupRevision] = useState(0);
  const [history, dispatch] = useReducer(gangSheetHistory, emptySheetHistory);
  const { items } = history;
  const [selectedId, setSelectedId] = useState('');
  const [spacing, setSpacing] = useState(defaultSheetSpacing);
  const [quantityMode, setQuantityMode] = useState<'add' | 'total'>('add');
  const [copyCount, setCopyCount] = useState(1);
  const [designQuantities, setDesignQuantities] = useState(new Map<HTMLImageElement, number>());
  const [autoRotate, setAutoRotate] = useState(false);
  const [sheetName, setSheetName] = useState('');
  const [includeSizeInName, setIncludeSizeInName] = useState(true);
  const [message, setMessage] = useState('');
  const [dpiResetStatus, setDpiResetStatus] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [cartOrigin, setCartOrigin] = useState('');
  const [cartPending, setCartPending] = useState(false);
  const [cartComplete, setCartComplete] = useState(false);
  const pendingCart = useRef<{ id: string; origin: string; timeout: number } | undefined>(undefined);
  const storefrontRequest = useRef<AbortController | undefined>(undefined);
  const [manualZoom, setManualZoom] = useState<CanvasZoom>();
  const [defaultZoom, setDefaultZoom] = useState<CanvasZoom>(100);
  const [fitPercent, setFitPercent] = useState(100);
  const zoom = manualZoom ?? defaultZoom;
  const currentZoomPercent = zoom === 'fit' ? fitPercent : zoom;
  const zoomSteps: { value: CanvasZoom; percent: number }[] = zoomOptions.map(percent => ({ value: percent, percent }));
  zoomSteps.push({ value: 'fit', percent: fitPercent });
  zoomSteps.sort((a, b) => a.percent - b.percent);
  const nextZoomIn = zoomSteps.find(step => step.percent > currentZoomPercent + 0.1);
  const nextZoomOut = [...zoomSteps].reverse().find(step => step.percent < currentZoomPercent - 0.1);
  const [panMode, setPanMode] = useState(false);
  const [panning, setPanning] = useState(false);
  const [snapGuides, setSnapGuides] = useState<SnapGuides>();
  const stage = useRef<HTMLDivElement>(null);
  const fitLimit = useRef<HTMLSpanElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const zoomAnchor = useRef<{ x: number; y: number; clientX: number; clientY: number } | undefined>(undefined);
  const panDrag = useRef<{ pointerId: number; x: number; y: number; scrollLeft: number; scrollTop: number } | undefined>(undefined);
  const nextId = useRef(0);
  const urls = useRef(new Set<string>());
  const mounted = useRef(false);
  const drag = useRef<{ id: string; pointerId: number; x: number; y: number; startX: number; startY: number } | undefined>(undefined);
  const resizeDrag = useRef<{ item: SheetItem; corner: ResizeCorner; pointerId: number; startX: number; startY: number } | undefined>(undefined);
  const embedCode = useRef<HTMLTextAreaElement>(null);
  const dpiWarning = useRef<HTMLDialogElement>(null);
  const dpiGoBack = useRef<HTMLButtonElement>(null);
  const dpiContinue = useRef<HTMLButtonElement>(null);
  const artworkPicker = useRef<HTMLSelectElement>(null);
  const artworkWidthInput = useRef<HTMLInputElement>(null);
  const selectedArtwork = useRef<HTMLButtonElement>(null);
  const selected = items.find(({ id }) => id === selectedId) ?? items[0];
  const designGroups = new Map<HTMLImageElement, SheetItem[]>();
  for (const item of items) {
    const group = designGroups.get(item.image);
    if (group) group.push(item);
    else designGroups.set(item.image, [item]);
  }
  const designPlan = Array.from(designGroups, ([image, placements]) => ({
    placements,
    quantity: designQuantities.get(image) ?? placements.length,
  }));
  const designTotal = designPlan.reduce((total, design) => total + design.quantity, 0);
  const designQuantitiesOk = designPlan.every(({ quantity }) => Number.isInteger(quantity) && quantity >= 1 && quantity <= maxSheetItems);
  const spacingOk = Object.values(spacing).every((gap) => Number.isFinite(gap) && gap >= 0 && gap <= maxSheetSpacing);
  const copyCountOk = Number.isInteger(copyCount) && copyCount >= 1 && copyCount <= maxSheetItems;
  const filename = gangSheetFilename(sheetName, size, includeSizeInName);
  const namedFile = filename !== gangSheetFilename('', size, true);
  const selectedFootprint = selected && footprint(selected);
  const lowResolutionItems = items.map((item, index) => ({ item, index, ...artworkResolution(item) }))
    .filter(resolution => resolution.belowTarget);
  const checkout = productUrl(product);
  const sizeOk = validSheet(size);
  const invalid = items.some((item) => !fitsSheet(item, size));
  const overlapping = items.some((item, index) => items.slice(index + 1).some((other) => overlaps(item, other)));
  const busy = uploading || exporting || cartPending;
  const pendingEdit = hasPendingLayoutEdit(history);
  const canUndo = history.undo.length > 0 || pendingEdit;
  const canRedo = history.redo.length > 0 && !pendingEdit;

  const isCartTest = params.get('cartTest') === '1';
  const merchantCart = params.get('cart') === 'merchant' && !isCartTest;
  const isStoreCart = merchantCart || (params.get('cart') === '1' && !isCartTest);
  const cartHost: Window | null = window.parent !== window ? window.parent : merchantCart ? null : window.opener;
  const merchant = merchantCart ? decoCartProduct(params.get('product') ?? '') : null;
  const expectedOrigin = merchant?.origin;
  const cartProductId = merchantCart ? merchant?.id : '346243446';
  const useCart = embedded && !!cartHost && (merchantCart
    ? !!merchant && sizeOk : (isCartTest || isStoreCart) && size.width === 22 && size.length === 24);
  const showInstructions = !embedded || params.get('instructions') !== '0';
  const appearance = normalizeGangSheetBranding(branding);
  const customBackground = appearance.background !== defaultGangSheetBranding.background;
  const automaticCartText = gangSheetContrastColor(appearance.cartButtonBackground);
  const cartButtonStyle = {
    backgroundColor: appearance.cartButtonBackground,
    borderColor: appearance.cartButtonBackground,
    color: appearance.cartButtonText ?? automaticCartText,
  };
  const setupSettings = { size, product, storefrontPage, checkoutEnabled, showInstructions: showEmbedInstructions, branding: appearance,
    uploadField, quantityInput };
  const suggestedEmbed = gangSheetSetupEmbed(window.location.origin, setupSettings);
  const storefront = !embedded && checkoutEnabled ? gangSheetStorefront(product, storefrontPage, size) : null;
  const customerLink = storefront ? gangSheetCustomerLink(window.location.origin, size, product, storefrontPage, appearance) : '';
  const setupContext = storefront ? gangSheetSetupContext(setupSettings) : '';
  const checkoutKey = setupContext ? gangSheetVerificationKey(setupSettings) : '';
  const fields = setupContext && discovery?.context === setupContext ? discovery.fields : undefined;
  const verified = !!checkoutKey && verifiedKey === checkoutKey;

  function restoreSetup(snapshot?: GangSheetSetupSnapshot) {
    const settings = snapshot?.settings;
    setSize(settings?.size ?? defaultSheet);
    setProduct(settings?.product ?? '');
    setStorefrontPage(settings?.storefrontPage ?? '');
    setCheckoutEnabled(settings?.checkoutEnabled ?? false);
    setShowEmbedInstructions(settings?.showInstructions ?? true);
    setBranding(settings?.branding ?? defaultGangSheetBranding);
    setLogoError('');
    setUploadField(settings?.uploadField ?? '');
    setQuantityInput(settings?.quantityInput ?? '');
    setDiscovery(settings && snapshot?.fields ? { context: gangSheetSetupContext(settings), fields: snapshot.fields } : undefined);
    setVerifiedKey(snapshot?.verifiedKey);
    setSetupRevision(revision => revision + 1);
    setCopyMessage('');
    setCartComplete(false);
    setCartOrigin('');
    setMessage('');
  }
  useEffect(() => {
    if (!useCart || !cartHost) return;
    const allowedParents = new Set(expectedOrigin ? [expectedOrigin]
      : isCartTest ? [...cartStores, window.location.origin] : cartStores);
    function receiveCartMessage(event: MessageEvent) {
      if (event.source !== cartHost || !allowedParents.has(event.origin)) return;
      const data = event.data;
      if (!data || data.productId !== cartProductId) return;
      if (data.type === 'gang-sheet-cart:ready') setCartOrigin(event.origin);
      const request = pendingCart.current;
      if (data.type !== 'gang-sheet-cart:result' || !request || data.id !== request.id || event.origin !== request.origin) return;
      window.clearTimeout(request.timeout);
      pendingCart.current = undefined;
      setCartPending(false);
      if (isCartTest) {
        setMessage(data.ok
          ? 'PNG attached. Check the cart to confirm your line item.'
          : 'The automatic cart handoff stopped. Check the product page for details.');
      } else {
        setCartComplete(data.ok === true || data.checkCart === true);
        setMessage(data.ok === true
          ? 'Your gang sheet and PNG are in the cart.'
          : data.checkCart === true
            ? 'We could not confirm the cart update. Check your cart before trying again.'
            : 'We could not add your sheet. Try again, or download the PNG as a backup.');
      }
    }
    window.addEventListener('message', receiveCartMessage);
    allowedParents.forEach((origin) => {
      cartHost.postMessage({ type: 'gang-sheet-cart:hello', productId: cartProductId }, origin);
    });
    return () => {
      window.removeEventListener('message', receiveCartMessage);
      window.clearTimeout(pendingCart.current?.timeout);
      pendingCart.current = undefined;
    };
  }, [useCart, isCartTest, cartHost, expectedOrigin, cartProductId]);

  useEffect(() => {
    mounted.current = true;
    const artworkUrls = urls.current;
    return () => {
      mounted.current = false;
      storefrontRequest.current?.abort();
      artworkUrls.forEach((url) => URL.revokeObjectURL(url));
      artworkUrls.clear();
    };
  }, []);

  useLayoutEffect(() => {
    const viewport = stage.current;
    const limit = fitLimit.current;
    if (!viewport || !limit || !sizeOk) return;

    const updateZoomLimits = () => {
      const style = getComputedStyle(viewport);
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      // Measure the space at 100% even while a fitted sheet has no scrollbar.
      const innerWidth = viewport.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const innerHeight = parseFloat(style.maxHeight) - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const sheetWidth = Math.min(innerWidth, maxSheetViewWidthRem * rootFontSize);
      if (!Number.isFinite(sheetWidth) || sheetWidth <= 0) return;
      const fullHeight = sheetWidth * size.length / size.width;
      setDefaultZoom(fullHeight > innerHeight ? 'fit' : 100);
      // Use the same viewport height limit as the fitted sheet to order the zoom steps.
      const fittedHeightLimit = parseFloat(getComputedStyle(limit).maxHeight);
      if (Number.isFinite(fittedHeightLimit)) {
        setFitPercent(Math.min(100, fittedHeightLimit / fullHeight * 100));
      }
    };

    updateZoomLimits();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(updateZoomLimits) : undefined;
    observer?.observe(viewport);
    window.addEventListener('resize', updateZoomLimits);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateZoomLimits);
    };
  }, [sizeOk, size.width, size.length]);

  useLayoutEffect(() => {
    const anchor = zoomAnchor.current;
    zoomAnchor.current = undefined;
    const viewport = stage.current;
    const bounds = sheet.current?.getBoundingClientRect();
    if (!anchor || !viewport || !bounds) return;
    viewport.scrollLeft += bounds.left + bounds.width * anchor.x - anchor.clientX;
    viewport.scrollTop += bounds.top + bounds.height * anchor.y - anchor.clientY;
  }, [zoom]);

  const changeZoom = useCallback((next: CanvasZoom, cursor?: Pick<WheelEvent, 'clientX' | 'clientY'>) => {
    const viewport = stage.current;
    if (next === 'fit') {
      zoomAnchor.current = undefined;
      setPanMode(false);
      viewport?.scrollTo(0, 0);
      setManualZoom(next);
      return;
    }
    const bounds = sheet.current?.getBoundingClientRect();
    if (viewport && bounds?.width && bounds.height) {
      const frame = viewport.getBoundingClientRect();
      const clientX = cursor ? Math.max(bounds.left, Math.min(bounds.right, cursor.clientX))
        : frame.left + viewport.clientWidth / 2;
      const clientY = cursor ? Math.max(bounds.top, Math.min(bounds.bottom, cursor.clientY))
        : frame.top + viewport.clientHeight / 2;
      zoomAnchor.current = {
        x: Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width)),
        y: Math.max(0, Math.min(1, (clientY - bounds.top) / bounds.height)),
        clientX,
        clientY,
      };
    }
    setManualZoom(next);
  }, []);

  const wheelZoomIn = nextZoomIn?.value;
  const wheelZoomOut = nextZoomOut?.value;
  useLayoutEffect(() => {
    const viewport = stage.current;
    if (!viewport || !sizeOk) return;
    let accumulated = 0;
    let lastWheel = 0;

    function zoomWithWheel(event: WheelEvent) {
      const { deltaMode, deltaX, deltaY } = event;
      if (!event.cancelable || event.ctrlKey || event.metaKey || event.shiftKey || !deltaY || Math.abs(deltaX) > Math.abs(deltaY) ||
        drag.current || resizeDrag.current || panDrag.current) return;

      const next = deltaY < 0 ? wheelZoomIn : wheelZoomOut;
      if (next === undefined) return;
      event.preventDefault();

      if (event.timeStamp - lastWheel > 180 || Math.sign(accumulated) !== Math.sign(deltaY)) accumulated = 0;
      lastWheel = event.timeStamp;
      accumulated += deltaY * (deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : deltaMode === WheelEvent.DOM_DELTA_PAGE ? wheelZoomStepPx : 1);
      if (Math.abs(accumulated) < wheelZoomStepPx) return;
      accumulated = 0;
      changeZoom(next, event);
    }

    // The wheel must cancel canvas scrolling only while it can change the zoom.
    viewport.addEventListener('wheel', zoomWithWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', zoomWithWheel);
  }, [changeZoom, sizeOk, wheelZoomIn, wheelZoomOut]);

  async function uploadLogo(file: File) {
    setPreparingLogo(true);
    setLogoError('');
    try {
      const logo = await prepareGangSheetLogo(file);
      if (mounted.current) {
        setBranding(current => ({ ...current, logo }));
        setCopyMessage('');
      }
    } catch (error) {
      if (mounted.current) setLogoError(error instanceof Error ? error.message : 'Could not open this logo.');
    } finally {
      if (mounted.current) setPreparingLogo(false);
    }
  }

  function startPan(event: PointerEvent<HTMLDivElement>) {
    if (!panMode || event.button !== 0 || panDrag.current) return;
    const viewport = event.currentTarget;
    viewport.setPointerCapture(event.pointerId);
    panDrag.current = {
      pointerId: event.pointerId, x: event.clientX, y: event.clientY,
      scrollLeft: viewport.scrollLeft, scrollTop: viewport.scrollTop,
    };
    setPanning(true);
  }

  function movePan(event: PointerEvent<HTMLDivElement>) {
    const active = panDrag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    event.currentTarget.scrollLeft = active.scrollLeft + active.x - event.clientX;
    event.currentTarget.scrollTop = active.scrollTop + active.y - event.clientY;
  }

  async function addArtwork(files: FileList) {
    if (busy || !sizeOk || !spacingOk) return;
    const available = maxSheetItems - items.length;
    const batch = Array.from(files).slice(0, available);
    const notices = files.length > available ? [`The sheet can hold up to ${maxSheetItems} placements.`] : [];
    const uploaded: SheetItem[] = [];
    setUploading(true);
    for (const file of batch) {
      if (!mounted.current) break;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > maxFileSize) {
        notices.push(file.name + ' must be a PNG, JPEG, or WebP under 20 MB.');
        continue;
      }
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
        if (!mounted.current) break;
        const ratio = image.naturalHeight / image.naturalWidth;
        const width = Math.min(size.width, size.length / ratio, 4, image.naturalWidth / sheetDpi);
        const item: SheetItem = {
          id: String(++nextId.current), image, name: file.name, width, height: width * ratio, rotated: false, x: 0, y: 0,
        };
        const position = findPosition(item, [...items, ...uploaded], size, spacing);
        if (position) uploaded.push({ ...item, ...position });
        else {
          URL.revokeObjectURL(url);
          urls.current.delete(url);
          notices.push(`${file.name} could not fit with the current spacing.`);
        }
      } catch {
        URL.revokeObjectURL(url);
        urls.current.delete(url);
        notices.push('Could not open ' + file.name + '.');
      }
    }
    if (!mounted.current) return;
    if (uploaded.length) {
      dispatch({ type: 'contents', update: (previous) => [...previous, ...uploaded] });
      setSelectedId(uploaded[0].id);
    }
    setUploading(false);
    setMessage(notices.join(' '));
  }

  function moveItem(id: string, change: Partial<Placement>, group?: string) {
    dispatch({ type: 'edit', group, update: (previous) =>
      previous.map((item) => item.id === id ? { ...item, ...change } : item) });
  }

  function resetArtworkDpi(item: SheetItem) {
    const reset = resetArtworkToPrintSize(item, size);
    if (!reset) return false;
    moveItem(item.id, reset);
    return true;
  }

  function navigateHistory(type: 'undo' | 'redo') {
    if (drag.current || resizeDrag.current) return;
    dispatch({ type });
    setSnapGuides(undefined);
    setMessage('');
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, item: SheetItem) {
    if (busy || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedId(item.id);
    drag.current = { id: item.id, pointerId: event.pointerId, x: item.x, y: item.y, startX: event.clientX, startY: event.clientY };
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>, item: SheetItem) {
    const active = drag.current;
    const bounds = sheet.current?.getBoundingClientRect();
    if (!active || active.pointerId !== event.pointerId || active.id !== item.id || !bounds?.width || busy) return;
    const scale = size.width / bounds.width;
    const { width, height } = footprint(item);
    const x = Math.min(Math.max(0, size.width - width), Math.max(0, active.x + (event.clientX - active.startX) * scale));
    const y = Math.min(Math.max(0, size.length - height), Math.max(0, active.y + (event.clientY - active.startY) * scale));
    if (event.altKey) {
      setSnapGuides(undefined);
      moveItem(item.id, { x, y }, `move-${active.pointerId}`);
      return;
    }
    const snapped = snapArtwork({ ...item, x, y }, items.filter(({ id }) => id !== item.id), size, snapDistancePx * scale);
    setSnapGuides(snapped.guides);
    moveItem(item.id, snapped.position, `move-${active.pointerId}`);
  }

  function startResize(event: PointerEvent<HTMLButtonElement>, item: SheetItem, corner: ResizeCorner) {
    if (busy || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeDrag.current = { item, corner, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY };
  }

  function moveResize(event: PointerEvent<HTMLButtonElement>) {
    const active = resizeDrag.current;
    const bounds = sheet.current?.getBoundingClientRect();
    if (!active || active.pointerId !== event.pointerId || !bounds?.width || !bounds.height || busy) return;
    const dx = (event.clientX - active.startX) * size.width / bounds.width;
    const dy = (event.clientY - active.startY) * size.length / bounds.height;
    moveItem(active.item.id, resizePlacement(active.item, active.corner, dx, dy, size), `resize-${active.pointerId}`);
  }

  function populate(item: SheetItem, quantity: number, mode: 'add' | 'total' | 'fill') {
    if (busy || !sizeOk || !spacingOk || quantity < 1 || !Number.isInteger(quantity)) return;
    const existing = items.filter(({ image }) => image === item.image).length;
    const count = mode === 'total' ? quantity - existing : quantity;
    if (count <= 0) {
      setMessage(`This design already has ${existing} ${existing === 1 ? 'placement' : 'placements'} on the sheet.`);
      return;
    }
    const positions = populatePositions(item, items, size, spacing, count);
    if (mode === 'total' && positions.length < count) {
      setMessage(`A total of ${quantity} placements will not fit at the current size and spacing. Try a lower quantity, smaller artwork, or less spacing.`);
      return;
    }
    if (!positions.length) {
      setMessage('No more copies fit at the current size and spacing.');
      return;
    }
    const copies = positions.map((position) => ({ ...item, ...position, id: String(++nextId.current) }));
    dispatch({ type: 'populate', copies });
    const added = `Added ${copies.length} ${copies.length === 1 ? 'copy' : 'copies'}.`;
    const capped = copies.length + items.length === maxSheetItems;
    const limit = capped ? ` The sheet reached its ${maxSheetItems}-placement limit.` : ' No more copies fit at the current spacing.';
    setMessage(added + (mode === 'total' ? ` ${quantity} total for this design.`
      : mode === 'fill' || copies.length < count ? limit : ''));
  }

  function populateWholeSheet() {
    if (busy || !sizeOk || !spacingOk || !designQuantitiesOk || designTotal > maxSheetItems) return;
    const requested: SheetItem[] = [];
    for (const { placements, quantity } of designPlan) {
      requested.push(...placements.slice(0, quantity));
      for (let copy = placements.length; copy < quantity; copy++) {
        requested.push({ ...placements[0], id: String(++nextId.current) });
      }
    }
    const arranged = arrangeItems(requested, size, spacing, autoRotate);
    if (!arranged) {
      setMessage('The requested quantities could not fit. Try fewer copies, smaller artwork, or smaller gaps.');
      return;
    }
    dispatch({ type: 'populate-sheet', items: arranged });
    if (selected && !arranged.some(item => item.id === selected.id)) {
      setSelectedId(arranged.find(item => item.image === selected.image)?.id ?? '');
    }
    const rotatedCount = arranged.filter((item, index) => item.rotated !== requested[index].rotated).length;
    const rotationNotice = rotatedCount ? ` Rotated ${rotatedCount} ${rotatedCount === 1 ? 'placement' : 'placements'} by 90°.` : '';
    setMessage(`Arranged ${designTotal} placements across ${designPlan.length} ${designPlan.length === 1 ? 'design' : 'designs'}.` + rotationNotice);
  }

  function duplicate(item: SheetItem) {
    const position = findPosition(item, items, size, spacing);
    if (!position) {
      setMessage('There is no free space for a copy at this size. Try moving or resizing the artwork.');
      return;
    }
    const copy = { ...item, ...position, id: String(++nextId.current) };
    dispatch({ type: 'contents', update: (previous) => [...previous, copy] });
    setSelectedId(copy.id);
    setMessage('');
  }

  function remove(item: SheetItem) {
    const next = items.filter(({ id }) => id !== item.id);
    if (!next.some(({ image }) => image === item.image)) {
      URL.revokeObjectURL(item.image.src);
      urls.current.delete(item.image.src);
      setDesignQuantities(current => {
        if (!current.has(item.image)) return current;
        const updated = new Map(current);
        updated.delete(item.image);
        return updated;
      });
    }
    dispatch({ type: 'contents', update: (previous) => previous.filter(({ id }) => id !== item.id) });
    setSelectedId(next[0]?.id ?? '');
  }

  async function printPngForCart() {
    const png = await renderSheet(size, items);
    return namedFile ? new File([png], filename, { type: png.type }) : png;
  }

  async function download() {
    setExporting(true);
    setMessage('');
    try {
      const blob = await renderSheet(size, items);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setMessage(checkout ? 'PNG downloaded. Attach it to the product before adding the sheet to your cart.' : 'PNG downloaded.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The PNG could not be exported.');
    } finally {
      setExporting(false);
    }
  }

  async function addSheetToCart() {
    if (busy || cartComplete || !cartHost || !cartOrigin || !sizeOk || !items.length || invalid || overlapping) return;
    setCartPending(true);
    setMessage('Preparing the print PNG…');
    try {
      const png = await printPngForCart();
      if (!mounted.current) return;
      const id = window.crypto.randomUUID();
      const timeout = window.setTimeout(() => {
        pendingCart.current = undefined;
        setCartPending(false);
        setCartComplete(isStoreCart);
        setMessage('The product page did not confirm the handoff. Check the cart before retrying.');
      }, isStoreCart ? 110_000 : 65_000);
      pendingCart.current = { id, origin: cartOrigin, timeout };
      cartHost.postMessage({ type: 'gang-sheet-cart:add', id, productId: cartProductId, png }, cartOrigin);
    } catch (error) {
      window.clearTimeout(pendingCart.current?.timeout);
      pendingCart.current = undefined;
      setCartPending(false);
      setMessage(error instanceof Error ? error.message : 'The PNG could not be sent to the cart.');
    }
  }

  async function addSheetFromBuilder() {
    if (!storefront || busy || storefrontRequest.current || cartComplete || !items.length || invalid || overlapping) return;
    const request = new AbortController();
    storefrontRequest.current = request;
    setCartOrigin(storefront.url.origin);
    setCartPending(true);
    setMessage('Opening the storefront and preparing the print PNG…');
    try {
      const result = await sendSheetToStorefront(storefront.url, storefront.product.id, printPngForCart, request.signal);
      if (!mounted.current) return;
      setCartComplete(result.ok || result.checkCart);
      setMessage(result.ok ? 'Your gang sheet and PNG are in the storefront cart.'
        : result.checkCart ? 'Check the storefront cart before trying again.'
          : 'The storefront could not add the sheet. Check the checkout window for details.');
    } catch (error) {
      if (mounted.current) setMessage(error instanceof Error ? error.message : 'The storefront could not open checkout.');
    } finally {
      storefrontRequest.current = undefined;
      if (mounted.current) setCartPending(false);
    }
  }

  function submitSheetToCart() {
    if (useCart) void addSheetToCart();
    else void addSheetFromBuilder();
  }

  function requestAddToCart() {
    if (lowResolutionItems.length) {
      setDpiResetStatus('');
      dpiWarning.current?.showModal();
      dpiGoBack.current?.focus();
    } else submitSheetToCart();
  }

  function resetLowResolutionArtwork(item: SheetItem) {
    let didReset = false;
    // The corrected row disappears, so move focus after the list has updated.
    flushSync(() => {
      didReset = resetArtworkDpi(item);
      setDpiResetStatus(didReset ? `${item.name} was resized to ${sheetDpi} DPI.`
        : `${item.name} is too large for this sheet at ${sheetDpi} DPI.`);
    });
    if (!didReset) return;
    const nextReset = dpiWarning.current?.querySelector<HTMLButtonElement>('.gang-dpi-reset');
    (nextReset ?? dpiContinue.current)?.focus();
  }

  function editLowResolutionArtwork(id: string) {
    dpiWarning.current?.close();
    // Selection remounts the width input, so render the new placement before focusing it.
    flushSync(() => {
      setSelectedId(id);
      setPanMode(false);
    });
    const viewport = stage.current;
    const artwork = selectedArtwork.current?.getBoundingClientRect();
    if (viewport && artwork) {
      const frame = viewport.getBoundingClientRect();
      viewport.scrollBy(
        artwork.left + artwork.width / 2 - frame.left - viewport.clientWidth / 2,
        artwork.top + artwork.height / 2 - frame.top - viewport.clientHeight / 2,
      );
    }
    artworkWidthInput.current?.focus();
  }

  return (
    <main className="gang-builder" style={customBackground ? { background: appearance.background } : undefined} onKeyDown={(event) => {
      if (busy || dpiWarning.current?.open || event.altKey || !(event.ctrlKey || event.metaKey) ||
          (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]'))) return;
      const key = event.key.toLowerCase();
      const undo = key === 'z' && !event.shiftKey;
      const redo = key === 'y' || (key === 'z' && event.shiftKey);
      if (undo && canUndo) {
        event.preventDefault();
        navigateHistory('undo');
      } else if (redo && canRedo) {
        event.preventDefault();
        navigateHistory('redo');
      }
    }}>
      <header className={customBackground ? 'gang-heading gang-heading-custom' : 'gang-heading'}
        style={customBackground ? { color: gangSheetContrastColor(appearance.background) } : undefined}>
        {!embedded && <Link to="/">← Widget library</Link>}
        {appearance.logo && <img className="gang-brand-logo" src={appearance.logo} alt="" data-alignment={appearance.logoAlignment}
          style={{ height: appearance.logoSize, maxWidth: `min(100%, ${appearance.logoSize * 3}px)`,
            objectPosition: appearance.logoAlignment.toLowerCase() }} />}
        <h1 data-alignment={appearance.titleAlignment} style={{ fontSize: appearance.titleFontSize ?? undefined }}>{appearance.title}</h1>
        <p>{sizeOk ? size.width + ' × ' + size.length + ' in' : 'Set a valid sheet size'} · 300 DPI · Transparent PNG</p>
        {!embedded && !storefront && <a href="#deconetwork-setup">Set up DecoNetwork checkout</a>}
      </header>
      <div className={showInstructions ? 'gang-workspace gang-workspace-with-instructions' : 'gang-workspace'}>
        <section className="gang-panel" aria-label="Artwork controls">
          <h2>Artwork</h2>
          <fieldset disabled={busy || !sizeOk}>
            <div className="gang-fields" role="group" aria-label="Automatic placement spacing">
              <label>Horizontal gap (in)<input type="number" min="0" max={maxSheetSpacing} step="any"
                value={Number.isNaN(spacing.horizontal) ? '' : spacing.horizontal}
                onChange={(event) => setSpacing({ ...spacing, horizontal: event.target.valueAsNumber })} /></label>
              <label>Vertical gap (in)<input type="number" min="0" max={maxSheetSpacing} step="any"
                value={Number.isNaN(spacing.vertical) ? '' : spacing.vertical}
                onChange={(event) => setSpacing({ ...spacing, vertical: event.target.valueAsNumber })} /></label>
            </div>
            <p className={spacingOk ? 'gang-note' : 'gang-warning'}>
              {spacingOk ? 'Used when uploading, duplicating, filling, or arranging artwork.' : 'Enter a gap from 0 to 2 in for each direction.'}
            </p>
            <label>Add artwork<input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={!spacingOk || items.length >= maxSheetItems}
              onChange={(event) => {
                if (event.target.files?.length) void addArtwork(event.target.files);
                event.target.value = '';
              }} /></label>
            <p className="gang-note">PNG, JPEG, or WebP up to 20 MB each.</p>
            {!!items.length && <>
              <fieldset className="gang-populate">
                <legend>Whole-sheet quantities</legend>
                <p className="gang-note">Set totals for each design. New copies start with the first placement’s size and orientation.</p>
                {designPlan.map(({ placements, quantity }, index) => <label key={placements[0].id} className="gang-design-quantity">
                  <span>{placements[0].name}</span>
                  <input type="number" min="1" max={maxSheetItems} step="1"
                    aria-label={`Quantity for ${placements[0].name}, design ${index + 1}`}
                    value={Number.isNaN(quantity) ? '' : quantity}
                    onChange={(event) => {
                      const value = event.target.valueAsNumber;
                      setDesignQuantities(current => new Map(current).set(placements[0].image, value));
                    }} />
                </label>)}
                <p className={designQuantitiesOk && designTotal <= maxSheetItems ? 'gang-note' : 'gang-warning'}>
                  {designQuantitiesOk ? `${designTotal} of ${maxSheetItems} placements` : `Enter a whole number from 1 to ${maxSheetItems} for each design.`}
                </p>
                <label className="gang-check"><input type="checkbox" checked={autoRotate}
                  onChange={(event) => setAutoRotate(event.target.checked)} />Auto-rotate 90° if needed</label>
                <button type="button" disabled={!spacingOk || !designQuantitiesOk || designTotal > maxSheetItems}
                  onClick={populateWholeSheet}>Auto-populate whole sheet</button>
              </fieldset>
              <label>Selected artwork<select ref={artworkPicker} value={selected?.id ?? ''} onChange={(event) => setSelectedId(event.target.value)}>
                {items.map((item, index) => <option key={item.id} value={item.id}>{index + 1}. {item.name}</option>)}
              </select></label>
              <button type="button" disabled={!spacingOk} onClick={() => {
                const arranged = arrangeItems(items, size, spacing);
                if (arranged) dispatch({ type: 'edit', update: () => arranged });
                setMessage(arranged ? 'Artwork arranged.' : 'Auto-arrange could not fit every piece. Try reducing spacing or resizing artwork.');
              }}>Auto-arrange</button>
            </>}
            {selected && <div key={selected.id} className="gang-selection">
              <div className="gang-fields">
                <ArtworkNumber label="Artwork width (in)" min={0.01} value={selected.width} inputRef={artworkWidthInput}
                  onChange={(width) => moveItem(selected.id, { width, height: width * selected.image.naturalHeight / selected.image.naturalWidth }, 'width')}
                  onCommit={() => dispatch({ type: 'finish', group: 'width' })} />
                <ArtworkNumber label="Artwork height (in)" min={0.01} value={selected.height}
                  onChange={(height) => moveItem(selected.id, { height, width: height * selected.image.naturalWidth / selected.image.naturalHeight }, 'height')}
                  onCommit={() => dispatch({ type: 'finish', group: 'height' })} />
                <ArtworkNumber label="Left position (in)" value={selected.x} onChange={(x) => moveItem(selected.id, { x }, 'left')}
                  onCommit={() => dispatch({ type: 'finish', group: 'left' })} />
                <ArtworkNumber label="Top position (in)" value={selected.y} onChange={(y) => moveItem(selected.id, { y }, 'top')}
                  onCommit={() => dispatch({ type: 'finish', group: 'top' })} />
              </div>
              <ArtworkResolution item={selected} />
              <fieldset className="gang-populate">
                <legend>Auto-populate with selected artwork</legend>
                <label>Quantity mode<select value={quantityMode}
                  onChange={(event) => setQuantityMode(event.target.value === 'total' ? 'total' : 'add')}>
                  <option value="add">Add copies</option>
                  <option value="total">Reach a total quantity</option>
                </select></label>
                <label>{quantityMode === 'total' ? 'Total quantity (including current placements)' : 'Additional copies'}
                  <input type="number" min="1" max={maxSheetItems} step="1"
                  value={Number.isNaN(copyCount) ? '' : copyCount}
                  onChange={(event) => setCopyCount(event.target.valueAsNumber)} /></label>
                <div className="gang-actions">
                  <button type="button" onClick={() => populate(selected, copyCount, quantityMode)}
                    disabled={!copyCountOk || !spacingOk || items.length >= maxSheetItems}>
                    {quantityMode === 'total' ? 'Reach total quantity' : 'Add copies'}
                  </button>
                  <button type="button" onClick={() => populate(selected, maxSheetItems, 'fill')}
                    disabled={!spacingOk || items.length >= maxSheetItems}>Fill remaining space</button>
                </div>
              </fieldset>
              <div className="gang-actions">
                <button type="button" onClick={() => {
                  moveItem(selected.id, fitArtworkToSheet(selected, size));
                  setMessage('');
                }}>Fit to sheet</button>
                <button type="button" onClick={() => {
                  setMessage(resetArtworkDpi(selected) ? '' : 'This artwork is too large for the sheet at 300 DPI. Use Fit to sheet to resize it.');
                }}>Reset to 300 DPI size</button>
              </div>
              <div className="gang-actions">
                <button type="button" onClick={() => moveItem(selected.id, { rotated: !selected.rotated })}>Rotate 90°</button>
                <button type="button" onClick={() => duplicate(selected)} disabled={!spacingOk || items.length >= maxSheetItems}>Duplicate</button>
                <button type="button" onClick={() => remove(selected)}>Remove</button>
              </div>
            </div>}
          </fieldset>
          <fieldset className="gang-filename" disabled={busy}>
            <legend>Print file name</legend>
            <label>Sheet name<input type="text" maxLength={80} value={sheetName} placeholder="Gang sheet"
              onChange={(event) => setSheetName(event.target.value)} /></label>
            <div className="gang-actions">
              <label className="gang-check">
                <input type="checkbox" checked={includeSizeInName} onChange={(event) => setIncludeSizeInName(event.target.checked)} />
                Include sheet size
              </label>
              {selected && <button type="button" onClick={() => setSheetName(selected.name.replace(/\.[^.]+$/, '').slice(0, 80))}>
                Use selected artwork name
              </button>}
            </div>
            {sizeOk && <p className="gang-note gang-filename-preview">{filename}</p>}
          </fieldset>
          <div className="gang-actions">
            {useCart && cartOrigin && !cartComplete && <button type="button" style={cartButtonStyle}
              onClick={requestAddToCart} disabled={busy || !sizeOk || !items.length || invalid || overlapping}>
              {cartPending ? 'Sending PNG…' : isCartTest ? 'Add to Cart (test)' : 'Add to Cart'}
            </button>}
            {storefront && !cartComplete && <button type="button" style={cartButtonStyle}
              onClick={requestAddToCart} disabled={busy || !items.length || invalid || overlapping}>
              {cartPending ? 'Sending PNG…' : 'Add to Cart'}
            </button>}
            {((useCart && isStoreCart) || !embedded) && cartComplete && cartOrigin &&
              <a className="gang-button" href={cartOrigin + '/shop/verify'} target="_top">View cart</a>}
            <button className="gang-primary" type="button" onClick={() => void download()}
              disabled={busy || !sizeOk || !items.length || invalid || overlapping}>{exporting ? 'Generating PNG…' : 'Download print PNG'}</button>
            {checkout && sizeOk && (!isStoreCart || !cartOrigin) && !storefront && <a className="gang-button" href={checkout} target="_blank" rel="noopener noreferrer">Open DecoNetwork product ↗</a>}
          </div>
          {checkout && (!isStoreCart || !cartOrigin) && !storefront && <p className="gang-note">Download the PNG, then attach it to the product using its file upload field before checkout.</p>}
          {storefront && <p className="gang-note">Add to Cart sends the print PNG to {storefront.url.hostname} and opens that store in a new tab.</p>}
          {(invalid || overlapping) && <p className="gang-warning" role="status">
            {invalid ? 'Artwork must stay inside the sheet. ' : ''}
            {overlapping ? 'Separate overlapping artwork before downloading.' : ''}
          </p>}
          {message && <p role="status" className="gang-note">{message}</p>}
        </section>

        <section className="gang-panel" aria-label="Sheet preview">
          <h2>Sheet preview</h2>
          <div className="gang-actions gang-history" role="group" aria-label="Layout history">
            <button type="button" disabled={busy || !canUndo} onClick={() => navigateHistory('undo')}>Undo</button>
            <button type="button" disabled={busy || !canRedo} onClick={() => navigateHistory('redo')}>Redo</button>
          </div>
          {sizeOk && (
            <div className="gang-view-controls" role="group" aria-label="Canvas controls">
              <div className="gang-zoom-controls">
                <button type="button" aria-label="Zoom out" disabled={!nextZoomOut}
                  onClick={() => nextZoomOut && changeZoom(nextZoomOut.value)}>−</button>
                <label>Zoom
                  <select value={zoom} onChange={(event) => {
                    const value = event.target.value;
                    changeZoom(value === 'fit' ? value : Number(value));
                  }}>
                    <option value="fit">Fit to view</option>
                    {zoomOptions.map((level) => <option key={level} value={level}>{level}%</option>)}
                  </select>
                </label>
                <button type="button" aria-label="Zoom in" disabled={!nextZoomIn}
                  onClick={() => nextZoomIn && changeZoom(nextZoomIn.value)}>+</button>
              </div>
              <button type="button" aria-pressed={panMode} onClick={() => setPanMode((active) => !active)}>Pan</button>
              <button type="button" onClick={() => {
                zoomAnchor.current = undefined;
                setManualZoom(undefined);
                setPanMode(false);
                stage.current?.scrollTo(0, 0);
              }}>Reset view</button>
            </div>
          )}
          {selectedFootprint && sizeOk && (
            <p className="gang-size">Size on sheet <strong>{roundPosition(selectedFootprint.width)} × {roundPosition(selectedFootprint.height)} in</strong></p>
          )}
          <div className="gang-stage" ref={stage} role="region" aria-label="Sheet canvas" tabIndex={sizeOk ? 0 : undefined}
            data-pan={panMode} data-panning={panning}
            onPointerDown={startPan} onPointerMove={movePan}
            onLostPointerCapture={(event) => {
              if (event.target !== event.currentTarget || panDrag.current?.pointerId !== event.pointerId) return;
              panDrag.current = undefined;
              setPanning(false);
            }}>
            <span hidden className="gang-fit-limit" ref={fitLimit} />
            {sizeOk && <div className="gang-sheet" ref={sheet}
              style={{
                width: zoom === 'fit'
                  ? `min(100%, ${maxSheetViewWidthRem}rem, calc(var(--gang-stage-fit-inner-height) * ${size.width / size.length}))`
                  : `min(${zoom}%, ${maxSheetViewWidthRem * zoom / 100}rem)`,
                aspectRatio: size.width + ' / ' + size.length,
              }}>
              {!items.length && <p>Add artwork to start your sheet.</p>}
              {items.map((item) => {
                const { width, height } = footprint(item);
                return <button key={item.id} type="button" className="gang-art" ref={selected?.id === item.id ? selectedArtwork : undefined}
                  aria-label={item.name + ', placement ' + item.id} aria-pressed={selected?.id === item.id} disabled={panMode}
                  style={{ left: (item.x / size.width * 100) + '%', top: (item.y / size.length * 100) + '%',
                    width: (width / size.width * 100) + '%', height: (height / size.length * 100) + '%' }}
                  onClick={() => setSelectedId(item.id)} onPointerDown={(event) => startDrag(event, item)}
                  onPointerMove={(event) => moveDrag(event, item)} onLostPointerCapture={(event) => {
                    if (drag.current?.pointerId !== event.pointerId) return;
                    drag.current = undefined;
                    setSnapGuides(undefined);
                    dispatch({ type: 'finish', group: `move-${event.pointerId}` });
                  }}>
                  <img src={item.image.src} alt="" draggable={false}
                    style={item.rotated ? { width: (item.width / width * 100) + '%', height: (item.height / height * 100) + '%',
                      transform: 'translate(-50%, -50%) rotate(90deg)' } : undefined} />
                </button>;
              })}
              {snapGuides?.x !== undefined && <span className="gang-guide gang-guide-x" aria-hidden="true"
                style={{ left: `min(${snapGuides.x / size.width * 100}%, calc(100% - 1px))` }} />}
              {snapGuides?.y !== undefined && <span className="gang-guide gang-guide-y" aria-hidden="true"
                style={{ top: `min(${snapGuides.y / size.length * 100}%, calc(100% - 1px))` }} />}
              {selected && selectedFootprint && resizeCorners.map((corner) => {
                return <button key={corner} type="button" className="gang-resize" data-corner={corner}
                  aria-label={'Resize from ' + corner.replace('-', ' ')} disabled={busy || panMode}
                  style={{
                    left: resizeHandlePosition(selected.x, selectedFootprint.width, size.width, corner.endsWith('right')),
                    top: resizeHandlePosition(selected.y, selectedFootprint.height, size.length, corner.startsWith('bottom')),
                  }}
                  onPointerDown={(event) => startResize(event, selected, corner)} onPointerMove={moveResize}
                  onLostPointerCapture={(event) => {
                    if (resizeDrag.current?.pointerId !== event.pointerId) return;
                    resizeDrag.current = undefined;
                    dispatch({ type: 'finish', group: `resize-${event.pointerId}` });
                  }}
                  onKeyDown={(event) => {
                    const delta = arrowMoves.get(event.key);
                    if (!delta) return;
                    event.preventDefault();
                    moveItem(selected.id, resizePlacement(selected, corner, delta[0], delta[1], size));
                  }} />;
              })}
            </div>}
          </div>
          {selected && sizeOk && !panMode && <p className="gang-note">Hold Alt while dragging to skip snapping.</p>}
        </section>

        {showInstructions && <aside className="gang-panel gang-instructions" aria-labelledby="gang-instructions-heading">
          <h2 id="gang-instructions-heading">How to build your sheet</h2>
          <ol>
            <li>Choose <strong>Add artwork</strong> to upload your PNG, JPEG, or WebP files.</li>
            <li>Set the gaps, then use <strong>Auto-arrange</strong> to space the artwork or <strong>Add copies</strong> to repeat the selected design.</li>
            <li>Choose <strong>Fit to view</strong> to see the whole sheet, or scroll over the canvas to zoom around your pointer. Check the print sizes and make sure the pieces fit without overlapping.</li>
            <li>Give the sheet a name, then choose <strong>Add to Cart</strong> if available or <strong>Download print PNG</strong>.</li>
          </ol>
          {!embedded && params.get('cart') !== 'direct' && <>
            <h3>Connect your DecoNetwork store</h3>
            <ol>
              <li>Create a custom product for your sheet size with a price and a required file upload field that accepts PNG.</li>
              <li>Open <a href="#deconetwork-setup">DecoNetwork setup</a>. Enter the sheet size and product URL, enable <strong>Add to Cart</strong>, and enter a page URL on the same storefront.</li>
              <li>Publish the embed in an <strong>HTML Widget</strong> on that page. Use <strong>Find product fields</strong> to pick the upload field and quantity option. Republish the embed if the selections change it.</li>
              <li>Click <strong>Test Add to Cart</strong>. Check the product, price, and sample PNG in the cart, then remove the sample item.</li>
              <li>Click <strong>Save setup</strong> and share the verified <strong>customer link</strong>.</li>
            </ol>
          </>}
        </aside>}
      </div>

      {!embedded && (
        <section id="deconetwork-setup" className="gang-panel gang-setup" aria-label="DecoNetwork setup">
          <h2>DecoNetwork setup</h2>
          <p>Use one custom product for the sheet size below. Add a required File Upload field that accepts PNG, then paste the product’s storefront link here.</p>
          <SavedGangSheetSetups
            snapshot={{ settings: setupSettings, fields, verifiedKey: verified ? verifiedKey : undefined }}
            disabled={busy || preparingLogo} canSave={sizeOk} restore={restoreSetup} />
          <fieldset disabled={busy || preparingLogo}>
            <legend>Builder appearance</legend>
            <div className="gang-fields">
              <label>Builder name<input value={branding.title} maxLength={gangSheetTitleLimit}
                onChange={(event) => { setBranding({ ...branding, title: event.target.value }); setCopyMessage(''); }} /></label>
              <label>Builder background color<input type="color" value={branding.background}
                onChange={(event) => { setBranding({ ...branding, background: event.target.value }); setCopyMessage(''); }} /></label>
            </div>
            <div className="gang-fields">
              <label>Title font size (px)<input type="number" min={minGangSheetTitleFontSize} max={maxGangSheetTitleFontSize}
                placeholder="Automatic" value={branding.titleFontSize ?? ''} aria-describedby="gang-title-size-note"
                onChange={(event) => {
                  setBranding({ ...branding, titleFontSize: event.target.value === '' ? null : event.target.valueAsNumber });
                  setCopyMessage('');
                }}
                onBlur={() => setBranding(current => ({ ...current, titleFontSize: appearance.titleFontSize }))} /></label>
              <label>Title alignment<select value={branding.titleAlignment} onChange={(event) => {
                const titleAlignment = gangSheetAlignments[event.target.selectedIndex];
                setBranding({ ...branding, titleAlignment }); setCopyMessage('');
              }}>
                {gangSheetAlignments.map(alignment => <option key={alignment}>{alignment}</option>)}
              </select></label>
            </div>
            <p id="gang-title-size-note" className="gang-note">Enter 16–72 px or leave blank to size the title automatically.</p>
            <label>Upload logo<input type="file" accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadLogo(file);
                event.target.value = '';
              }} /></label>
            <p className="gang-note">PNG, JPEG, or WebP up to 5 MB. The logo appears above the sheet preview.</p>
            {branding.logo && <>
              <div className="gang-fields">
                <label>Logo size ({branding.logoSize} px)<input type="range" min={minGangSheetLogoSize} max={maxGangSheetLogoSize}
                  value={branding.logoSize}
                  onChange={(event) => { setBranding({ ...branding, logoSize: event.target.valueAsNumber }); setCopyMessage(''); }} /></label>
                <label>Logo alignment<select value={branding.logoAlignment} onChange={(event) => {
                  const logoAlignment = gangSheetAlignments[event.target.selectedIndex];
                  setBranding({ ...branding, logoAlignment }); setCopyMessage('');
                }}>
                  {gangSheetAlignments.map(alignment => <option key={alignment}>{alignment}</option>)}
                </select></label>
              </div>
              <button type="button" onClick={() => {
                setBranding({ ...branding, logo: '' }); setLogoError(''); setCopyMessage('');
              }}>Remove logo</button>
            </>}
            <label>Embed height ({branding.embedHeight} px)<input type="range" min={minGangSheetEmbedHeight} max={maxGangSheetEmbedHeight}
              step={10} value={branding.embedHeight}
              onChange={(event) => { setBranding({ ...branding, embedHeight: event.target.valueAsNumber }); setCopyMessage(''); }} /></label>
            {preparingLogo && <p className="gang-note" role="status">Preparing logo…</p>}
            {logoError && <p className="gang-warning" role="alert">{logoError}</p>}
          </fieldset>
          <fieldset disabled={busy}>
            <legend>Add to Cart appearance</legend>
            <div className="gang-fields">
              <label>Button background color<input type="color" value={branding.cartButtonBackground}
                onChange={(event) => { setBranding({ ...branding, cartButtonBackground: event.target.value }); setCopyMessage(''); }} /></label>
              <label>Button text color<input type="color" value={branding.cartButtonText ?? automaticCartText}
                disabled={branding.cartButtonText === null}
                onChange={(event) => { setBranding({ ...branding, cartButtonText: event.target.value }); setCopyMessage(''); }} /></label>
            </div>
            <label className="gang-check"><input type="checkbox" checked={branding.cartButtonText === null}
              onChange={(event) => {
                setBranding({ ...branding, cartButtonText: event.target.checked ? null : automaticCartText }); setCopyMessage('');
              }} />Use automatic text color</label>
            <span className="gang-button gang-cart-sample" aria-hidden="true" style={cartButtonStyle}>Add to Cart</span>
          </fieldset>
          <fieldset disabled={busy}>
            <div className="gang-fields">
              <label>Sheet width (in)<input type="number" min="4" max="24" step="any" value={Number.isNaN(size.width) ? '' : size.width}
                onChange={(event) => setSize({ ...size, width: event.target.valueAsNumber })} /></label>
              <label>Sheet length (in)<input type="number" min="4" max="60" step="any" value={Number.isNaN(size.length) ? '' : size.length}
                onChange={(event) => setSize({ ...size, length: event.target.valueAsNumber })} /></label>
            </div>
            {!sizeOk && <p className="gang-warning">Enter a width of 4–24 in and a length of 4–60 in.</p>}
            <label>DecoNetwork product URL<input type="url" value={product} placeholder="https://your-store.example/…"
              onChange={(event) => {
                setProduct(event.target.value);
                setUploadField('');
                setQuantityInput('');
                setCopyMessage('');
              }} /></label>
            {product.trim() && !checkout && <p className="gang-warning">Enter the product’s full HTTPS URL.</p>}
            <label className="gang-check"><input type="checkbox" checked={showEmbedInstructions}
              onChange={(event) => { setShowEmbedInstructions(event.target.checked); setCopyMessage(''); }} />
              Show instructions in the embed</label>
            <label className="gang-check"><input type="checkbox" checked={checkoutEnabled}
              onChange={(event) => { setCheckoutEnabled(event.target.checked); setCopyMessage(''); }} />
              Enable Add to Cart on my storefront</label>
            {checkoutEnabled && <>
              <p className="gang-note">Use the product’s HTTPS blank product link and install the embed on the same storefront. Each add attaches one sheet and opens access to that store’s cart.</p>
              {checkout && !decoCartProduct(checkout) && <p className="gang-warning">Use a product URL that contains /blank_product/ followed by the product number.</p>}
              <label>Storefront page with the checkout embed<input type="url" value={storefrontPage}
                placeholder={storefront?.url.href ?? 'https://your-store.example/page/gang-sheets'}
                onChange={(event) => { setStorefrontPage(event.target.value); setCopyMessage(''); }} /></label>
              <p className="gang-note">Enter the storefront page where you will publish the checkout embed.</p>
              {storefrontPage.trim() && !storefront && checkout && <p className="gang-warning">Enter an HTTPS page on the same storefront as the product.</p>}
              <details>
                <summary>Specify product fields manually</summary>
                <p className="gang-note">Use the guided setup below to pick fields by name. If you already know the field IDs, you can enter them here.</p>
                <div className="gang-fields">
                  <label>PNG upload field ID<input value={uploadField} inputMode="numeric" placeholder="1016196"
                    onChange={(event) => setUploadField(event.target.value)} /></label>
                  <label>Quantity input ID<input value={quantityInput} placeholder="mq_2"
                    onChange={(event) => setQuantityInput(event.target.value)} /></label>
                </div>
                {((uploadField.trim() && !/^[1-9][0-9]*$/.test(uploadField.trim())) ||
                  (quantityInput.trim() && !/^mq_[0-9]+$/.test(quantityInput.trim()))) &&
                  <p className="gang-warning">Use digits for the upload ID and an ID like mq_2 for quantity.</p>}
              </details>
            </>}
          </fieldset>
          {suggestedEmbed && <>
            <p>Paste this code into a DecoNetwork HTML Widget on a storefront page. After changing embed settings, copy the updated code and publish it again.</p>
            <label>Embed code<textarea ref={embedCode} readOnly rows={checkoutEnabled ? 6 : 3} value={suggestedEmbed} /></label>
            <button type="button" disabled={preparingLogo} onClick={async () => {
              if (!embedCode.current) return;
              try {
                await navigator.clipboard.writeText(embedCode.current.value);
                setCopyMessage('Embed code copied.');
              } catch {
                embedCode.current.select();
                setCopyMessage('Embed code selected. Copy it with your keyboard.');
              }
            }}>Copy embed code</button>
            <p className="gang-note" role="status">{copyMessage}</p>
          </>}
          {checkoutEnabled && <GangSheetCheckoutGuide
            key={setupContext + '|' + setupRevision}
            storefront={storefront} size={size} uploadField={uploadField} quantityInput={quantityInput}
            setUploadField={setUploadField} setQuantityInput={setQuantityInput}
            fields={fields} setFields={value => setDiscovery(value ? { context: setupContext, fields: value } : undefined)}
            verified={verified} setVerified={value => setVerifiedKey(value ? checkoutKey : undefined)}
            customerLink={customerLink} disabled={busy} />}
          <p className="gang-note"><a href="https://help.deconetwork.com/hc/en-us/articles/235593407-Add-Custom-Product" target="_blank" rel="noreferrer">Create a custom product</a> · <a href="https://help.deconetwork.com/hc/en-us/articles/235609428-Using-Custom-Fields-in-Products" target="_blank" rel="noreferrer">Assign a custom field</a></p>
        </section>
      )}
      <dialog ref={dpiWarning} className="gang-panel gang-dpi-dialog" aria-labelledby="gang-dpi-warning-title"
        aria-describedby="gang-dpi-warning-description">
        <h2 id="gang-dpi-warning-title">{lowResolutionItems.length
          ? `Some artwork is below ${sheetDpi} DPI` : `All artwork meets the ${sheetDpi} DPI target`}</h2>
        <p id="gang-dpi-warning-description">{lowResolutionItems.length
          ? 'These placements may print blurry or pixelated. Reset an image to its 300 DPI print size or edit it to choose a different size.'
          : 'You can continue to the cart with the updated sheet.'}</p>
        {lowResolutionItems.length > 0 && <ul>
          {lowResolutionItems.map(({ item, index, displayedDpi }) => <li key={item.id}>
            <span>{index + 1}. {item.name}</span>
            <strong>{displayedDpi} DPI</strong>
            <div className="gang-actions">
              <button type="button" aria-label={`Edit ${item.name}, placement ${index + 1}`}
                onClick={() => editLowResolutionArtwork(item.id)}>Edit</button>
              <button className="gang-dpi-reset" type="button" aria-label={`Reset to ${sheetDpi} DPI for ${item.name}, placement ${index + 1}`}
                onClick={() => resetLowResolutionArtwork(item)}>Reset to {sheetDpi} DPI</button>
            </div>
          </li>)}
        </ul>}
        <p className="gang-dpi-reset-status" role="status">{dpiResetStatus}</p>
        <div className="gang-actions">
          <button ref={dpiGoBack} type="button" onClick={() => {
            dpiWarning.current?.close();
            const firstLowResolution = lowResolutionItems[0];
            if (firstLowResolution) setSelectedId(firstLowResolution.item.id);
            artworkPicker.current?.focus();
          }}>{lowResolutionItems.length ? 'Go back to fix artwork' : 'Go back to artwork'}</button>
          <button ref={dpiContinue} type="button" style={cartButtonStyle} onClick={() => {
            dpiWarning.current?.close();
            submitSheetToCart();
          }}>Continue to cart</button>
        </div>
      </dialog>
    </main>
  );
}
