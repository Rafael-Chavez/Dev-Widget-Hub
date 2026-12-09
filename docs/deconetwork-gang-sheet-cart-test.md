# DecoNetwork gang sheet cart prototype

## Test page

Run `npm start` and open `/gang-sheet-cart-test.html`. Upload sample artwork to the builder, then click **Add to Cart (test)**. The simulated cart should show product `346243446` and offer a download for the attached 6600 × 7200 PNG. Reload the page and select **Simulate an upload failure** to exercise the failure path. The simulated cart should stay empty.

## DecoNetwork test

The storefront script is scoped to the Detail ATL product `346243446` and requires `?gangSheetCartTest=1` on the native product URL. It expects the product's existing file field `1016196`. The Cafe Blue iframe and regular builder continue to use the download workflow.

1. Serve this branch from an HTTPS origin reachable by the test browser. Serve the app and the script on the same origin.
2. In an approved DecoNetwork test environment, add this HTML to the native product template after its form. Replace `https://example.test` with the HTTPS origin for this branch. The Detail ATL draft preview origin is also supported so the template can be exercised before publishing.

   ```html
   <div id="gang-sheet-cart-test"></div>
   <script src="https://example.test/gang-sheet-deco-cart-test.js"></script>
   ```

3. Open the 22 × 24 product with `?gangSheetCartTest=1`. Set the intended product options and quantity on the native form. Upload sample artwork inside the builder and click **Add to Cart (test)**.
4. Verify the expected product, quantity, and generated PNG filename in the cart. To create a Business Hub record, submit a test order on the regular storefront while DecoNetwork's fulfillment system is in Testing mode. DecoNetwork's draft preview checkout does not place orders. In Business Hub, inspect **Options** on the 22 × 24 line, download the PNG from **Upload your gang sheet PNG**, and confirm it opens at 6600 × 7200 with the expected artwork.
5. Remove the temporary template block after the test.

The storefront origin and product ID are fixed to the existing Detail ATL setup. For a separate DecoNetwork test storefront or product, update both sides of the bridge to use that test environment's exact origin, product ID, and upload field. Keep the entire flow in a test environment through the Business Hub check.

For an authenticated preview that blocks embeds, put the bridge JavaScript inline in the draft template using `<script data-builder-origin="https://example.test">` and the contents of `public/gang-sheet-deco-cart-test.js`. Use the signed-in preview origin in that attribute. The bridge opens the builder in a separate window and keeps the product page open for the upload and cart.

## Cafe Blue installation

Wrap the existing Cafe Blue builder iframe in this mount, give the iframe the ID shown below, and add the script. The iframe retains its original URL and download option if the bridge script is unavailable.

```html
<div id="cafe-blue-gang-sheet">
  <iframe id="cafe-blue-gang-sheet-builder" title="Gang Sheet Builder"
    src="https://dev-widget-hub.vercel.app/gang-sheet-builder?embed=1&amp;width=22&amp;length=24&amp;product=https%3A%2F%2Fwww.detailatl.com%2Fblank_product%2F346243446%2FDTF-Gang-Sheet-22-24-in-"
    width="100%" height="1000" style="border:0" loading="lazy"></iframe>
</div>
<script src="https://dev-widget-hub.vercel.app/gang-sheet-deco-cart-test.js"></script>
```

On Cafe Blue, the bridge adds one sheet using the gang sheet product's existing M quantity control. It verifies the uploaded filename in the native cart before offering **View cart**. Review the actual retail price in the storefront's cart during rollout. To test the checkout flow without payment, use DecoNetwork's Testing mode.

## Connect another DecoNetwork store

1. Create a custom product for the sheet dimensions and set its price in DecoNetwork. Assign a File Upload field that accepts PNG and mark it required. Open the blank product on your storefront and copy its HTTPS URL.
2. Open **Gang Sheet Builder → DecoNetwork setup**. Set the dimensions, paste the product URL, then select **Enable Add to Cart on my storefront**.
3. If the product form has several file upload fields or quantity inputs, expand **Specify product fields**. On the storefront product page, inspect the upload input and the quantity box for the intended option. If their IDs are `fvalue_1016196` and `mq_2`, enter `1016196` and `mq_2` in the builder. The IDs vary by product.
4. Copy the embed and paste it into a DecoNetwork **HTML Widget** on the same HTTPS storefront as the product. The public product form must support DecoNetwork's native Add to Cart and file upload controls. A different hostname, including a separate draft preview hostname, is a different storefront for this connection.
5. Open the installed widget, upload sample artwork, click **Add to Cart**, then open **View cart**. Verify one sheet with the intended price and the PNG in its options. For a full Business Hub check, use the regular storefront while the fulfillment system is in Testing mode.

To let customers start on Dev Widget Hub, enter the published URL of the page with the checkout embed in **Storefront page with the checkout embed**, then use **Copy customer link**. Customers arrange their artwork in Dev Widget Hub and click **Add to Cart** to open the store in a new tab. The store receives the finished PNG and opens its own cart. The existing 22 × 24 Cafe Blue product already has a storefront page configured.
