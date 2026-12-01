# Ojay Cuisine website

Open `index.html` in a browser to try it. No installation or build step.

## What to edit
| To change | Edit |
|---|---|
| Food, prices, sizes, descriptions, notice days | `js/products.js` |
| Phone, WhatsApp, address, hours, delivery fees, bank details, homepage text | `js/config.js` |
| Colours and layout | `css/styles.css` (colours are at the top) |
| Map location | `mapLocation` in `js/config.js` |
| Pictures | put photos in `images/`, then change `image:` in `js/products.js` |

Edit with any plain text editor. Save, then refresh the browser.
Best photo shape is 4:5, upright (e.g. 800 x 1000), saved as JPG under about 200KB.

## Before launch
1. Replace every SAMPLE value in `js/config.js`, especially WhatsApp and bank details.
2. Replace sample products, prices and pictures.
3. Switch on automatic payment (see below). Manual bank transfer uses `bank` in `js/config.js`.
4. Optional: add `orderEndpoint` to get orders by email too.
5. Set `showSampleNotice: false`.
6. Place a test order on your own phone.
7. Upload the whole folder to a web host (Netlify, Cloudflare Pages, cPanel, etc.).

## Price list in Google Sheets
See `PRICE-LIST-GUIDE.txt`. When `priceSheetLink` is set, the sheet's prices replace those in `products.js`.

## How orders reach you
The customer taps "Send order on WhatsApp" and presses send. Without `orderEndpoint`,
that message is the only way the order reaches you.

## Automatic payment (Paystack)
Covers **Pay with card** and **transfer or USSD**. Card numbers are typed only into Paystack's window.

1. Create a Paystack account and activate your business.
2. In the Paystack dashboard, copy your **public** key. Try `pk_test_...` first.
3. Paste it into `paystackPublicKey` in `js/config.js` and upload the site.
4. Make a test payment. Switch to `pk_live_...` when it works.

Before cooking, confirm each payment in your Paystack dashboard: same reference AND same amount.
The website cannot verify payments by itself; that needs a small server.

## Limits
- Card details are entered in Paystack's window; this site never stores them.
- Payments are not verified by the website. Check Paystack or your bank before cooking.
- Prices are calculated in the customer's browser, so check each total against your price list.
- No admin dashboard, stock control or customer accounts.
