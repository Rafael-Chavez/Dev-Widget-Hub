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
3. Enter the URL of the storefront page where you will put the builder. Copy the starter embed into a DecoNetwork **HTML Widget** on that page and publish it. The page and product must use the same HTTPS hostname.
4. Click **Find product fields** in Dev Widget Hub. Select your PNG upload field and quantity option by name. If the choices differ from what's published, copy the updated embed back into the HTML Widget and publish again.
5. Click **Test Add to Cart**. The test opens your storefront cart and adds a labeled sample PNG with the configured sheet dimensions. Verify one sheet with the intended price and PNG in its options, then remove the sample line. The test never submits an order. For a full Business Hub check, use the regular storefront while the fulfillment system is in Testing mode.
6. Click **Copy customer link** after the test cart is confirmed. Customers arrange their artwork in Dev Widget Hub, then **Add to Cart** opens your storefront cart with their finished PNG attached.

Use **Save setup** to keep the dimensions, product, storefront, and field selections in this browser. To keep a separate size, use **New setup** or **Save as new setup**. Reopen a saved setup to copy its previously verified customer link. If you change its dimensions, product, storefront page, or selected fields, test the updated settings before sharing a new link.

Use **Export JSON** under **Saved setups** to download all saved setups. In another browser, open the Gang Sheet Builder, choose **Import JSON**, and open the restored setup. Matching checkout verification carries over with its settings, so the customer link is available after reopening. Import skips identical setups and keeps a separate copy if a saved setup differs from its backup.

To remove a saved setup from this browser, select it under **Saved setups**, choose **Delete setup**, and confirm its name and dimensions.

Use **Rename setup** to update the selected setup’s name. To reuse its settings for a different size, choose **Duplicate setup**, then **Open setup** to edit the new copy. Give the copy a product and sheet size that match, publish its embed, and test its checkout before sharing the updated customer link.

Select a saved setup and click **Copy embed code** to copy its embed directly from the picker. **Copy customer link** is available for verified setups.

Select a saved setup and click **Test Add to Cart** to test its published embed directly from the picker. The test adds one labeled sample sheet and stops at the cart. Review the item and remove it after testing. A successful test saves verification for the same checkout settings and enables **Copy customer link**.

The saved setup picker shows **Verified** or **Needs testing** for each setup. Filter the picker with **All**, **Verified**, or **Needs testing**. A successful cart test updates the setup’s status and filter membership.

Use **Show instructions in the embed** to control whether the storefront builder displays the artwork steps. Save the setup to keep the setting in this browser and in JSON backups. Copy the new embed code and republish the HTML Widget to apply the change to an existing page.

Use **Builder appearance** to set the customer-facing title, background color, logo, and embed height. The sheet width and length below control the print dimensions. Save the setup, then copy the updated embed or customer link to share the branded builder.
