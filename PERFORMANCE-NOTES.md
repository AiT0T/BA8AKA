# Loading and motion changes

Local branch: `perf/loading-motion`, based on `f87987c`.
No deployment, push, server configuration, or production database changes.

## Scope

The navigation, page layout, content order, colors, typography declarations,
photo quality in the viewer, and existing functionality are retained.

- Navigation fetches auth and social data once for its desktop/mobile presentations.
  Auth is checked again on route changes, is never persisted/shared, and aborted
  checks cannot overwrite a newer result. Concurrent public social reads coalesce
  only while in flight; there is no lasting response cache.
- The home page no longer waits for the article list before showing its other
  sections. The cover/avatar skeleton keeps their geometry until site data arrives.
  The GitHub calendar starts near the viewport instead of on initial mount.
- Article category statistics can optionally include the first published article
  list in the same HTTP request. The old response remains unchanged without the
  option. Selection comes from the authorized category set; the route explicitly
  uses `force-dynamic`, retains `no-store`, and includes no public data cache.
  Category switches reject stale responses; mobile internal article navigation
  uses the existing Next router rather than a full reload. RSS links do not prefetch.
- The album renders one responsive grid instead of both hidden presentations.
  Thumbnail `sizes` match the unchanged grid. The lightbox and its charts load
  only when opened; original viewer image dimensions remain available.
- Source Han Serif glyphs remain the source for both 400 and 600 weights. WOFF2
  common-character and rare-character shards retain all 30,847 mapped code points
  per weight and exact horizontal metrics. The upstream OTF files remain in place.
  Hashed webfont URLs are cached; other global/API cache policy is unchanged.
  Regenerate with `python scripts/build-webfonts.py` after installing `fonttools`
  and `brotli`. Derived font names and the complete upstream OFL notice are included.
- CSS-only press feedback, category/content appearance, photo reveal and lightbox
  fades add no animation dependency. Reduced-motion preferences suppress motion.
  No scroll interception, artificial interaction delay, or opening sequence was added.

## Verification

All checks used a loopback-only temporary MongoDB with invented author, category,
article and photo records. No production environment file was read or copied.
Both builds used the same installed dependencies and same fixture database.

- `pnpm lint`: passed; one pre-existing `BilibiliPlayer.tsx` raw-image warning.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm build`: original and final optimized production builds passed.
  Both retain existing upstream Browserslist/webpack notices and the unrelated
  Bilibili static-render warning; the new stats route is explicitly dynamic.
- `pnpm install --frozen-lockfile --lockfile-only --ignore-scripts`: passed.
  The existing package manifest omitted the calendar from its lockfile; only that
  dependency and its missing package records were added (28 lines).
- `node scripts/check-initial-articles.mjs`: passed against the final build on
  localhost:3001. Checks legacy category shape/order, first-list equality with
  the old API, forbidden preferred category, admin visibility, subsequent guest
  isolation and `no-store` headers. This script deliberately accepts loopback only
  and requires the synthetic fixture account, not production credentials.
- Chrome screenshots inspected at desktop 1366 x 888 and mobile 390 x 844:
  home, category view, article list/body, album and lightboxes. Layout and type
  sizes match the original. Tested category selection/return, keyboard photo
  opening, arrow navigation, Esc close, touch-size thumbnails, info panels,
  local login/admin navigation/logout, and reduced-motion emulation.
- Font generation checked coverage and horizontal metrics against both OTFs.
  Final sample article downloaded three WOFF2 files with 886,456 bytes of body
  content (887,953 including recorded response overhead). Glyphs and style remain
  the same. Required shards vary with article text; this is not a whole-site ratio.

## Evidence and limits

| Same local fixture | Original | Optimized |
| --- | ---: | ---: |
| Home social-link requests observed in Chrome | 3 | 1 |
| Home auth requests observed in Chrome | 2 | 1 |
| Initial category + article HTTP requests | 2 in sequence | 1 combined |
| Album entry JS gzip sum from build manifest | 212,897 bytes | 121,321 bytes |
| Album photo image nodes for six photos | 12 | 6 |
| Example desktop thumbnail at about 242 CSS px | Intrinsic-width selection | 256 px selected at DPR 1 |

The JS measurement sums the route's manifest chunks compressed individually with
Node gzip; it is not a network/LCP benchmark. Home and article entry JS are roughly
unchanged (the gains there are request scheduling/deduplication, not bundle size).
Both original OTF source files total 25,734,436 bytes, but an exact cold-transfer
font ratio was not measured because the browser retained decoded original fonts.
Do not treat tool-navigation waits or local timing noise as production speedups.

Node 24.11.0 was used for the initial local checks. A follow-up used official
portable Node 20.20.2 (Windows x64), verified against nodejs.org SHA256 checksums.
Under Node 20, typecheck and production build passed with the workflow's
`--max-old-space-size=1024`; the built app started on loopback, the existing
permission-isolation integration check passed, and home/articles/album HTML all
returned HTTP 200. Only synthetic local MongoDB data was used. The portable runtime
and verification/typecheck/build/smoke records are in sibling `../node20-qa`.
The global Node and persistent PATH were not changed. Linux/Ubuntu Node 20 and a
fresh Linux dependency installation were not separately exercised.
Real Atlas latency, OSS cold transforms, 3 Mbps server
bandwidth, large real photo sets and real-user Web Vitals require staging/production
measurement after separate approval. No percentage improvement in page load time
is claimed.

The temporary fixture runner and full final build log are in the sibling
`../qa-tools` directory (`database.cjs`, `optimized-build.log`). The local fixture
image is excluded through `.git/info/exclude`, and `.env.local` stays ignored.
