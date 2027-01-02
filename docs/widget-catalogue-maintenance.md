**English** | [Polski](widget-catalogue-maintenance.pl.md)

# Widget catalogue and product-site maintenance

The source of the product finder is the bilingual documentation table in [widget-catalogue.md](widget-catalogue.md) / [widget-catalogue.pl.md](widget-catalogue.pl.md), not a manually maintained list on the website. Each row has a stable widget ID and category ID. The website parses these tables for names, descriptions, categories and order; the image manifest supplies the verified language/theme variants. Never edit generated HTML.

The product site has two independent destinations: Widgets (the visual catalogue and search) and Recommended apps (`/recommended-stack/`, generated exclusively from recommended-stack.md). Do not duplicate the widget catalogue inside the recommended-apps page. In the GUI, the widget category and search controls filter the existing list without changing saved configuration.

## Publishing the selected branch

- Default source: **latest**. A push changing docs, website files or relevant application configuration on the selected branch automatically runs Project page and publishes GitHub Pages from the exact selected commit.
- To switch preview/source, set the repository Actions variable **SPDPAGE_SITE_BRANCH** to one of latest, dev, beta or rc, then run Project page on that same branch. The other branches do not publish. Change it back to latest for the stable website.
- The checkout's package version, documentation, catalogue, screenshots, configuration links, install image tag and source branch are used together. No mixing DEV/Latest visuals. The publication gate checks that the branch has not advanced; if it has, wait for the newer run. Keep latest as the default stable source.
- The branch must contain the matching catalogue, including screenshots and metadata. The build rejects missing EN/PL image pairs, incorrect checksums, missing/duplicate widgets, mismatching categories, stale version or a missing documentation row; it does not silently substitute another branch's images.

## Editing the catalogue

For copy changes, edit the appropriate Markdown table. The finder uses it directly on the next site build. Keep stable widget/category HTML comments and image filenames unchanged. Both languages remain required. Adding/removing widgets or moving categories requires updating the actual editor registry and category map in the same version, refreshing the fixture data and images, then regenerating the initial paired tables and metadata. Review any editorial wording changes before committing regenerated tables.

Each visualization must use the actual native component of the checked-out app version with fictional data, app/service icon and EN/PL variants. Generic controls without a separate brand use an existing functional SPDpage glyph. The image provenance is in docs/widget-catalogue-images/manifest.json. Only actually supported extended views are included; not-yet-released prep variants remain outside the selected branch. The public website uses dark/light variants as the visitor changes theme.

## Reproduce and verify

Install the frozen pnpm dependencies, Python Playwright, Pillow and Chromium. The capture harness lives under website/catalogue-capture; it intercepts fixture routes, does not contact real services or use credentials. For the current release, capture the whole standard view and the types with extended/list mode as reported by src/spdpage/extended/kinds.js.

    CHROMIUM=/path/to/chromium python website/catalogue-capture/shards.py --out /tmp/catalogue
    python website/catalogue-capture/manifest.py /tmp/catalogue/standard-* /tmp/catalogue/extended-*
    python website/catalogue-generate.py
    python website/catalogue-generate.py --check

From website/ run npm ci and npm run build with SPDPAGE_SITE_BRANCH set to the source branch (default latest). Smoke test both EN/PL, desktop/mobile, category-filtered and global search, image language/theme switching and detail pages:

    CHROMIUM=/path/to/chromium python website/tests/catalogue-browser.py website/dist --version <package-version>

The CI Project page performs these checks before deployment. An already published site remains intact if a check fails.

## Initial DEV validation (1.0.8-dev)

Exact runtime revision 7b4ebb226bf7f9443fdf02e2980c3f4987124fd3: 177 standard widgets, 27 with a real expanded/list view, 816 native images (EN/PL, dark/light). Frigate originally needed an extra fixture response; affected images were discarded and recaptured. All preferred images passed checksum and localized variant verification. Website rendered 372 pages; the EN/PL desktop/mobile catalogue tests, existing feature-image tests and documentation-driven search test passed. This was the baseline before the 139 extended views were integrated on 2 January. No live service was queried.

## Homepage comparison

The comparison page and individual widget pages use the complete EN/PL × dark/light variants from the pinned Homepage 2.11.0 fixture gallery. Images are checked against the capture index; a partial set fails the build, and apps without a native upstream counterpart (such as HBM) have no fabricated comparison. The table counts the actual documented current catalogue and supported extended views.

## Integrated DEV validation (1.0.8-dev)

2 January 2027: runtime `8068aa46ecb5b1677e2bc4eec141a512e3638793` (published image revision `a6ae0e0aebd7d14ee7863cfd67513eaab6dbafa5` differs only in two blank lines in the older capture harness). 177 standard and 166 extended/list widgets, four language/theme variants each: 1372 verified native WebP files. All 18 resumable shards completed with no missing fixture routes or browser errors; the manifest checked file hashes, icons, source and supported views. The pinned Homepage 2.11.0 comparison has 153 complete upstream pairs (612 upstream images), excluding unsupported counterparts. Local site build produced 376 pages, all six Node tests passed, and real Chromium passed EN/PL × 1440/1024/390. No production service was queried. The product site continues to use the configured source branch (default latest).
