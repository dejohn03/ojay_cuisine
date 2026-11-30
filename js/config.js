/* =====================================================================
   SHOP SETTINGS - edit this file to change business details and text.
   Everything marked SAMPLE is a placeholder. Replace it before launch.
   Keep the quotes and commas exactly as they are.
   ===================================================================== */
window.SHOP = {
  // Set to false once your real details are in. It hides the yellow "sample" notice.
  showSampleNotice: true,

  name: "Ojay Cuisine",
  tagline: "Cakes, Nigerian dishes, small chops and snacks",

  /* ---------- Homepage text ---------- */
  heroImage: "images/hero-shawarma.jpg",   // the big homepage picture
  heroImageText: "Baked chicken and beef shawarma with sausage",
  heroScript: "Delicious",
  heroTitle: "Food Taste",
  heroText: "We deliver jollof rice, fried rice, fufu and soup, pepper soup, cakes, pastries and so much more.",

  /* ---------- Money ---------- */
  currency: "₦",                         // SAMPLE: Naira

  /* ---------- Contact ---------- */
  phone: "+234 916 798 7546",
  whatsapp: "2349167987546",             // digits only, starting 234, no + or spaces
  email: "preshjay2002@gmail.com",
  address: "Makurdi 970101, Benue, Nigeria",
  facebook: "Presh Jay",
  instagram: "",                        // leave "" to hide
  // Place shown on the Contact page map: a full address, or coordinates
  // such as "latitude,longitude". Leave empty "" to hide the map.
  // Notice shown with the location. Change the words, or use "" to hide it.
  locationNotice: "Our location is not fixed and changes from time to time. Please message us on WhatsApp to confirm where we are before you visit or pick up.",
  mapLocation: "Makurdi 970101, Benue, Nigeria",
  hours: [                               // SAMPLE opening hours
    { days: "Monday to Friday", time: "9:00am to 7:00pm" },
    { days: "Saturday",         time: "9:00am to 6:00pm" },
    { days: "Sunday",           time: "Pre-booked orders only" }
  ],

  /* ---------- Price list from Google Sheets ----------
     Paste the "Publish to web" CSV link of the price sheet between the quotes.
     Columns: Food, Size, Price, Show on website.
     Leave "" to use the prices written in products.js.                   */
  priceSheetLink: "",

  /* ---------- Delivery (SAMPLE areas and fees) ----------
     fee: a number, or null for "we will confirm the fee".
     pickup: true means no delivery address is needed.            */
  deliveryNote: "We currently deliver within Makurdi. Delivery fees depend on your area.",
  deliveryAreas: [
    { name: "High Level, Wurukum",              fee: 1000 },
    { name: "Wadata, Modern Market",            fee: 1500 },
    { name: "North Bank",                       fee: 2000 },
    { name: "Other area (we will call you)",    fee: null },
    { name: "I will pick up from the kitchen",  fee: 0, pickup: true }
  ],

  /* ---------- Payment (all SAMPLE) ---------- */
  bank: {
    bankName: "Sample Bank",
    accountName: "Ojay Cuisine",
    accountNumber: "0000000000"
  },
  // AUTOMATIC online payment (card, bank transfer, USSD) with Paystack.
  // Paste your PUBLIC key: it starts pk_test_ (practice) or pk_live_ (real money).
  // NEVER put your secret key (sk_...) anywhere in this website. Leave "" if not ready.
  paystackPublicKey: "",

  /* ---------- Receiving orders ----------
     Customers send their order to your WhatsApp from the confirmation page.
     Optional: paste a form service URL (e.g. Formspree) to also receive
     each order automatically by email.                                   */
  orderEndpoint: ""
};
