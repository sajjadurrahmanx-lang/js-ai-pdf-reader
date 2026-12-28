JS PDF Reader (v86) — ফোনে ইনস্টল করার নিয়ম (সম্পূর্ণ ফ্রি)
=====================================================

এই প্যাকেজে কী আছে
- index.html           : পুরো অ্যাপ
- sw.js                : অফলাইনে চালানোর জন্য (সার্ভিস ওয়ার্কার)
- manifest.webmanifest : ফোনে "ইনস্টল" করার তথ্য
- icons/               : অ্যাপের আইকন (সব PNG আর app.ico এই ফোল্ডারের ভেতরে থাকতে হবে)
- _headers             : বাড়তি সিকিউরিটি হেডার (Netlify / Cloudflare Pages-এ কাজ করে)

কেন হোস্টিং লাগে
ফোনে "Install app" আর অফলাইন সুবিধা চালু করতে ব্রাউজার একটা https:// ঠিকানা চায়।
ফাইল সরাসরি খুললে (file://) পড়া ঠিকঠাক চলে, কিন্তু ইনস্টল ও অফলাইন কাজ করে না।
হোস্টিংয়ে শুধু অ্যাপের কোড থাকে। আপনার PDF কখনো কোথাও আপলোড হয় না।

------------------------------------------------------------
পথ ক: Netlify Drop (সবচেয়ে সহজ, কোনো কমান্ড লাগে না)
------------------------------------------------------------
১. ওয়েবসাইট: https://app.netlify.com/drop
২. এই ZIP আনজিপ করে পুরো ফোল্ডারটা (বা ZIP ফাইলটাই) ড্র্যাগ করে ফেলুন।
৩. একটা netlify.app লিংক পাবেন।
৪. অ্যাকাউন্ট ছাড়া ড্রপ করলে লিংকে অস্থায়ী পাসওয়ার্ড থাকে। ফ্রি অ্যাকাউন্ট খুলে প্রজেক্টটা
   "claim" করুন, তখন নিজের মতো ব্যবহার করতে পারবেন। (প্লান অনুযায়ী প্রজেক্ট প্রাইভেট
   থাকতে পারে; ফোনে নিজে খুলে ইনস্টল করার জন্য সেটা সমস্যা না, কিন্তু অন্যদের দিতে চাইলে
   Netlify-র সাইট সেটিংসে দেখে নিন।)

------------------------------------------------------------
পথ খ: GitHub Pages
------------------------------------------------------------
১. github.com-এ ফ্রি অ্যাকাউন্ট খুলে নতুন repository বানান।
   মনে রাখবেন: GitHub Free-তে Pages শুধু public repository-তে চলে। (এতে শুধু অ্যাপের কোড
   থাকবে, আপনার PDF নয়, তাই সমস্যা নেই।)
২. "Add file → Upload files" দিয়ে এই ফোল্ডারের সব ফাইল (icons ফোল্ডারসহ) আপলোড করুন।
   (_headers ফাইলটা GitHub Pages ব্যবহার করে না, বাদ দিলেও চলবে।)
৩. Settings → Pages থেকে branch (main) আর folder (/root) বেছে Save করুন।
৪. লিংক হবে: https://আপনার-নাম.github.io/repository-নাম/
   সাইট চালু হতে ১০ মিনিটের মতো লাগতে পারে।

------------------------------------------------------------
ফোনে ইনস্টল (অ্যান্ড্রয়েড, Chrome)
------------------------------------------------------------
১. ফোনের Chrome-এ আপনার https লিংকটা খুলুন।
২. টুলবারে "📲 Install" বাটন এলে সেটা চাপুন। না এলে Chrome-এর তিন ডট মেনু →
   "Install app" বা "Add to Home screen"।
৩. হোম স্ক্রিনে "JS PDF Reader" আইকন বসবে। এটা এখন অ্যাপের মতো আলাদা উইন্ডোতে খুলবে।

অফলাইনে ব্যবহার
- প্রথমবার ইন্টারনেট চালু রেখে অ্যাপ খুলুন এবং কিছুক্ষণ অপেক্ষা করুন। এ সময় অ্যাপ ও মূল লাইব্রেরি ফোনে জমা হয়।
- তারপর ইন্টারনেট ছাড়া অ্যাপ খুলে PDF পড়া যাবে।
- OCR অফলাইনে চাইলে: ইন্টারনেট চালু রেখে, অ্যাপ একবার বন্ধ করে খোলার পর, যে ভাষায় দরকার সেই ভাষায় একবার
  OCR চালান। তখন OCR ইঞ্জিন ও ভাষার ডেটা ফোনে জমা হয়।
- কিছু বাংলা/বিশেষ ফন্টের PDF-এর বাড়তি ফাইল প্রথমবার দেখার সময় নামে।
- অনুবাদ, Google সাইন-ইন ও Google Drive-এ ইন্টারনেট লাগে।

নতুন ভার্সন আপডেট করা
- নতুন ফাইলগুলো হোস্টে পুরনোগুলোর জায়গায় আপলোড করুন (index.html আর sw.js একসাথে)।
- ডেভেলপারের জন্য: index.html-এর APP_VERSION আর sw.js-এর VERSION একই রাখতে হবে।
- ফোনে অ্যাপ বন্ধ করে আবার খুললে, বা "Check for update" চাপলে নতুন ভার্সন আসবে।

নিরাপত্তা
- PDF আপনার ডিভাইসেই প্রসেস হয়। কোনো সার্ভারে যায় না।
- অ্যাপ ক্যামেরা, মাইক্রোফোন বা লোকেশনের অনুমতি চায় না। Netlify-তে _headers ফাইল সেগুলো
  ব্রাউজার স্তরেও বন্ধ করে রাখে।
- ব্রাউজারে সেভ করা ডেটা (শেষ পেজ, বুকমার্ক, নোট) মুছতে সাইডবারের নিচে
  "Clear saved data" চাপুন।
  সাবধান: এতে সেভ করা invoice, challan, customer list, signature, recent files-ও মুছে যায়।

--- নতুন (v4) ---
• Excel / CSV → PDF, Text (.txt) → PDF, এবং বাঁকা স্ক্যান সোজা করার টুল যোগ হয়েছে (Tools মেনুতে)।
• Images → PDF-এ "Straighten crooked scans automatically" অপশন আছে।
• আপডেট পেতে: নতুন ফাইল হোস্টে আপলোড করে অ্যাপ একবার বন্ধ করে আবার খুলুন।

--- নতুন (v5) ---
• নতুন রঙিন থিম, বড় বাটন, নতুন লোগো ও আইকন।
• স্বাগতম পেজ: "Google দিয়ে Sign in" (ঐচ্ছিক) অথবা "Continue without signing in"।
• Google লগইন চালাতে একটি বিনামূল্যের Google Client ID লাগবে, এবং অ্যাপটি অবশ্যই https বা http://localhost থেকে খুলতে হবে (ফাইল হিসেবে সরাসরি খুললে চলবে না)।
• লগইন শুধু আপনার নাম দেখানোর জন্য; PDF কখনো আপলোড হয় না।
• আপডেট পেতে: নতুন ফাইল হোস্টে আপলোড করে অ্যাপ একবার বন্ধ করে আবার খুলুন।

--- v6 ---
• PDF → Word ঠিক করা হয়েছে (Word তৈরির লাইব্রেরির ভুল ফাইল লোড হচ্ছিল)।

--- v7 (পূর্ণ রিভিউ ও সংশোধন) ---
• ভুল/নষ্ট PDF খুলতে গেলে আগের খোলা PDF আর নষ্ট হয় না।
• ⬇ Download এখন আপনার হাইলাইট, নোট ও ফর্মের লেখাসহ সেভ করে।
• পাসওয়ার্ড দেওয়ার ঘরে অক্ষর আড়াল থাকে।
• সেভ করা ডাটা সর্বোচ্চ ৬০টি ডকুমেন্টের জন্য রাখা হয়; জায়গা ভরে গেলে সতর্কবার্তা আসে।
• অফলাইন ক্যাশে ভুল/নষ্ট ফাইল আর জমা হয় না।

--- v10 (নতুন) ---
✍ Draw, type text and sign: কলম/আকৃতি/তীর/লেখা/সই, রাবার, Undo; সই ডিভাইসে সেভ করা যায় (✕ দিয়ে মোছা যায়)।
🔊 Read aloud: ব্রাউজারের ফ্রি ভয়েস দিয়ে পড়ে শোনায়। বাংলা ভয়েস ডিভাইসে থাকতে হবে।
🕘 Recent files: শেষ ১০টি ফাইল শুধু এই ব্রাউজারে থাকে; সেটিংসে বন্ধ/Clear করা যায়।
গোপনীয়তা: সই ও recent ফাইল কোথাও আপলোড হয় না, শুধু আপনার ব্রাউজারে থাকে।

--- v11 (নতুন টুল, Tools মেনুতে) ---
📉 Compress: ছবি ছোট করে ফাইল হালকা করে (Smart) অথবা প্রতিটি পাতা ছবি বানায় (Strong)।
🔐 Protect with password: AES-256 এনক্রিপশন, ব্রাউজারেই হয়। পাসওয়ার্ড কোথাও সেভ বা আপলোড হয় না; ভুলে গেলে উদ্ধার সম্ভব নয়।
🔓 Unlock: পাসওয়ার্ড দিয়ে খোলা PDF থেকে পাসওয়ার্ডহীন কপি (পাতা ছবি হয়, টেক্সট select হয় না; OCR চালানো যায়)।
💧 Watermark & page numbers: বাংলা সংখ্যা (১, ২, ৩) ও বাংলা লেখাও চলে।
📏 Crop: সাদা মার্জিন অটো বা হাতে কাটা।
⬛ Redact: শব্দ/ইমেইল/নম্বর খুঁজে বা হাতে কালো বক্স দিয়ে "Apply" করলে ওই পাতা ছবি হয়ে যায়, নিচের লেখা চিরতরে মুছে যায়।
🏞 Extract images: PDF-এর ভেতরের ছবি ZIP-এ।

--- v12 ---
📗 PDF → Excel (.xlsx / CSV): টেবিল ও লেখা কলাম-সারিতে ভাগ হয়; ০ দিয়ে শুরু ফোন নম্বর টেক্সটই থাকে। স্ক্যান করা পাতায় আগে OCR চালান।
📐 Straighten crooked / bent scans: এখন "Tilt + bent/wavy lines" মেথড আছে (রসিদের ছবি, কুঁচকানো পাতা)। PDF বা ছবির ফাইল দুটোতেই চলে; Images → PDF-এও অপশন আছে।
📲 অন্য অ্যাপ থেকে PDF পাঠানো: অ্যাপ ইনস্টল করার পর (https হোস্টিং লাগবে) ফোনে ফাইল ম্যানেজার/WhatsApp-এ PDF-এর "Share/শেয়ার" চাপলে তালিকায় "JS PDF Reader" আসবে। কম্পিউটারে (Chrome/Edge) ইনস্টল করলে PDF-এ ডান-ক্লিক → Open with → JS PDF Reader।
সতর্কতা: অ্যান্ড্রয়েডে Chrome PWA-কে "Open with" তালিকায় PDF-হ্যান্ডলার হিসেবে যোগ করতে দেয় না; তাই ফোনে "Share" পদ্ধতিই কাজ করবে। শেয়ার ফিচার চালু হতে অ্যাপ একবার আনইনস্টল করে নতুন করে ইনস্টল করতে হতে পারে।

--- v13 ---
📤 Share: প্রতিটি ফাইল সেভ করলেই নিচে "Share" বাটন আসে; ওপরের টুলবারেও 📤 আছে। ফোনে Gmail/WhatsApp/Telegram বেছে সেখানে ব্যক্তি নির্বাচন করা যায় (ফাইল নিজে থেকে জোড়া লাগে)। ইমেইল/WhatsApp নম্বর লিখে চ্যাট খোলার অপশনও আছে, কিন্তু ওই লিংকে ফাইল জোড়া যায় না, নিজে attach করতে হয়।
🌐 Translate: Chrome (কম্পিউটার) এ ডিভাইসেই অনুবাদ (প্রাইভেট)। ফোনে ফ্রি অনলাইন সার্ভিস MyMemory, শুধু আপনি সম্মতি টিক দিলে; দৈনিক সীমা আছে।
🔒 পাসওয়ার্ডওয়ালা PDF-এ কোনো টুল চালালে এখন এক ট্যাপে আনলক-কপি বানানোর প্রস্তাব আসে।

--- v14 ---
1) Bangla Read aloud: Bangla text ke aager cheye bhalo kore pore (shor-borno ঠিক kora, Bangla/English alada voice-e pora). Tool-e "Test Bengali voice" button ache. Phone/PC-te Bangla voice install thaka lage (Android: Speech Services by Google -> Bangla; Windows: Settings > Speech > Bangla voice).
2) Bakano/tilt page (receipt photo) ekhon Automatic-e (3 bar porjonto) sojha hoy - Images->PDF o Straighten tool-er default.
3) Crop: ekhon page-er upor mouse/angul diye box tene boro-choto kora jay (Crop tool -> "Choose the area on the page"). Auto fit, This page / All pages / Range ache.

--- v15 ---
PDF -> Word ekhon table soho: PDF-er table Word-er asol table hoy, lekha-r size o heading thake. Page range, "Plain text only" mode-o ache. Scanned page-e age OCR chalate hobe.

--- v16 (audit) ---
Audit-e pawa somossha fix: (1) page rotate kora thakle Crop box vul jayga-y boshto; (2) vinno file khulle crop mode atke thakto; (3) file-er naame RTL/look-alike character (fdp.exe spoof) o ".pdf" matro naam handle; lomba naamer extension hariye jeto; (4) Straighten tool poriskar digital page-o chobi baniye file boro (52MB) kore dito - ekhon shudhu asol bakano page-i thik kore; (5) offline-e SW fetch error handle; (6) crop handle page-er kinaray kete jeto; (7) chhoto accessibility/dead code cleanup.

--- v17 (install fix) ---
Install menu na ashar karon: pdf.js CDN-theke load na hole (net slow/block) app-er main script pore-i crash korto, tai install button o offline (service worker) setup-i chalu hoto na. Ekhon app CDN chhara-o chalu hoy, file kholar somoy pdf.js abar load kore, ar Install button shob somoy dekhay (browser prompt na dile ⋮ menu theke "Install app" bole dey).
Install na ashle: Chrome-e site-ti kholar por 1-2 bar page reload korun; theek na hole ⋮ menu -> "Install app" / "Add to Home screen".

--- v18 ---
1) OCR kora (chobi/scan) page PDF->Word: ekhon protita line alada line, 11pt, A4 page-e jay (agey line gola mishe jeto, size ulta-palta hoto). Table shudhu 3+ row hole.
2) Mobile "Open with": Android Chrome-e web app/PWA "Open with" list-e ashte pare na (shudhu laptop-e pare). Mobile-e: file manager/Drive/WhatsApp-e PDF-te "Share" chapun -> "JS PDF Reader" select korun (app install kora thakte hobe; manifest bodlale app abar install/update lage).

--- v19 ---
Design: toolbar button o Tools menu ekhon Android app-icon-er moto - sada rounded box, bhitore rongin icon, niche naam (Tools menu 3/4 column grid). Description hover/long-press-e ar screen reader-e thake.

--- v20 ---
Page numbers: toolbar-e 🔢 button ar Tools-e "Page numbers". Jaygа (6ta: upore/niche x bam/majh/dan) na bachle kono number boshe na. Style: 1 2 3, a b c, A B C, i ii iii, I II III, ১ ২ ৩, ক খ গ. Text: shudhu number / Page 1 / Page 1 of N / 1 / N / - 1 -. Start number, size, color, bold, first page (cover) bad, page range.

--- v21 (notun) ---
- Display mode (📖): continuous, 1 page, 2 page, 2 page + cover, book spread, grid, "pages in a row" (2-8). Thumbnail er ▲▼ diye page move.
- Stamps (🏷): Approved, Draft, Confidential, Bangla stamp, custom text/date/name.
- Comments: sticky note, highlight, underline, strikethrough, squiggly; Comments panel e search, filter, text file e save.
- Edit PDF (✏️): text bodlano, notun text, picture, stamp, signature; "Make permanent" diye pura page picture kore ageer text lukano.
- Create PDF: nijer lekha ba blank/lined/grid/dotted page diye notun PDF.

--- v22 ---
- Share button (📤): ekhon age jiggesh kore: shudhu ei page / chosen pages / pura PDF, ar comments-signature soho kina. Receiver normal PDF pay, nijer reader e comment/sign kore ferot pathate pare.

--- v23 ---
- Invoice maker (Tools → 🧾): visual invoice with Load, Save, Highlight, Print, Create PDF, Settings (paper, margins, colours, currency, tax name). Logo, Bangla text, auto totals (discount, tax, shipping, paid, balance), multi-page.

--- v24 ---
- Dialog gulo ekhon sorano jay: title dhore drag, ba ◀▲▼▶ diye dock, 👁 see-through, ◎ ba double-tap diye middle e ferot. Position mone thake.

--- v25 ---
- Invoice maker: ekhon 3 mode: Step by step (6 dhap), Visual, Form (shob details). Shudhu Business / Private person. Per-item tax, tax included/none, allowance/charge, payment method (bKash/bank), delivery address, Bangla PDF labels, customer autocomplete, apnar details mone rakhe, auto invoice number.

--- v25b ---
- Tools menu er niche "Version v25" dekhay; sw.js index.html ke HTTP cache bypass kore.

[v26] Tools menu e search box (tool-er naam/bortona likhe filter hoy). Invoice er alada duto tile: "Invoice – Step by step" ar "Invoice – Form".

[v27] Notun tool: "Delivery Challan" (Tools menu). Duto layout: (1) Sl.No/Description/Qty, (2) Packing list: Marks/Kinds/Description/Weight + auto Total Weight. Save/Load/Print/Create PDF/Settings ache.

[v28] Delivery Challan: Format 1 (goods list), Format 2 (packing list), Format 3 (standard grid).

[v29] Delivery Challan table: column widths, row spacing, header height matched to the sample photos; Settings has "Table row spacing".

[v30] Challan: Reference rows (6 rows, add 1 or 5), items start with 6 rows + add 5 rows, heading badge styled like sample (+ style choice).

[v31] Challan: "Kindly acknowledge" now starts at the same left edge as "Received by"; heading badge colour lighter.

[v32] Challan: 1.7 inch (43.2 mm) empty space above the heading on the first page.

[v33] Challan Settings: Font (Arial/Times/Courier/Verdana/Tahoma/Calibri), heading size, bold all text.

[v34] PDF -> Word reads picture-only pages with OCR automatically; Images -> PDF has "convert to Word" button.

[v35] Word -> PDF: own .docx reader keeps tables (borders, shading, widths, merged cells, nested), fonts, colours, lists, pictures, text boxes, page size. mammoth kept as fallback.

v36: ❓ Help বোতাম (বাংলা + English ম্যানুয়াল, সার্চসহ) এবং 🔄 Check for update বোতাম — হেডারে ও Tools মেনুতে।

v37: 📐 Scan clean-up (WPS-এর মতো): রসিদ/পেজের ছবি থেকে কাগজ খুঁজে কেটে নেয়, বাঁকা-কোণা সোজা করে, ছায়া সরিয়ে কাগজ সাদা ও লেখা কালো করে। Tools → "Scan clean-up & straighten" (ছবি বা PDF), এবং Images → PDF-এর Straighten মেনুতেও।

v38: (১) 🔢 Page numbers: "Preview and adjust" — আসল পেজে নম্বর দেখা, টেনে/তীর বোতামে সরানো, তারপর Save। (২) PDF→Word: আসল ফন্ট, বোল্ড/ইটালিক ও টেবিল ঠিক রাখা। (৩) PDF→Word: প্রতি PDF পেজ = এক Word পেজ (পেজ বেড়ে যাওয়া বন্ধ)। (৪) সব টুলের রেজাল্টে Download + Save বোতাম। (৫) নতুন Save/Download উইন্ডো: Download, Save as…, ফোনের Share/Files, নতুন ট্যাবে খোলা, ইমেইল/WhatsApp — যে ডিভাইসে যেটা চলে।

v39: PDF→Word: লেবেল / কলাম / পাশাপাশি লেখার পেজে (যেখানে পেজ বেড়ে যেত) এখন প্রতিটা লেখা পেজের নির্দিষ্ট জায়গায় বসে, তাই পেজ সংখ্যা PDF-এর সমান থাকে। নতুন অপশন "Exact positions"।

v40: PDF→Word: সাধারণ লেখা আর টেবিল ঠিকমতো আলাদা চেনা — যেখানে টেবিল নেই সেখানে আর টেবিল আসে না (ঠিকানা/তারিখ লাইন, দুই কলামের লেখা)। আসল টেবিল (৩+ সারি, সারিবদ্ধ কলাম) থাকে। স্ক্যান পেজ ও ভরা-টেবিল পেজে পেজ সংখ্যা ঠিক রাখতে Exact positions।

v41: PDF→Word পুরো নতুন লেআউট: প্রতিটা অনুচ্ছেদ ও টেবিল পেজের নির্দিষ্ট জায়গায় বসে (টেবিল আসল Word-টেবিল, ভাসমান), তাই Word-এ ফন্ট/ওয়ার্ড-র‍্যাপ আলাদা হলেও পেজ সংখ্যা PDF-এর সমান থাকে এবং টেবিল সরে যায় না। এডিট-ফ্রেন্ডলি "Free text flow" অপশন আলাদা রাখা আছে।

v42: PDF -> Word er layout thik kora hoyeche. Ekhon lekha gulo "text box" e boshe (Word kono kichu soray na/overlap kore na), PDF er table-er line/grid o hubohu ankha hoy. Page sonkha PDF er moto thake.

v43: PDF -> Word: "CONTROLLED COPY" er moto chhobi/watermark ekhon Word e ashe. Checkbox thaka table-e checkbox ar lekha thik jaygay thake. a) b) 1. 2. list gulo alada line-e thake.

v44: PDF -> Word: protiti line PDF-er moto ek line-e thake (table-er dan dike lekha ber hoy na). Table-er bhul bold thik kora hoyeche.

v45: Notun logo (JS PDF Reader) app icon, favicon, header ar install icon-e boshano hoyeche.

v46: App kholar age splash screen-e notun logo (JS PDF Reader) dekhay; install splash-er rong logo-r moto lal.

v47: Notun icon (lal tile, "js pdf reader" lekha) install icon, favicon, header, splash-e.

v48: Notun theme: upore-niche peach theke coral gradient band, majhe shada, gaadho lal button.

v49: Windows title-bar / "Open with" list e notun logo-r jonno manifest e shob size-er icon (48-512) ar file_handlers icon jora hoyeche. Purono install thakle uninstall kore abar install korun.

v50: Notun, aro sundor logo (shada page-e "js" + PDF badge, lal gradient) ar polish kora theme (soft glass button, warm viewer, rounded band).

v51: Logo abar user-er pasondo "js pdf reader" lal tile; sob size-er icon ar app.ico ei logo theke banano.

v52: Draw/Crop/Read-aloud/Edit toolbar-er upore grip (dhore tene sorano jay, double-tap e jaygay phera). Save dialog-e "Upload to Google Drive" button (ekbar client ID dite hoy, shudhu app-er banano file-e access).

v53: Drive button-er niche-i status/message ashe (age niche-e lukiye thakto). Client ID chhara chaple ID chaibe.

v54: Dhap 1: Redact-e quality (150/200/300 dpi) ar "0 text left" yachai; notun tool HTML -> PDF (script soriye, nirapod).

v55: Dhap 2: notun Form builder (fillable field banano, ager field rename/delete); Excel->PDF te heading row repeat + one-page fit.

v56: Dhap 3: Organize (drag, blank page, reverse, delete range), Merge (page range + bookmark per file), Search result list, named bookmarks + save into PDF, Reading mode.

v57: Dhap 4: Images->PDF (turn picture, file-size choice, one-click OCR), OCR (prepare image, text layout, Bengali tidy, low-confidence pages, review/copy text).

v59: Dhap 5+6: PDF->PowerPoint, PowerPoint->PDF (basic), PDF/A check + clean-up, PDF->Images (WebP, long image, grey, dpi 72-450).

v60: Dhap 7: phone-size fixes (long dropdowns no longer overflow), PowerPoint->PDF table edges.

v61: Scanner tool (photos -> clean PDF pages, auto edges + drag 4 corners, B&W/grey/colour, OCR option).

=== v62 (21 Dec 2026) — OCR নতুন করে ===
* প্রতিটি লাইন আর field আলাদা লাইনে আসে (Label: Value)। আগে সব লেখা এক লাইনে জুড়ে যেত।
* সংখ্যা (ID, ফোন, তারিখ, টাকা) আলাদা করে ৩ বার পড়ে মেলানো হয়। না মিললে ⚠ চিহ্ন, অনুমান করে বদলানো হয় না।
* "Check numbers, fix words and copy the text" বাটনে ছবির টুকরো দেখে নিজে ঠিক করা যায়।
* আবর্জনা (noise) আলাদা রাখা হয়, ফেরত আনা যায়।
* ইংরেজি ফর্মের শব্দ ঠিক করা (Of fence → Offence)।
* "DHAKA METROPOLITAN" এর মতো একাধিক শব্দ দিয়ে সার্চ কাজ করে। Bengali য়/ো এর দুই রকম Unicode একই ধরা হয়।
* পেজ নম্বর/সিল আছে এমন স্ক্যান পেজও "Pages without text" এ OCR হয়।
* ঝুঁকে থাকা পেজ নিজে সোজা করে পড়ে (Prepare the image → Automatic)।
* অফলাইনে আগের ডাউনলোড করা ভাষা-ডেটা ব্যবহারের চেষ্টা করে (পরীক্ষা করা হয়নি)।

--- v63 (22 Dec 2026) ---
PowerPoint (PDF -> PPTX) audit + fix:
- Notun default "Best for editing": page-er chobi theke text mucche, oi jaygay asol text box (rong, font, size, bold/italic) boshay. Ekhon PowerPoint e text edit kora jabe.
- Ek paragraph = ek text box (age proti line alada box chilo). Line-er order thik, centre alignment thik.
- Alada size-er page gulo ekhon thik fit hoy.
- Bengali: PDF theke text berokora kokhono bhanga hoy; tai "keep Bengali in the picture" option ache (dekhte thik, edit kora jay na).
- Table, chart, ghuranо text chobi-i thake.

--- v64 (23 Dec 2026) ---
PowerPoint -> PDF te chobi harano fix:
- Background chobi, gradient background, master/layout-er logo-chobi ekhon ashe.
- Crop kora chobi ar goal/oval chobi, chobir border, ulte/ghuranо chobi thik.
- Shape-er bhitore chobi-fill, SVG chobi, "AlternateContent" e thaka chobi ekhon ashe.
- Gradient fill ekhon gradient-i thake (age ek rong hoto).
- EMF/WMF chobi ekhono dekhano jay na (note dekhabe).

--- v65 (23 Dec 2026) ---
PDF -> Word: boro table (grid line ache emon) ager moto tukro tukro hoye venge jeto na, ekhon puro table ekta asol Word table hoy.
- Table-er line-gulo (shob row) ekhon ashe (age 900-r beshi line hole nicher ongsho-er border harato).
- Merge kora cell, column width, row height PDF-er moto.
- Cell-er bhitore line-bhenge-jawa text, bold/italic mil thake.

--- v66 (23 Dec 2026) ---
PDF -> PowerPoint ("Best for editing"):
- Chobir upor text thakle (jemon birthday card) text ekhon porishkar mucha hoy, age dag/dhushor patch thakto.
- Bold/italic font-er asol weight theke dhora hoy (font-er naam "7" hole-o).
- PowerPoint-e font alada hole line-er width mil rakhar jonno size/letter-spacing ektu thik hoy.
- Text edit korar jonno PowerPoint-e "Best for editing" mode-i use koro (default).

--- v67 (23 Dec 2026) ---
PDF -> Word table: text-er uporer ongsho kete jaoa fix.
- Karon: ekhane PDF-er text khub chhoto (prai 1.8 pt), kintu Word-e minimum 3pt dhora hoto. Tai text boro hoye lombha hoto ar line-height choto hoye uporer dik kete jeto.
- Ekhon text-er asol size (nearest 1.0/1.5/2.0 pt) + letter narrow kore PDF-er moto width-e boshano hoy.
- Row height ekhon "at least" (kete jabe na), line-spacing o at-least. Table PDF-er moto 1 page-e thake.

--- v68 (24 Dec 2026) ---
PDF -> Word table ekhon "floating" na, sadharon (inline) Word table.
- Table-er bam-uporer kone-r handle (✥) diye pura table select kora jay, row/column select kore ekshathe move korano jay.
- Age floating chhilo, tai select korte kosto hoto ar 2/3 line ekshathe move hoto na.
- Table-er jayga PDF-er moto-i thake (uporer spacer diye).


v69: PDF->Word: puro transparent chobi (kichu dekha jay na) ar loss-hoye-jawa-transparency er kalo box ar Word e ashe na; chhoto ruled table (6+ cell) ekhon asol Word table hoy. Note: 3 line ek-sathe move korte hole Word e Home > Select > Select Objects diye lasso korun, othoba 'Free text flow' layout bebohar korun.
v69 extra: PDF-er table-er line (border) gulo ekhon Word er header-e boshe, tai body edit korar somoy line dhore tene kalo box banano jay na. Line gulo Word e halka dim dekhate pare, kintu print e thik thake.

--- v70 ---
• অ্যাপ ও sw.js-এর ভার্সন মেলানো হয়েছে।
• একবার OCR চালানোর পর OCR ইঞ্জিন অফলাইন ক্যাশে থাকে; আপডেটে নামানো লাইব্রেরি আর মুছে যায় না।
• "Clear saved data" এখন কী কী মুছবে সব বলে দেয়।
• ফোনে টুলবার দুই সারি: নিচের সারি আঙুল দিয়ে পাশে সরানো যায়। লম্বা checkbox-এর লেখা ঠিক করা হয়েছে।
• নিরাপত্তা: mammoth 1.13.1, লাইব্রেরি ফাইলের integrity যাচাই, অন্য সাইটের frame-এ অ্যাপ চলবে না।

--- v71 ---
• PDF → Word: টেবিলের সাথে checkbox আর ফাঁকা লাইন (____) টেবিলের ভেতরেই থাকে।
• একটা ঘরের বাক্স আর ছোট টেবিলও এখন আসল Word টেবিল, আলাদা আঁকা লাইন না। তাই টেবিল সরালে লাইন পড়ে থাকে না।

--- v72 ---
PDF → Word ঠিক করা হয়েছে (চেক বক্সওয়ালা ফর্ম):
- চেক বক্স এখন পাশের লেখার সাথে একই লাইনে থাকে (আগে নিচের লাইনে নেমে যেত)।
- বক্সের লাইনে লেখার আকার আর বড় হয়ে যায় না।
- একই লাইনের লেখাগুলো PDF-এর জায়গাতেই থাকে (tab stop দিয়ে)।
- সারির উচ্চতা ঠিক রাখা হয়েছে, তাই পৃষ্ঠা সংখ্যা বেড়ে যায় না (পরীক্ষার ফর্ম: ১৩ থেকে ৯ পৃষ্ঠা)।
- লেখার আকার আধা পয়েন্ট ছোট করা হয়েছে, যাতে Word-এ লাইনগুলো জায়গামতো ধরে।
- Word ফাইলের একটা ভুল সেটিং (ভাসমান টেবিল) ঠিক করা হয়েছে।

--- v73 ---
- PDF → Word: টেবিলের খাড়া দাগ আর লেখার মাঝে ফাঁকা জায়গা রাখা হয়েছে (লেখা দাগের সাথে লেগে যেত)।

--- v86 ---
* Smart Organize: Excel ফাইল এখন PDF-এর মতো সাজানো (শিরোনাম, রঙিন হেডার, বর্ডার, ঘরের ভেতরে লাইন ভাঙা, কলামের মাপ)।
* CSV: প্রতি সারি এক লাইনে, একাধিক নম্বর/ইমেইল " / " দিয়ে; নম্বরের আগের ' চিহ্ন আর নেই।

--- v85 ---
* নতুন: Tools → Digital signature (সার্টিফিকেট দিয়ে সই, সই যাচাই, নিজের সার্টিফিকেট তৈরি)।
* যাচাই শুধু বলে ফাইল বদলেছে কিনা; সইকারীর পরিচয় আসল কিনা (CA trust/বাতিল) যাচাই করে না।

--- v84 ---
* নতুন: Tools → Compare PDF (দুইটা PDF-এর পার্থক্য: লেখা আর চেহারা, রিপোর্টসহ)।
* Accessibility উন্নত: স্ক্রিন রিডারের জন্য নাম ও ঘোষণা, কিবোর্ড দিয়ে থাম্বনেইল/সূচি চালানো, জানালার ভেতরে Tab থাকা, ফোকাস দাগ, 'Skip to the document'।

--- v83 ---
* নতুন: PDF-এর ভেতরের লিংকে ক্লিক/ট্যাপ করা যায় (ওয়েব, ইমেইল, ফোন, অন্য পেজ)।
* নতুন: Tools → Document properties (ফাইলের তথ্য)।
* নতুন: Tools → Attachments (PDF-এর সাথে জোড়া ফাইল দেখা, সেভ, খোলা)।

--- v82 ---
* নতুন: Smart Organize — PDF / Excel / Word ফাইল বুঝে, দরকার মতো কলাম সহ সাজানো টেবিল বানায় (PDF, Excel, Word, CSV)। নিয়ম ধরে কাজ করে (AI নয়), তাই সেভের আগে মিলিয়ে নিন।

--- v81 ---
* OCR উন্নত: ৫০+ ভাষা (একসাথে তিনটি); টেবিল/ফর্মের লাইন মুছে পড়া; অস্পষ্ট পেজ পরিষ্কার করে আবার পড়ে ভালো ফলটা রাখা; 'High accuracy' বেছে নিলেও আগের ছোট ভাষা-ফাইল ব্যবহার হওয়ার ভুল ঠিক করা।

--- v80 ---
* Combine files (আগের Merge PDFs): এখন PDF-এর সাথে ছবি ও .txt ফাইলও যোগ করা যায়; ছোট প্রিভিউ, টেনে সাজানো, ঘোরানো, নাম অনুযায়ী সাজানো, আর জোড়া দিয়ে আলাদা পেজ সাজানো।

--- v79 ---
* নতুন: PDF/A-2b, PDF/X-1a:2003, PDF/E-1 (ISO standard) কপি বানানো। পেজ ছবি হিসেবে থাকে ও লেখা খোঁজা যায়; সব কাজ ডিভাইসেই হয়। অফিস বা প্রেস সার্টিফিকেট চাইলে তাদের validator-এ ফাইল মিলিয়ে নিন।

--- v78 ---
* নতুন: Spelling check (বানান যাচাই) — বাংলা ও ইংরেজি। টাইপ/পেস্ট করা লেখা, .txt / Word ফাইল বা খোলা PDF যাচাই করা যায়; পরামর্শে ট্যাপ করলে বানান ঠিক হয়; নিজের অভিধানে শব্দ যোগ করা যায়। লেখা কোথাও পাঠানো হয় না; অভিধান শুধু প্রথমবার ইন্টারনেট থেকে নামে।
* অভিধান: English — typo-js (en_US) ও dictionary-en-gb; বাংলা — bengali-spell-checker (Jacob Thomas-এর শব্দতালিকা, GPLv2)।

--- v77 ---
- নতুন: Resize image (টুলবার ও Tools): pixel / mm / percent / KB সীমা, পাসপোর্ট ও চাকরির আবেদনের সাইজ।

--- v76 ---
- টুলবারে ছোট আইকন আর নাম; Tools তালিকায় নতুন আইকন। ফোনে উপরের সারিতে শুধু আইকন থাকে।

--- v75 ---
- Word → PDF: লেখা টেবিল বা পৃষ্ঠার বাইরে গেলে সামান্য ছোট করে ভেতরে রাখে; লেখার ওপর পড়া চেক বক্স পাশে সরিয়ে দেয়।

--- v74 ---
- Word → PDF ঠিক করা হয়েছে: PDF → Word দিয়ে বানানো ফাইলে টেবিলের দাগ, চেক বক্স ও লেখার জায়গা এখন থাকে (আগে সব এক ধারায় সাজিয়ে যেত)।
