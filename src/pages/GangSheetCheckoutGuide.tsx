import { useEffect, useRef, useState } from 'react';
import { renderSetupTestSheet } from './gangSheet';
import type { SheetSize } from './gangSheet';
import { discoverStorefrontFields, sendSheetToStorefront } from './gangSheetStorefront';
import type { StorefrontFields } from './gangSheetStorefront';

type Props = {
  storefront: { url: URL; product: { id: string } } | null;
  size: SheetSize;
  uploadField: string;
  quantityInput: string;
  setUploadField: (value: string) => void;
  setQuantityInput: (value: string) => void;
  customerLink: string;
  disabled: boolean;
};

export default function GangSheetCheckoutGuide({
  storefront, size, uploadField, quantityInput, setUploadField, setQuantityInput, customerLink, disabled,
}: Props) {
  const [fields, setFields] = useState<StorefrontFields>();
  const [working, setWorking] = useState<'find' | 'test'>();
  const [message, setMessage] = useState('');
  const [testedFields, setTestedFields] = useState('');
  const [checkCart, setCheckCart] = useState(false);
  const request = useRef<AbortController | undefined>(undefined);
  const link = useRef<HTMLInputElement>(null);
  const selected = uploadField + '/' + quantityInput;
  const validated = !!fields?.uploads.some(field => field.id === uploadField) &&
    !!fields?.quantities.some(field => field.id === quantityInput);
  const verified = validated && testedFields === selected;
  const busy = disabled || !!working;

  useEffect(() => () => request.current?.abort(), []);

  async function findFields() {
    if (!storefront || request.current) return;
    const operation = new AbortController();
    request.current = operation;
    setWorking('find');
    setMessage('Waiting for the storefront to find the product fields…');
    setFields(undefined);
    setTestedFields('');
    setCheckCart(false);
    try {
      const result = await discoverStorefrontFields(storefront.url, storefront.product.id, operation.signal);
      if (operation.signal.aborted) return;
      setFields(result);
      setUploadField(result.uploads.some(field => field.id === result.uploadField) ? result.uploadField
        : result.uploads.length === 1 ? result.uploads[0].id : '');
      setQuantityInput(result.quantities.some(field => field.id === result.quantityInput) ? result.quantityInput
        : result.quantities.length === 1 ? result.quantities[0].id : '');
      setMessage(result.uploads.length && result.quantities.length
        ? 'Product fields found. Select the upload and quantity options you want to use.'
        : 'The product is missing a supported upload or quantity input. Check the public product form, then find fields again.');
    } catch (error) {
      if (!operation.signal.aborted) setMessage(error instanceof Error ? error.message : 'Could not find the product fields.');
    } finally {
      request.current = undefined;
      if (!operation.signal.aborted) setWorking(undefined);
    }
  }

  async function testCheckout() {
    if (!storefront || !validated || request.current) return;
    const operation = new AbortController();
    request.current = operation;
    setWorking('test');
    setMessage('Sending a sample PNG to the storefront cart…');
    setTestedFields('');
    setCheckCart(false);
    try {
      const result = await sendSheetToStorefront(storefront.url, storefront.product.id,
        () => renderSetupTestSheet(size), operation.signal, { ...size, uploadField, quantityInput });
      if (operation.signal.aborted) return;
      setCheckCart(result.checkCart);
      if (result.ok) setTestedFields(selected);
      setMessage(result.ok ? 'The cart confirmed the sample PNG. Review the product and price in the cart, then remove the sample item.'
        : result.checkCart ? 'Check the storefront cart for the sample item before testing again.'
          : 'The test stopped. Check the storefront window for details.');
    } catch (error) {
      if (!operation.signal.aborted) setMessage(error instanceof Error ? error.message : 'Could not test checkout.');
    } finally {
      request.current = undefined;
      if (!operation.signal.aborted) setWorking(undefined);
    }
  }

  return <fieldset className="gang-checkout-guide" disabled={busy}>
    <legend>Find fields and test checkout</legend>
    <p className="gang-note">Publish the embed above in a DecoNetwork HTML Widget on the storefront page you entered. Then let the builder read the product form.</p>
    <button type="button" onClick={() => void findFields()} disabled={busy || !storefront}>
      {working === 'find' ? 'Finding fields…' : 'Find product fields'}
    </button>
    {fields && <div className="gang-fields">
      <div>
        <label htmlFor="gang-setup-upload">PNG upload field</label>
        <select id="gang-setup-upload" value={uploadField} onChange={event => { setUploadField(event.target.value); setMessage(''); }}>
          <option value="">Choose a file upload field</option>
          {fields.uploads.map(field => <option key={field.id} value={field.id}>{field.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="gang-setup-quantity">Quantity option</label>
        <select id="gang-setup-quantity" value={quantityInput} onChange={event => { setQuantityInput(event.target.value); setMessage(''); }}>
          <option value="">Choose a quantity option</option>
          {fields.quantities.map(field => <option key={field.id} value={field.id}>{field.label}</option>)}
        </select>
      </div>
    </div>}
    {validated && !verified && <>
      {(fields?.uploadField !== uploadField || fields?.quantityInput !== quantityInput) &&
        <p className="gang-note">Copy the updated embed above and publish it with your selections before you test.</p>}
      <p className="gang-note">The test adds one sample sheet to your storefront cart. It stops at the cart.</p>
      <button type="button" onClick={() => void testCheckout()} disabled={busy}>
        {working === 'test' ? 'Testing Add to Cart…' : 'Test Add to Cart'}
      </button>
    </>}
    {storefront && (checkCart || verified) && <a className="gang-button" href={storefront.url.origin + '/shop/verify'} target="_blank" rel="noreferrer">Open storefront cart</a>}
    {verified && customerLink && <>
      <label>Customer checkout link<input ref={link} readOnly value={customerLink} /></label>
      <button type="button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(customerLink);
          setMessage('Customer link copied.');
        } catch {
          link.current?.select();
          setMessage('Customer link selected. Copy it with your keyboard.');
        }
      }}>Copy customer link</button>
    </>}
    <p className="gang-note" role="status">{message}</p>
  </fieldset>;
}
