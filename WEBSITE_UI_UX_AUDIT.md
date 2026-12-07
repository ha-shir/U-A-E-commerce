# U & A Creations – Complete Website UI/UX, E-Commerce & Technical Audit

**Target URL:** `http://localhost:5173/`  
**Brand:** U & A Creations by Angel Rose  
**Audit Scope:** Audit-only inspection (no source code or database modifications performed)  
**Verification Method:** Full frontend & backend source-code inspection, production bundle verification (`vite build`), live HTTP/API verification (`http://localhost:5173/` and `http://localhost:5000/api/v1`), and asset/size inspection.  
> **Note on Live Browser Screenshots:** Automated Chrome DevTools connection failed (`DevToolsActivePort` not active in the host Chrome profile), so pixel-level rendered screenshots could not be captured. All layout, responsive breakpoint, accessibility, and performance findings below are strictly verified from the live component source code, CSS rules, asset files, and HTTP responses.

---

## 1. Executive Summary

U & A Creations has a strong luxury-atelier foundation—relying on `Cormorant Garamond` and `Manrope`, a warm ivory/sand/charcoal palette (`#F8F5EF`, `#E4D7C5`, `#282521`, `#AD9065`), clean cut-to-order decimal meterage support, and a well-structured WhatsApp + backend checkout flow.

However, the current storefront suffers from **three overarching UX and visual issues**:
1. **Visual Monotony & Section Repetition:** Nearly every section uses the same `#F8F5EF` or `#E4D7C5/30–45` tint with minimal contrast separation, causing adjacent sections (`ExploreByCategorySection` → `ShopByCategory` → `NewArrivalsSection` → `FeaturedCollections`) to blend together without clear visual rhythm.
2. **Inconsistent Product Card Systems:** `NewArrivalsSection` uses a bespoke `4:5` rounded white card with a floating wishlist heart and burgundy (`#651728`) Add-to-Bag pill button, whereas `AccessoriesShowcase` and `CollectionPage` use `ProductCard.jsx` (`8px` radius, no wishlist button, no quick-add button, hover image swap). Furthermore, `#651728` burgundy appears only in `NewArrivalsSection`, breaking palette cohesion.
3. **Functional & Technical Gaps:** No dedicated 404 page (`*` silently renders `HomePage`), a non-functional Contact Us form (`setSubmitted(true)` in local state only), leftover `"Maison Étoffe"` copy in metadata/localStorage, unused heavy 3D libraries (`three`, `@react-three/fiber`, `@react-three/drei`) in `package.json`, and unoptimized `532 KB–1.09 MB` JPEG images.

---

## 2. Scorecard Summary

| Audit Dimension | Score | Rationale |
| :--- | :---: | :--- |
| **Overall UI/UX Score** | **7.1 / 10** | Strong editorial typography and domain-fit meterage UX, held back by visual monotony, inconsistent product cards, and minor inner-page gaps. |
| **Visual Design Score** | **7.0 / 10** | Cohesive luxury aesthetic, but adjacent sections lack tonal contrast (`#FCFAF7` vs `#F5F0E8` vs `#E9DFD1`) and `NewArrivalsSection` introduces an isolated `#651728` accent. |
| **Mobile Responsiveness Score** | **7.6 / 10** | Solid Tailwind grid breakpoints, `overflow-x: clip`, and iOS `16px` input zoom prevention; minor crowding in mobile grids, hero height, and footer/filter touch targets. |
| **E-Commerce Experience Score** | **7.4 / 10** | Excellent decimal quantity (`0.5 m`), color swatch, Search overlay, Bag/Wishlist drawers, and WhatsApp integration; lacks unified Quick-Add/Wishlist on `ProductCard` and live Contact form submission. |
| **Performance Score** | **6.2 / 10** | Clean Vite build (`584.95 KB` main JS chunk), but 22 uncompressed `532 KB–1.09 MB` JPEGs, missing WebP/responsive `srcSet`, and unused 3D dependencies in `package.json`. |

---

## 3. Recommended Color Palette & Tonal Rhythm (Updated with Rich Burgundy)

To eliminate visual monotony while preserving the luxury textile showroom identity, standardize the entire site on the following alternating tonal system:

| Role | Name | Hex | Usage |
| :--- | :--- | :---: | :--- |
| **Main Background** | Ivory White | `#FCFAF7` | Main page canvas, Shop by Category, Brand Story, Footer base |
| **Alternate Sections** | Soft Cream | `#F5F0E8` | Explore by Material, Accessories Showcase, Footer promise strip |
| **Collection Sections** | Warm Beige | `#E9DFD1` | New Arrivals ("The Latest Edit"), card borders, subtle dividers |
| **Primary Brand Accent** | Rich Burgundy | `#651728` | Primary CTAs, selected headings, active nav links, product card actions |
| **Deep Contrast / Hover** | Dark Burgundy | `#48101D` | Announcement bar, CTA hover states, full-width contrast section |
| **Supporting Neutrals** | Soft Taupe | `#C5B6A5` | Hairline dividers, inactive borders |
| **Premium Accents** | Champagne Gold | `#B89A68` | Eyebrows, subtle icons, active borders, hero highlights |
| **Typography & Dark Ink** | Charcoal | `#292622` | Primary headings, body text, dark neutrals |

---

## 4. Section-by-Section Homepage Audit

### 4.1 Announcement Bar (`Header.jsx:77–86`)
- **Current State:** Full-width `#282521` bar with uppercase text linking to `/collections/fabrics`.
- **Problems & Weaknesses:** Static single message; no dismiss option; on `360px` mobile the long text wraps onto 2 lines, increasing sticky header height.
- **Retain:** Dark charcoal contrast strip at the very top; subtle gold hover (`#B89A68`).
- **Remove / Redesign:** Shorten copy for single-line mobile fit or allow concise 2-item rotation; add `min-h-[36px]` and subtle close button (`X`) if desired.
- **Priority:** **Low**

### 4.2 Navbar & Navigation (`Header.jsx`)
- **Current State:** Sticky `#F8F5EF` header with mega-menu (`Fabrics`, `Laces`, `Accessories`), Search, Account, Wishlist, and Bag triggers.
- **Problems & Weaknesses:** `Lining` is nested inside `Fabrics` mega-menu (`includeLiningInMenu: true`) rather than having top-level visibility; on mobile (`360px–390px`), logo + 4 right-side action icons can feel tight.
- **Retain:** Sticky blur-on-scroll behavior, clean mega-menu structure, mobile drawer with category accordions.
- **Redesign:** Surface `Lining` clearly in top nav or as a prominent featured link; tighten mobile header padding and icon spacing (`gap-1` vs `gap-2`) for `360px` breathing room.
- **Priority:** **Medium**

### 4.3 Hero Section (`HeroSection.jsx`)
- **Current State:** 3-slide crossfade banner (`64vh` mobile / `76vh` desktop) with swipe support, directional scrim, serif H1, and `Explore Collections` CTA.
- **Problems & Weaknesses:**
  - `HeroSection.jsx:61` uses dynamic Tailwind interpolation ``md:${slide.desktopPosition}`` — Tailwind v4 JIT cannot reliably detect dynamically constructed class names unless safelisted.
  - Same image is used for `image` and `mobileImage` on all 3 slides (`siteConfig.js:41–73`).
  - No pause-on-hover or keyboard-accessible slide indicator announcement (`aria-live`).
- **Retain:** Editorial scrim, `fetchPriority="high"`, touch swipe, clean single CTA per slide.
- **Redesign:** Replace dynamic `md:${...}` class interpolation with explicit static class mappings; supply true portrait-cropped mobile hero images (`3:4` or `4:5`); add subtle slide progress bars.
- **Priority:** **High**

### 4.4 Fabric Experience / Explore By Category (`ExploreByCategorySection.jsx`)
- **Current State:** Previously `FabricShowcaseSection.jsx` (3D Mannequin); now replaced with a static 4-card square grid (`Silk`, `Organza`, `Lace`, `Cotton`) beside an `Explore By Category` heading on `#FAF3EC`.
- **Problems & Weaknesses:**
  - Visually overlaps in purpose with the very next section (`ShopByCategory.jsx`), which also shows 4 cards (`Fabrics`, `Laces`, `Lining`, `Accessories`). Having two 4-card category grids back-to-back creates structural repetition.
  - `Silk`, `Organza`, and `Cotton` link to `/collections/fabrics?subcategory=...` while `Lace` links to `/collections/laces`.
- **Retain:** Static textile photography (do **not** reintroduce 3D models); clean `1:1` square cards with bottom gradient and serif labels.
- **Redesign:** Differentiate clearly from `ShopByCategory` by framing this as **"Shop by Material / Texture"** on Soft Cream (`#F5F0E8`) with concise 1-line texture notes (e.g., *"Fluid Drape"*, *"Sheer Volume"*) on hover, and ensure `ExploreByCategorySection` + `ShopByCategory` have distinct background tones (`#F5F0E8` vs `#FCFAF7`).
- **Priority:** **High**

### 4.5 Shop by Category (`ShopByCategory.jsx`)
- **Current State:** 4-column `3:4` portrait grid (`Fabrics`, `Laces`, `Lining`, `Accessories`) with bottom hairline border and arrow on `#F8F5EF`.
- **Problems & Weaknesses:** Placed immediately below `ExploreByCategorySection`, making two consecutive 4-column category sections feel redundant.
- **Retain:** Clean `3:4` portrait cards, `liveCategories` CMS hydration, arrow micro-interaction.
- **Redesign:** Use `#FCFAF7` (Ivory White) background; add item count or short department subtitle (`cat.shortDesc`) so it functions as the primary **Department Directory**, distinct from the material swatches above.
- **Priority:** **Medium**

### 4.6 New Arrivals — "The Latest Edit" (`NewArrivalsSection.jsx`)
- **Current State:** Centered editorial header (*The Latest Edit*) on `#FAF4EE` with decorative blurred blobs, SVG bottom wave, 4 white `4:5` cards, floating Heart icon, and `#651728` burgundy Cart pill + CTA button.
- **Problems & Weaknesses:**
  - **Palette Break:** Introduces `#651728` (burgundy) and `#FAF4EE` blush-pink wave, which do not appear anywhere else in the site's `#FCFAF7 / #F5F0E8 / #E9DFD1 / #B89A68 / #292622` brand system.
  - **Card Inconsistency:** Uses a different card design than `ProductCard.jsx` (used on `AccessoriesShowcase` and `CollectionPage`).
  - **API vs Fallback:** Only shows 4 items (`limit=4`); no quick-view trigger.
- **Retain:** Centered editorial header with hairline dividers, `4:5` image ratio, wishlist heart, and quick Add-to-Bag action.
- **Redesign:** Place on Warm Beige (`#E9DFD1`) without decorative SVG waves/blush blobs; replace `#651728` burgundy with Charcoal (`#292622`) + Champagne Gold (`#B89A68`) hover; unify card component with `ProductCard.jsx`.
- **Priority:** **High**

### 4.7 Signature Collections (`FeaturedCollections.jsx`)
- **Current State:** Asymmetric 12-column editorial grid (`The Fabric Edit`, `Delicate Laces`, `Essential Linings`, `Finishing Touches`) on `#E4D7C5/35`.
- **Problems & Weaknesses:** On mobile/tablet (`< lg`), all 4 cards stack as identical `4:3` rectangles; `Finishing Touches` and `Delicate Laces` duplicate `ShopByCategory` destinations.
- **Retain:** Asymmetric `7/5` + `5/7` desktop editorial rhythm and crisp white overlay typography.
- **Redesign:** Set section background to `#FCFAF7` (to contrast against Warm Beige New Arrivals above) and refine image overlays (`#292622/55` bottom scrim) so text remains legible across bright silk photography.
- **Priority:** **Medium**

### 4.8 A Canvas for Your Creativity (`DyeableSection.jsx`)
- **Current State:** `7/5` split with `4:3` dyeable canvas image on the left and copy + dual CTAs (`Explore Dyeable Collection`, `View Dyeable Laces`) on the right.
- **Problems & Weaknesses:** Uses default `#F8F5EF` background, blending into adjacent sections; lacks visual swatch preview (e.g., raw unbleached → dyed tone examples).
- **Retain:** Split editorial layout and clear dual CTAs to both `dyeable-fabrics` and `dyeable-laces`.
- **Redesign:** Apply Soft Cream (`#F5F0E8`) background; add 3–4 subtle circular raw-to-tinted swatch dots (`#F4EFE6`, `#E5D3B3`, `#C5B6A5`, `#B89A68`) as a visual cue for custom dyeing.
- **Priority:** **Medium**

### 4.9 Accessories Showcase (`AccessoriesShowcase.jsx`)
- **Current State:** Top editorial banner (`It's All in the Details`) + 4-column `ProductCard` grid on `#E4D7C5/30`.
- **Problems & Weaknesses:** Uses `ProductCard.jsx`, which lacks the wishlist and quick-add buttons present in `NewArrivalsSection.jsx`, making the homepage feel assembled from two different templates.
- **Retain:** Split editorial banner + 4-product strip; individual single-accessory photos (`acc-pearls.jpg`, `acc-measuring-tape.jpg`, `acc-buttons.jpg`, `acc-seed-beads.jpg`).
- **Redesign:** Alternate section background to `#E9DFD1` (Warm Beige) or `#FCFAF7` and upgrade `ProductCard.jsx` to match the unified luxury card spec.
- **Priority:** **Medium**

### 4.10 About & Brand Story (`BrandStorySection.jsx`)
- **Current State:** `5/7` split (`Where Creativity Begins`) with `4:4.6` mannequin draping image and 2 editorial paragraphs.
- **Problems & Weaknesses:** Background is indistinguishable from `DyeableSection`; `object-top` is good, though on mobile the image precedes the heading without an eyebrow intro.
- **Retain:** Clean `max-w-[420px]` image proportion and restrained editorial copy.
- **Redesign:** Use Soft Cream (`#F5F0E8`) with a subtle `1px solid #C5B6A5/40` frame around the showroom image.
- **Priority:** **Low**

### 4.11 Footer (`Footer.jsx`)
- **Current State:** Top 4-item promise strip + 4-column layout (Logo & social pills, Collections, Studio & Policies, Showroom Contact card) on warm sand gradient.
- **Problems & Weaknesses:**
  - Social links in `siteConfig.js:27–28` point to generic `https://instagram.com` and `https://pinterest.com` rather than U & A Creations' actual handles.
  - Bottom copyright says `U & A CREATIONS` without `by Angel Rose`.
- **Retain:** Logo section (`logo-emblem.png` + `logo-text.png` with `mix-blend-multiply`), promise strip, mobile collapsible accordions, and contact card.
- **Redesign:** Use `#E9DFD1` (Warm Beige) base with `#FCFAF7` contact card; update social URLs once verified.
- **Priority:** **Low**

---

## 5. Inner Page Audit

| Page / Route | Verified Issues & Findings | Priority |
| :--- | :--- | :---: |
| **Collection / Category (`/collections/:category`)** | Works well with sidebar/drawer filters (`Subcategory`, `Color`, `Material`, `Price`, `In Stock`, `Sort`). However: (1) `price` slider max is hardcoded to `50000`; (2) `ProductCard` has no quick-add or wishlist action; (3) when `apiProducts` is `[]` on an empty DB, it shows "No items found" rather than graceful suggestions. | **High** |
| **Product Detail (`/products/:slug`)** | Rich gallery, zoom-on-hover, `0.5` decimal meterage stepper, and WhatsApp enquiry. **Issues:** (1) `getRelatedProducts(product, 4)` (`ProductDetailPage.jsx:99`) only reads static `fallbackProducts`, ignoring live backend products; (2) no customer reviews/fabric GSM specs table; (3) mobile sticky Add-to-Bag bar is absent when scrolling long descriptions. | **High** |
| **Search (`SearchOverlay.jsx`)** | Instant local filter + live `/products?q=` query. **Issue:** No debouncing on `apiRequest` inside `useEffect([query])` (`SearchOverlay.jsx:43`), firing an API request on **every single keystroke**; no "View all results" link to `/collections/all?q=...`. | **High** |
| **Wishlist (`WishlistDrawer.jsx`)** | Clean slide-over drawer with "Add to Bag" action. **Issue:** Persisted only in `localStorage` (`maison_etoffe_wishlist_v1`); not synced to logged-in user profile; `ProductCard.jsx` has no heart button to add items from Collection pages. | **Medium** |
| **Shopping Bag (`BagDrawer.jsx`)** | Clean quantity stepper + WhatsApp order builder + Proceed to Checkout. **Issue:** `BagDrawer.jsx:96` accesses `item.product.images[0]` directly without handling `{ url }` object format if a live API product is added (`[object Object]` broken image risk!). | **Critical** |
| **Checkout (`/checkout`)** | Redirects unauthenticated users to `/login?redirect=%2Fcheckout&reason=checkout`, pre-fills saved address, computes shipping/tax, and submits order + opens WhatsApp. **Issue:** Payment is WhatsApp-only unless Razorpay keys are configured in `.env` (currently blank); `couponCode` input exists in state (`CheckoutPage.jsx:36`)—verify promo feedback clarity. | **Medium** |
| **Login & Register (`/login`, `/register`)** | Clean forms with validation and show/hide password. **Issue:** Uses legacy `"Maison Étoffe"` in `StoreContext` guest/storage keys; password reset flow (`/forgot-password`) depends on SMTP config (currently blank in `.env`). | **Medium** |
| **About Us (`/about`)** | **Issue (`EditorialPages.jsx:6`):** Meta description still says `"Maison Étoffe curated textile showroom"`; reuses exact same copy and image as `BrandStorySection` on the homepage with no showroom photos, craftsmanship story, or team/heritage details. | **Medium** |
| **Contact (`/contact`)** | **Critical Functional Gap (`EditorialPages.jsx:67–70`):** Form `onSubmit` only runs `setSubmitted(true)` locally—it does **not** send an email, save to backend DB, or open WhatsApp! Meta description also says `"Maison Étoffe"`. | **Critical** |
| **Policy Pages (`/shipping-policy`, `/return-policy`, `/privacy-policy`)** | Clean readable layout (`EditorialPages.jsx:117–135`), but copy is brief (2 sections each) and lacks last-updated date or contact CTA. | **Low** |
| **404 Page (`*` route)** | **Missing (`App.jsx:95`):** `<Route path="*" element={<HomePage />} />` silently renders the homepage on invalid URLs instead of a proper 404 Not Found page with navigation back to Collections. | **High** |

---

## 6. Product Card Experience Audit

Currently, **two incompatible product card designs** exist:
1. `NewArrivalsSection.jsx`: `14px` rounded white card, `p-2.5` frame, `4:5` image, floating top-right Wishlist button, `1–2` line serif title, price `/ m`, and `#651728` Cart pill button.
2. `ProductCard.jsx` (used everywhere else): `8px` rounded white card, full-bleed `4:5` image, hover secondary-image crossfade, `2`-line serif title, price `/ UNIT`, **no Wishlist button**, **no Add-to-Bag button**, and **no "Out of Stock" / "Dyeable" badge**.

### Recommended Unified Luxury Product Card Specification
- **Container:** `bg-[#FFFFFF]` (or `#FCFAF7`), `rounded-[12px]`, subtle border `border-[#C5B6A5]/25`, soft elevation `shadow-[0_4px_18px_rgba(41,38,34,0.05)]`.
- **Image:** `aspect-[4/5]`, `rounded-t-[12px]` (or `rounded-[8px]` inside `p-2`), hover secondary image fade + subtle `scale-[1.03]`.
- **Top-Left Badge (conditional):** Minimal pill (`bg-[#FCFAF7]/92 text-[#292622] text-[10px] tracking-[0.14em] uppercase`) for `Dyeable` or `Sold Out` (muted taupe).
- **Top-Right Action:** Circular `32px × 32px` Wishlist Heart button (`bg-[#FCFAF7]/95`, `#292622` outline / `#B89A68` or `#292622` filled when saved).
- **Content Area:** `p-3.5 sm:p-4`, serif product title (`line-clamp-2 min-h-[2.6em]`), bottom row with `₹Price / unit` (plus strike-through `regularPrice` when `salePrice` is active!) on the left and a compact Charcoal (`#292622`, hover `#B89A68`) circular/pill Quick-Add Bag button (`min-w-[36px] min-h-[36px]`) on the right.

---

## 7. Responsive Design Audit (360px – 1920px)

Verified via Tailwind classes, `index.css`, and component layout inspection across target viewports:

| Viewport | Layout Behavior & Identified Risks |
| :--- | :--- |
| **360px & 390px (Mobile)** | `html, body` use `overflow-x: clip` (`index.css:20–25`), preventing horizontal scroll. **Risks:** (1) Announcement bar text (`78 chars`) wraps to 2 lines; (2) 2-column product grids (`px-3 gap-3`) leave ~162px card width at `360px`, making `NewArrivalsSection` title + price + cart button tight; (3) Mobile filter & sort buttons in `CollectionPage` should verify `>= 44px` tap targets. |
| **430px (Large Mobile)** | Comfortable 2-column grid spacing; Hero `64vh` (`min-h-[430px]`) frames well, though `HeroSection` lacks dedicated portrait mobile images. |
| **768px (Tablet)** | `ShopByCategory` (`grid-cols-2 lg:grid-cols-4`) stays 2 columns at `768px` instead of 4, creating very tall `3:4` category cards (~360px × 480px each) on tablet portrait; `md:grid-cols-3` on `CollectionPage` works cleanly. |
| **1024px (Laptop)** | `lg:` breakpoints activate 4-column grids and horizontal desktop navbar. **Risk:** On `1024px`, `Header.jsx` logo + nav links + 4 right icons have tighter horizontal margin; verify no text wrap at `1024px`. |
| **1440px & 1920px (Desktop / Ultrawide)** | `max-w-[1440px] mx-auto` centers content cleanly. At `1920px`, sections without full-bleed background bands leave `240px` empty margins on each side—alternating full-bleed background colors (`#FCFAF7` / `#F5F0E8` / `#E9DFD1`) will anchor ultrawide screens much better. |

---

## 8. User Experience & Accessibility Audit

- **Navigation & Discoverability:** Mega-menu is intuitive, but `Lining` is hidden inside `Fabrics` on desktop nav; adding a direct top-level `Lining` or `Dyeable` link improves discoverability.
- **Contrast & Readability:** `#AD9065` (gold) on `#F8F5EF` (ivory) for small `11px` uppercase eyebrow text has borderline contrast (~2.6:1, below WCAG AA 4.5:1 for small text). Darkening eyebrow/accent text slightly to `#8A6F47` or `#7A603B` while keeping `#B89A68` for borders/icons ensures WCAG AA legibility.
- **Touch Targets:** Footer mobile accordion buttons (`min-h-[44px]`) and Hero CTAs (`min-h-[44px]`) meet guidelines; however, `NewArrivalsSection` wishlist (`28px`) and cart (`28px`) buttons on mobile are below the recommended `44px` touch target.
- **Keyboard Accessibility & Focus Rings:** Several buttons/links use `focus:outline-none` without `focus-visible:ring-2 focus-visible:ring-[#B89A68]`, making keyboard tabbing invisible on header icons, cards, and drawers.
- **Loading & Empty States:** `NewArrivalsSection` and `CollectionPage` have clean skeleton loaders; `ProductDetailPage` has a 2-column skeleton. `CollectionPage` empty state should offer quick links to reset filters or browse all categories.

---

## 9. Performance & Technical Review

1. **Uncompressed Oversized Images (`Critical / High`):**
   - All 22 product/editorial images in `frontend/public/images/` are `532 KB – 1,094 KB` (total ~16.5 MB across the folder; `cat-accessories.jpg` is `1,094.4 KB`, `accessories-macro.jpg` is `1,080.2 KB`, `hero-lace.jpg` is `949.9 KB`).
   - No `.webp` / `.avif` formats or responsive `srcSet` sizes exist.
2. **Unused 3D Dependencies (`Medium`):**
   - `frontend/package.json` still includes `@react-three/drei`, `@react-three/fiber`, and `three` even though `FabricShowcaseSection` / `MannequinCanvas` is no longer rendered on `HomePage`.
   - `FabricShowcaseSection.jsx` and `MannequinCanvas.jsx` remain dead code in the repository.
3. **Un-debounced Search API Requests (`High`):**
   - `SearchOverlay.jsx:43` calls `apiRequest('/products?q=...')` on every keystroke without `setTimeout` debouncing or `AbortController`.
4. **BagDrawer Image Format Bug (`Critical`):**
   - `BagDrawer.jsx:96` and `WishlistDrawer.jsx:63` render `src={item.product.images[0]}` assuming a string. Live MongoDB API products return `images: [{ url, isPrimary }]`, which renders `src="[object Object]"` if added from `CollectionPage` or `NewArrivalsSection`!
5. **Legacy Brand References (`Medium`):**
   - `"Maison Étoffe"` still appears in `HomePage.jsx:14`, `EditorialPages.jsx:6,35`, `StoreContext.jsx:8-10`, and `backend/.env:3`.
6. **Build Output:**
   - `vite build` succeeds cleanly in ~`850ms`, producing `index.js` (`584.95 KB`, above Vite's 500 KB chunk warning threshold) and `index.css` (`62.17 KB`).

---

## 10. Consolidated Issues by Priority

### Critical
1. **`BagDrawer.jsx:96` & `WishlistDrawer.jsx:63` image object bug:** Live API products have `images: [{ url }]`, causing broken `[object Object]` thumbnail images in Bag and Wishlist drawers.
2. **`ContactPage` (`EditorialPages.jsx:67–70`) non-functional form:** Submitting the enquiry form only flips local state without sending data to the backend or WhatsApp.

### High
3. **Oversized JPEG assets (`532 KB–1.09 MB` each):** Slows initial load and LCP on mobile networks; requires WebP conversion and compression (`< 150 KB` per image).
4. **Visual monotony & isolated `#651728` palette break:** Adjacent homepage sections share near-identical backgrounds; `NewArrivalsSection` uses `#651728` burgundy and SVG waves inconsistent with the luxury cream/champagne/charcoal system.
5. **Product Card inconsistency:** `NewArrivalsSection` and `ProductCard.jsx` have completely different layouts, actions, and hover states.
6. **Missing 404 Page (`App.jsx:95`):** Invalid URLs silently render `HomePage`.
7. **Un-debounced Search API (`SearchOverlay.jsx:43`):** Fires network requests on every keystroke.
8. **Dynamic Tailwind class in `HeroSection.jsx:61` (`md:${slide.desktopPosition}`):** Can fail to generate CSS in production builds.

### Medium
9. **Redundant back-to-back category sections:** `ExploreByCategorySection` and `ShopByCategory` sit consecutively with similar 4-card grids.
10. **Unused 3D dependencies & dead code:** `three`, `@react-three/fiber`, `@react-three/drei`, `FabricShowcaseSection.jsx`, `MannequinCanvas.jsx`.
11. **Leftover `"Maison Étoffe"` metadata** in `HomePage.jsx` and `EditorialPages.jsx`.
12. **Borderline contrast (`#AD9065` on `#F8F5EF`)** for `11px` uppercase eyebrow labels.
13. **`ProductDetailPage.jsx:99`** related products rely solely on static `fallbackProducts`.
14. **`ShopByCategory` on `768px` tablet** stays 2 columns (oversized tall cards).

### Low
15. **Social media links** in `siteConfig.js` point to generic `instagram.com` / `pinterest.com`.
16. **Announcement bar** wraps to 2 lines on `360px` screens.
17. **Keyboard `focus-visible` rings** missing on several icon buttons.

---

## 11. Recommended Redesign Strategy

1. **Establish Tonal Rhythm:** Alternate full-bleed section backgrounds strictly across `#FCFAF7` (Ivory White) → `#F5F0E8` (Soft Cream) → `#E9DFD1` (Warm Beige) so every section has clear visual separation without heavy borders or drop shadows.
2. **Unify Brand Accents:** Remove `#651728` burgundy from `NewArrivalsSection`; use `#292622` (Charcoal) for primary buttons and `#B89A68` (Champagne Gold) for accents, with `#7A603B` for accessible small eyebrow text.
3. **Single Unified `ProductCard`:** Adopt one luxury card across `NewArrivalsSection`, `AccessoriesShowcase`, `CollectionPage`, and `SearchOverlay`—featuring `4:5` image, conditional `Dyeable`/`Sold Out` badge, top-right Wishlist Heart, `salePrice` strike-through support, and Charcoal Quick-Add button.
4. **Clarify Category Hierarchy:** Differentiate `ExploreByCategorySection` (*Explore by Material*: Silk, Organza, Lace, Cotton with texture cues) from `ShopByCategory` (*Shop by Department*: Fabrics, Laces, Lining, Accessories).

---

## 12. Required Image Assets & Optimization Plan

1. **Compress & Convert Existing 22 JPEGs to WebP** (`quality: 80–82`, max width `1200px` for hero/banners, `800px` for product cards) — target `< 150 KB` per image (saving ~80% bandwidth).
2. **Generate Dedicated Mobile Hero Crops (`3:4` or `4:5`)** for slides 1–3 (`hero-silk-mobile.webp`, `hero-lace-mobile.webp`, `hero-collection-mobile.webp`) instead of reusing desktop landscape images.
3. **Add Secondary Hover Angles** for `acc-01`..`acc-04` and `dyeable-laces` products (matching individual items, not group flat-lays).
4. **Generate 1–2 Showroom / Heritage Photos** for `/about` so the About page does not duplicate the homepage `BrandStorySection` image.

---

## 13. Prioritized Implementation Roadmap

### Phase 1 — Critical Fixes & Stability (Immediate)
- Fix `BagDrawer.jsx` and `WishlistDrawer.jsx` image URL normalization (`typeof img === 'string' ? img : img?.url`).
- Wire `ContactPage` form to a backend `/enquiries` endpoint or direct WhatsApp prefill fallback.
- Add a clean `NotFoundPage` (`404`) route in `App.jsx`.
- Fix dynamic `md:${slide.desktopPosition}` class in `HeroSection.jsx`.

### Phase 2 — Visual System & Card Unification (High Impact)
- Apply the `#FCFAF7` / `#F5F0E8` / `#E9DFD1` / `#C5B6A5` / `#B89A68` / `#292622` palette across all homepage sections.
- Unify `ProductCard.jsx` (with Wishlist Heart + Quick-Add + Sale Price + `Dyeable` badge) and use it in `NewArrivalsSection`, `AccessoriesShowcase`, `CollectionPage`, and `SearchOverlay`.
- Differentiate `ExploreByCategorySection` (*By Material*) vs `ShopByCategory` (*By Department*).

### Phase 3 — Performance, Cleanup & Accessibility
- Convert/compress all `public/images/*` to `.webp` (`< 150 KB`) and add mobile hero crops.
- Remove unused `@react-three/fiber`, `@react-three/drei`, `three`, and dead `FabricShowcaseSection` / `MannequinCanvas` files.
- Debounce `SearchOverlay` API calls (`300ms`) + add `AbortController`.
- Replace remaining `"Maison Étoffe"` metadata strings, add `focus-visible` rings, and refine `tablet (768px)` grid columns.
