# Super Tourist Place — Standalone Fast Landing Page Folder

Yeh folder **sirf Super Tourist Place landing page aur dedicated Indian destination guide pages** ke liye alag banaya gaya hai (100% India Tourist Places).

## Features & Speed Optimizations
1. **Direct Double-Click (`file://`):** `landing-page/index.html` ko seedha browser mein open kar sakte hain — koi blank screen nahi aayegi. Har circuit card par click karke alag-alag location guide page (`landing-page/destinations/*.html`) khul jata hai.
2. **Ultra-Fast Loading:**
   - Destination photos aur logo ko ~60–156 KB tak optimize kiya gaya hai.
   - Zero external CDN dependencies, deferred JS (`<script defer src="./script.js">`), image lazy-loading (`loading="lazy"` + `decoding="async"`), aur `content-visibility: auto`.
3. **100% India Tourist Places:**
   - 13 dedicated location guide pages under `landing-page/destinations/`: Sikkim, Darjeeling & Bengal, Kashmir & Ladakh, Himachal & Uttarakhand, Meghalaya & Assam, Arunachal & North-East Sisters, Delhi/UP/Punjab, Rajasthan & Gujarat, Goa & Maharashtra, Kerala & Karnataka, Tamil Nadu/Puducherry/AP/Telangana, Odisha/Bihar/Jharkhand/MP/Chhattisgarh, aur Andaman & Lakshadweep.
4. **CRM Login / Register Redirect:** Local `file://` preview se Login ya Register dabane par automatically `http://127.0.0.1:8787/supertravelagency/login` open hota hai (aur live server par `/supertravelagency/login`).
