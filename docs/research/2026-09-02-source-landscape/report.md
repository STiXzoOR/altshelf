# AltStore source landscape — research report

Date: 2026-09-02 (revised the same evening to fold in awesome-altstore and ipasearch.xyz as primary inputs). All URLs below were fetched today unless marked UNVERIFIED. Raw fetch results (headers, bodies, parsed statistics) and the analysis script are kept outside this repository; the feed bodies become the parser fixture corpus of the AltShelf repository.

Legend for the table at the end: **PAL** = every app carries `marketplaceID` (only AltStore PAL can install it); **Classic** = no `marketplaceID` (AltStore Classic / SideStore / LiveContainer style .ipa feed). The two families are mutually exclusive in the clients: PAL throws `marketplaceRequired` on Classic feeds and Classic/SideStore throw `marketplaceNotSupported` on PAL feeds (`FetchSourceOperation.swift` lines 260-262 in the `marketplace` branch; SideStore lines 229-231).

---

## 1. Official recommended-source lists

### AltStore Classic (2.x)

AltStore Classic and AltStore PAL are built from the **same `marketplace` branch** of `altstoreio/AltStore` (24 files gated by `#if MARKETPLACE`; last merge `v2.3.3` on 2026-07-14). The `develop` branch is stale (last commit 2023-09-21, AltStore 1.7 era) and must not be used as a reference for what the apps parse today. Current shipping versions per faq.altstore.io release notes: Classic 2.2, PAL 2.3.2. SideStore latest release 0.6.3 (2026-05-05), `develop` active daily.

| Item | Value |
|---|---|
| JSON URL | `https://cdn.altstore.io/file/altstore/altstore/sources.json` (staging: `https://f000.backblazeb2.com/file/altstore-staging/altstore/sources.json`) |
| Code | `AltStore/Operations/UpdateKnownSourcesOperation.swift` (`#else` branch of `#if MARKETPLACE`) |
| Shape | `{"version":1, "trusted":[KnownSource], "blocked":[KnownSource]?}` where `KnownSource = {identifier: String, sourceURL?: URL, bundleIDs?: [String]}` |
| Count now | 8 trusted, 0 blocked. Three entries are AltStore's own source under old and new identifier schemes with no `sourceURL` (`io.altstore.example`, `com.rileytestut.AltStore`, `apps.altstore.io`). Five external: OatmealDome, UTM, Flyinghead (Flycast), Provenance, crystall1ne.dev (PojavLauncher). All 5 reachable, all Classic format, 10 apps total. |
| Headers | `access-control-allow-origin: *`, `cache-control: public, max-age=3600`, Cloudflare in front of Backblaze B2, `Last-Modified` = today (regenerated at least daily; the value was stable across repeated fetches, so it is a real file, not a dynamic response). |
| Docs | https://faq.altstore.io/altstore-classic/trusted-sources (lists the same five with `altstore://source?url=` links). "Trusted Sources are sources that have been reviewed to make sure they meet our safety standards." |

In the app these appear as **"Recommended Sources"** in the Add Source sheet (`UserDefaults.recommendedSources`). The `blocked` list, if ever populated, causes the app to remove/ban the source (`LaunchViewController.swift`).

### AltStore PAL (2.x, EU/Japan/Brazil)

Two lists plus a web directory.

**(a) Trusted list**

| Item | Value |
|---|---|
| JSON URL | `https://cdn.altstore.io/file/altstore/altstore/marketplace-sources.json` |
| Shape | same `{"version","trusted","blocked"}` as Classic |
| Count now | **54 trusted**, 0 blocked. Identifiers are *normalised URLs* (see §3 "identifier"): lowercase host+path, no scheme, no `www.`, no trailing slash. Only 15 entries carry an explicit `sourceURL`; the other 39 must be reconstructed as `https://<identifier>`. |
| Reachability | 40 of 54 return valid JSON today (all 40 are PAL format, 73 apps). 14 are dead: DNS gone (`peopledrop.app`, `altstore.nuumi.io`, `mobile.flio.xyz`), TLS broken (`apps.renker.it`, `sweety-of-territory.mindtech.by`), 404 (`kishta.io`, `ejssoft.pt`, `freedomstore.io`, `bringyour.com`, youvataque raw), timeout (`iosappstore.litviva.com`), trailing-comma JSON (`apps.v0.si`, ChuteSpyro), HTML (`high-society.app`). |
| Notable | Contains adult-content sources (`hottubapp.io/altstore/pal`, `staging.hottubapp.io/altstore/pal`, `ios.porntotal.com/index.json`, `high-society.app/source.json`) **none of which set `nsfw`**. Also contains `f000.backblazeb2.com/file/rileytestut/sources/altstore-classic.json`, a 1-app PAL source named "AltStore Classic" (AltStore Classic distributed through PAL). |

**(b) Recommended collections** (new in PAL 2.3, code dated 2026-01-09)

| Item | Value |
|---|---|
| JSON URL | `https://cdn.altstore.io/file/altstore/altstore/recommended-sources.json` |
| Code | `AltStore/Operations/FetchSourceCollectionsOperation.swift` (marketplace branch only) |
| Shape | `{"version":1,"collections":[{"emoji":"🌟","tintColor":"#D9EEFF","title":{"base":..,"en":..,"ja":..,"pt-BR":..},"description":{...same...},"sources":[{"url":"https://..."}]}]}`. Title/description are *localised dictionaries* decoded with `decodeLocalizedValue`. |
| Count now | 5 collections: 🌟 Popular (7), 🐙 FOSSY Things (12), 💎 Indie Gems (6), 🌐 Fediverse Favorites (6), 🇪🇺 European Devs (9) = 40 references, **24 unique source URLs**, 22 reachable. A source may sit in several collections (Cizzuk is in 3). |

**(c) Web directory: explore.alt.store**

`https://explore.alt.store/directory` is **a Mastodon instance** (`version: 4.6.5+altstore`, fork at github.com/altstoreio/mastodon), not a custom site. Every federated source is a Mastodon account whose profile fields are `Source URL` and `Website`; app releases are posted as statuses (774 statuses, 80 users, 25 monthly-active). It is therefore machine-readable through the standard Mastodon API:

```
GET https://explore.alt.store/api/v1/directory?limit=80&offset=0&order=new&local=true
GET https://explore.alt.store/api/v2/instance
```

Today: 76 accounts in the directory, 68 with a `Source URL` field, 58 of those reachable+valid (57 PAL, 1 Classic: `stikdebug.xyz/apps.json` is 404 while `stikdebug.xyz/index.json` works). Developers opt in by adding `fediUsername` to the source and calling `POST https://api.altstore.io/federate {"source": URL}` (faq.altstore.io/developers/rest-api). The FAQ says the directory shows "your apps and updates automatically". The `directory.json` route returns 406, and there is no separate JSON list; use the API above.

### SideStore

| Item | Value |
|---|---|
| Live JSON URL | `https://sidestore.io/default-sources` (301 → `/default-sources/`), `application/json`, `access-control-allow-origin: *`, `cache-control: max-age=600`, `Last-Modified: 2026-08-09` |
| Repo copy | `trustedapps.json` at the root of `SideStore/SideStore` (`develop`), keys `version`, `trusted`, `sources` — same 20 entries |
| Code | `SideStore/Core/Operations/StandaloneOperations/UpdateKnownSourcesOperation.swift` decodes `{"version", "default":[KnownSource], "blocked":[KnownSource]}` (note the key is `default`, not `trusted`); the live file also has a `sources` array (legacy). |
| Shape | `KnownSource` identical to AltStore's (`identifier`, `sourceURL?`, `bundleIDs?`) |
| Count now | 20 entries (19 URLs + `io.sidestore.example`). 15 of 19 valid today. Broken: MeloNX (`git.ryujinx.app` raw returns an HTML page), Yattee (404), Countdown and thatstel.la (**trailing commas**; SideStore still accepts them, see §3). |
| Docs | https://docs.sidestore.io/docs/advanced/app-sources lists four "recommended" sources (Community Source, `https://apps.altstore.io`, LiveContainer, DolphiniOS) and the `sidestore://source?url=` deep link. The LiveContainer URL in the docs (`.../refs/heads/main/apps.json`) is 404; the working one is `https://github.com/LiveContainer/LiveContainer/releases/download/1.0/apps.json`. |
| Web directory | none. `https://sidestore.io/sources` is 404. Submissions go through issues/PRs on `github.com/SideStore/Community-Source`. |

SideStore is the only client whose `Source` model still decodes a top-level `identifier` (as `groupID`) and a top-level `version`; it also has SideStore-only app keys `platform`, `platformURLs`, `releaseChannels` (none seen in any feed today).

---

## 2. Community lists and aggregators

| List | URL | Machine-readable? | Sources listed | Maintained | Licence |
|---|---|---|---|---|---|
| awesome-altstore (victordedomenico) | https://github.com/victordedomenico/awesome-altstore | **No machine-readable file** (README only; but every entry has the regular form `- [host/path](url) — **Name** : description`, so a 1-line regex extracts it) | 48 named entries (about 80 URLs in total incl. 6 bit.ly shortlinks and non-source links such as reddit, explore.alt.store, lao.sb). **All 48 harvested into the table**; only `wuxu1.github.io` (a website, not a feed) was skipped. 6 of the 48 are ++/cracked libraries per its own descriptions. | pushed 2026-02-19, 88 stars | **no licence file** |
| luh-99/SideStoreAndAltStore-Sources | https://github.com/luh-99/SideStoreAndAltStore-Sources | Partly: README + one folder per source holding a *copied snapshot* of the source JSON | 10 | pushed 2026-07-25 | MIT |
| altsource-viewer (therealFoxster) | https://github.com/therealFoxster/altsource-viewer, live at https://therealfoxster.github.io/altsource-viewer/ | Yes: `common/assets/json/sources.json` is a 9-URL array used as the "featured" row | 9 | pushed 2026-03-09, 75 stars | MIT |
| SideStore Community Source | https://community-apps.sidestore.io/sidecommunity.json (repo github.com/SideStore/Community-Source) | It *is* a source (23 apps), rebuilt hourly by GitHub Action from upstream GitHub releases | 23 apps, moderated | pushed 2026-07-02 | MIT |
| Quark Sources (quarksources.github.io) | https://quarksources.github.io/quantumsource.json, `quantumsource++.json`, `altstore-complete.json`, `/dist/*.min.json` | Aggregator feeds (merged upstream sources via AltSourceParser); `update.py` lists the upstream URLs | Quantum 38 apps / 431 KB, Quantum++ 35, AltStore Complete 8 | **Archived**: README says "moved to archive only", the Action is disabled; files last modified 2026-01-16; newest version date 2025-12-30 | MIT |
| WuXu's Library / ++ | https://wuxu1.github.io/wuxu-complete.json and `wuxu-complete-plus.json` | Aggregator feeds (20 / 13 apps) | — | last modified 2026-08-09 | UNVERIFIED |
| altsource.by.lao.sb | https://altsource.by.lao.sb/ ("AltSource - Source editor for AltStore"), `/browse/?source=` viewer | Paste-a-URL editor/viewer; no directory found | — | linked from SideStore Community-Source README | UNVERIFIED |
| alteditor.app | https://alteditor.app | Page title "AltEditor"; appears as the sole allowed CORS origin on two feeds (`altstore.tfourj.com`, `altstore.getnickel.site`), so it is a browser-side source editor | — | UNVERIFIED (JS-rendered, not fetchable here) | UNVERIFIED |
| onejailbreak.com "Best 22 AltStore Sources" | https://onejailbreak.com/blog/altstore-sources/ | No | 31 named, **12 dead or fabricated** (`esign.app/altstore.json`, `itweaked.app`, `beta.altstore.io`, `tweakra1n.app`, `sidestore.io/community.json`, `lpro.max`, `appdb.to/altstore.json`, `repo.apptesters.org`, `repo.starfiles.co`, 9ani, swaggyP entry is stale) | updated 2026-07-11 | n/a |
| zeejb.com "Top 30 AltStore Sources 2026" | https://zeejb.com/altstore-sources/ | No | same list as onejailbreak (copy) | 2026 | n/a |
| iDevice Central | https://idevicecentral.com/repos/top-10-altstore-sources-and-repos-to-add-in-2023/ | No | 11 | 2025-02-15 | n/a |
| senumy.com | https://senumy.com/altstore-and-sidestore-sources/ | UNVERIFIED (403 to fetch) | — | — | — |
| GitHub topics | `topic:altstore-source` 20 repos, `topic:altstore` 76, `topic:sidestore` 41, `topic:altsource` 7. A code search for JSON files containing `bundleIdentifier`+`localizedDescription`+`downloadURL`+`iconURL` returns 1,078 files (upper bound, includes forks/snapshots/templates). | via `gh api search` | — | — | — |
| Reddit r/AltStore, r/sideloaded | linked from awesome-altstore | UNVERIFIED (not fetched) | — | — | — |
| **ipasearch.xyz** | https://ipasearch.xyz/ and https://ipasearch.xyz/sources.html | **Yes**: `/api/sources` (212 sources with status, app count, trust tier, PAL flag), `/search-index-{0,1,2}.json` (full app index, 29,008 entries, ~11 MB per chunk), `/api/source?url=` (server-side feed proxy). All require a browser User-Agent (Cloudflare 403 otherwise). | 212 listed, 160 online, 52 failed (as of 2026-09-02T04:06Z) | rebuilt nightly; sitemap lastmod 2025-12-23 | none stated; not open source (see subsection) |


### ipasearch.xyz (closest prior art)

**What it is.** "IPA Search | 100+ AltStore & SideStore Sources": a static single-page site on Vercel (`app.js`, Vercel Insights, Google AdSense slots, a Redis-backed slug lookup per code comments) that aggregates AltStore-format feeds plus GitHub Releases pages into one client-side search index. Footer: "This site aggregates public iOS app repositories. We do not host any files." The only attribution is a buymeacoffee.com/suyashbhawsar link (operator identity UNVERIFIED). **Not open source**: no repository link on the site, the three GitHub repos named "IPASearch" are unrelated 2016-2024 projects, and the author's public repos contain nothing related. blog.ipasearch.xyz returned 403 to my fetches (UNVERIFIED).

**What it claims vs what it holds.** Meta description: "Search 10,000+ iOS apps across 100+ AltStore & SideStore sources … updated daily". `/api/sources` on 2026-09-02T04:06Z: `totalSources` 212, `successful` 160, `failed` 52 (18 HTTP errors, 14 aborted, 11 unreachable, 8 invalid JSON, 1 expired certificate), `totalApps` 29,008. The median online source has 1 app; p90 is 35. The six mega-sources hold 26,792 of the 29,008 entries and **all six are cracked/tweaked-app libraries**:

| Source | ipasearch count | What it is (from my own fetch today) |
|---|---|---|
| AppTesters IPA Repo `https://repository.apptesters.org` | 8,844 | 8,857 entries but only 784 unique bundle IDs; every `developerName` empty; 8.7 MB feed; cracked App Store apps (Duolingo, SimplyPiano, FitnessAI …). Tagged **community** by ipasearch. |
| TTJB IPA Repo `https://ipa.thuthuatjb.com/repo` | 8,731 | Vietnamese jailbreak/IPA site; the URL returns an HTML page today, so the content is UNVERIFIED; treat as piracy. |
| Kho ứng dụng UCerts `https://repo.ucerts.io` | 4,148 | Vietnamese certificate/IPA store; HTTP 502 today, UNVERIFIED; treat as piracy. |
| Neoncat-OG IPA Library (GitHub raw `apps_esign.json`) | 1,988 | 1,988 entries / 286 unique bundle IDs; ESign-style library of tweaks and cracked apps (Procreate, Watusi, SpotC++, EeveeSpotify). |
| Ittz_A7aa VIP `https://ittza7aa.com/repo.json` | 1,794 | 1,794 / 342 unique; "Netflix Free", "YouTube++", "Instagram++", GTA, Minecraft, "Alight Motion Pro". |
| Sidelix App Store `https://apps.nabzclan.vip/repos/altstore.php` | 1,287 | 1,289 / 1,059 unique; most names carry "(Hacked)" or "(Mod menu)". |

The next tier (swaggyP36000 623, MySign 252, CyPwn 209 + 127, OwO 150, Omni 116, Alan's Gigantic Repo 113, Riftys 44) is the same genre. ipasearch also indexes two Wayback Machine snapshots as live sources (`web.archive.org/.../appybois.com`, `.../repo.realmzer.xyz`) and 29 GitHub `/releases` pages that it converts into pseudo-sources (rosiecord, Feather, LiveContainer, Delta, BTLoader …), which is why some of its "sources" have no AltStore JSON at all.

**App count once piracy is excluded.** Applying my piracy/tweak list (28 feeds, see table) to ipasearch's own numbers leaves **398 apps across 132 of its 160 online sources**. My own fetch of the same URLs gives 375 app entries and **250 unique bundle IDs** across 142 clean feeds. In other words 98.6 % of the "29,008 apps" headline is cracked-app inventory; the legitimate sideloading catalogue in the whole ecosystem is a few hundred apps.

**Trust scheme.** Each source has a server-assigned `trust` string (criteria not published): `official` = level 1, "Verified by AltStore/SideStore teams" (10 sources: apps.altstore.io, marketplace.altstore.io, OatmealDome, UTM, Flyinghead, Provenance, crystall1ne.dev, SideStore Team Picks, SideStore Official, SideStore Connect); `developer` = level 2, "Direct from original app developers" (91); `community` = level 3, "Well-known, actively maintained community sources" (16, including AppTesters, Quantum, WuXu's Library++, YTLitePlus, BHTwitter, SpotC++); `null` = rendered as **Unverified** (95). Search results get a relevance boost of 15/10/5 by tier, the home page has trust check-boxes, the sources page a trust drop-down. A separate `pal` boolean (46 sources, 37 online) adds a "PAL — Available via AltStore PAL (EU)" badge. The tier is per source, not per app.

**NSFW handling: none.** No `nsfw` field exists in the index or the code, there is no filter or blur, and adult sources are indexed unlabelled (Hot Tub Classic + beta, EhPanda, OwO's JavDB). Its own trending endpoint shows "porn" (21) and "adult" (9) among this week's top-10 queries. Piracy handling: none either; cracked libraries are indexed and some are labelled `community`.

**Presentation.** Home: search box, filters (type, trust, PAL, size, date), trending queries. Result cards: icon, name, keyword-detected type badge (tweaked / emulator / …), developer, version · date · size, description, bundle ID, source name + trust + PAL badges, a **Download** button that opens the raw `downloadURL` (.ipa or ADP path) in a new tab, and **Copy Source** which copies the feed URL to the clipboard. A modal repeats this. **There are no `altstore://`, `altstore-pal://` or `sidestore://` install links anywhere**, and no "available in N sources" grouping: the same bundle ID appears once per source (chunk 0 has 10,000 entries but 1,180 unique bundle IDs from 20 sources). Per-app pages `/app/<slug>` are linked from cards but `/app/utm` returned 404. Sources page: a flat list of cards (icon, name, app count, trust/PAL badge, URL, online dot) that expand in place and load the source's apps through `/api/source?url=`; no per-source permalink, categories or search.

**Endpoints (browser User-Agent required):** `GET /api/sources`; `GET /api/source?url=<feed>` → `{success, name, iconURL, apps[]}`; `GET /search-index.json` → `{total, chunks}` then `/search-index-N.json` (arrays of raw app objects with `_source: {name, url, trust:{tier, level, label, description}, pal}`); `GET /api/trending?period=week&limit=10`; `POST /api/track`; `/api/suggest` (repo submissions). `/api/search`, `/api/apps`, `/api/stats` do not exist (they fall through to the SPA). robots.txt carries Cloudflare's `Content-Signal: search=yes, ai-train=no, use=reference`.

**Deduplicated collection:** 287 URLs were fetched across three passes (official lists, community lists and the federated directory, then the ipasearch seed; full table at the end). After collapsing mirrors and shortlinks (bit.ly ×6, tiny.one, pokemmo .eu/.com, Quantum min/non-min, inmystream www/non-www, Hot Tub staging, CyPwn mirror, Burrito old/new domain), that is roughly **265 distinct sources**, of which **182 URLs / 170 distinct feeds** returned valid JSON today.

**NSFW / piracy flags** (for policy): adult content = Hot Tub (PAL, PAL staging, Classic and Classic beta feeds), PornTotal, High Society (dead), EhPanda (E-Hentai client), JavDB inside OwO Source; "Ceylo's Apps Hub" is a FurAffinity client (borderline). None of them sets `nsfw`. Piracy/cracked/tweaked (the 28 feeds excluded from the "clean" counts) = the six ipasearch mega-sources above, swaggyP36000 (623, last updated 2023-12), CyPwn IPA Library + mirror + TrollStore library, Omni-Development (116), MySign (252), Alan's Gigantic Repo (113), Riftys (44), iDevPatcher, SamHub, WuXu's Library++, Quantum Source++, Quark Source Cracked, Panda App Ru++ (last updated 2020), Bitte ein Git, Dan's Workshop, driftywinds, Bunduuk's, RipeStore and The Resurrection Repo (delisted paid games), Celestial (redistributed Epic IPAs), plus dead ones (Qn_'s, Starfiles, App Testers alias, JackCracks). Tweak-only feeds (YTLitePlus mirrors, EeveeSpotify/SpotC, Enmity, rosiecord, Apollo, Foxster's) and jailbreak-tool feeds (Odyssey, Taurine, Burrito's, RandomSource, azu0609, unc0ver inside Quantum) are labelled but not counted as piracy. See the table column.

---

## 3. Format variance a parser must tolerate

Sources of truth: https://faq.altstore.io/developers/make-a-source.md (current schema) and the `CodingKeys` enums in the three clients (dumped from clones on 2026-09-02):

* **AltStore 2.x (`marketplace` branch) `Source`**: `name, sourceURL, subtitle, description, iconURL, headerURL, website, tintColor, patreonURL, apps, news, featuredApps, userInfo, localizedDescriptions, localizedSubtitles, _localizedDescriptions`. **No `identifier`, no `nsfw`, no `fediUsername`.** Identifier is computed: `Source.sourceID(from:) = sourceURL.normalized()` = host + non-default port + path with duplicate slashes collapsed, lowercased, trailing `/` removed, leading `www.` removed, no scheme/query/fragment. This is exactly the string used as `identifier` in `marketplace-sources.json`. Use the same function for dedup in the hub.
* **`StoreApp`**: `name, bundleIdentifier, marketplaceID, developerName, localizedDescription, iconURL, screenshots, tintColor, subtitle, appPermissions, size, beta, versions, patreon, category, _regions, localizedDescriptions, localizedSubtitles` + legacy `version, versionDescription, versionDate, downloadURL, screenshotURLs, _localizedDescriptions`.
* **`AppVersion`**: `version, buildVersion, marketingVersion, date, localizedDescription, downloadURL, assetURLs, size, sha256, minOSVersion, maxOSVersion, localizedDescriptions, providing`.
* **`AppPermission`**: `entitlements, privacy` + legacy `name, usageDescription`. **`NewsItem`**: `identifier, date, title, caption, tintColor, imageURL, url, appID, notify, localizedTitles, localizedCaptions`.
* **SideStore** additionally decodes source `identifier`, `version`; app `platform`, `platformURLs`, `releaseChannels`.
* **Lenient JSON**: AltStore 2.x and SideStore both set `decoder.allowsJSON5 = true` (`FetchSourceOperation.swift`). So trailing commas and comments are accepted by the apps and **the hub must use a JSON5-tolerant parser** or it will reject sources the apps accept (4 of 160 feeds today, two of them in SideStore's default list).

Observed variants, with counts over the 106 valid feeds / 1,334 app entries and concrete examples:

| Variant | Prevalence | Examples (feed URL) |
|---|---|---|
| Legacy app-level `version`/`versionDate`/`versionDescription`/`downloadURL`/`size` **without** `versions[]` | 1,065 apps carry legacy keys; ~30 feeds are legacy-only | `https://flyinghead.github.io/flycast-builds/altstore.json`, `https://theodyssey.dev/altstore/odysseysource.json`, `https://burritosoftware.github.io/altstore/channels/burritosource.json`, `https://ipa.cypwn.xyz/cypwn.json` (210 apps), `https://raw.githubusercontent.com/swaggyP36000/TrollStore-IPAs/main/apps_esign.json` (623 apps) |
| Both legacy keys **and** `versions[]` (for backwards compatibility; `versions[0]` wins in the apps) | 98 apps | `https://apps.altstore.io`, `https://altstore.oatmealdome.me`, `https://community-apps.sidestore.io/sidecommunity.json`, `https://github.com/LiveContainer/LiveContainer/releases/download/1.0/apps.json` |
| `versions[]` only (modern) | 367 apps | all PAL feeds, `https://alt.crystall1ne.dev`, `https://quarksources.github.io/quantumsource.json` |
| Legacy `permissions: [{type, usageDescription}]` | 21 apps in 6 feeds | `https://apps.altstore.io` (has both `permissions` and `appPermissions`), `https://community-apps.sidestore.io/sidecommunity.json`, `https://raw.githubusercontent.com/vizunchik/AltStoreRus/master/apps.json`, `https://xitrix.github.io/iTorrent/AltStoreEU.json` |
| `appPermissions: {entitlements:[…], privacy:{…}}` | 202 apps | every PAL feed, `https://provenance-emu.com/apps.json`, `https://alt.crystall1ne.dev` |
| Legacy `screenshotURLs: [string]` | 481 apps | `https://alt.getutm.app`, `https://altstore.oatmealdome.me`, `https://quarksources.github.io/quantumsource.json`; `https://apps.altstore.io` ships **both** `screenshotURLs` and `screenshots` |
| `screenshots` as array of strings | 60 feeds | most PAL feeds, e.g. `https://dl.strem.io/apple/altstore/source.json` |
| `screenshots` as array of `{imageURL,width,height}` objects | 20 feeds | `https://content-download-egs.distro.on.epicgames.com/iOS/altstore/source.json`, `https://ios-repo.geode-sdk.org/altsource/main.json` |
| `screenshots` mixed strings + objects in one array | 3 feeds | `https://apps.altstore.io`, `https://marketplace.altstore.io` |
| `screenshots` as `{iphone:[…], ipad:[…]}` dict | 31 feeds | `https://apps.altstore.io`, `https://stikdebug.xyz/index.json`, `https://apps.manicemu.site/altstore`, `https://pal.getutm.app/config.json`, `https://altstore.framasoft.org/source.json` |
| `screenshots: []` empty | 1 | `https://weztling.se/altstore.json` |
| `tintColor` without `#` | 444 apps vs 217 with `#`; 9 sources without `#` | `https://apps.altstore.io` (`"018084"`), `https://provenance-emu.com/apps.json`, source-level `https://ipa.cypwn.xyz/cypwn.json`, `https://xitrix.github.io/iTorrent/AltStoreEU.json`. Docs explicitly allow both; the apps' `UIColor(hexString:)` accepts both. |
| `beta: true` | 171 apps | `https://apps.altstore.io`, `https://altstore.oatmealdome.me`, Omni (80 of 116 apps flagged beta) |
| `patreon: {…}` on an app | 13 apps | `https://apps.altstore.io`, `https://marketplace.altstore.io`, `https://raw.githubusercontent.com/Michael-128/qBitControl-releases/main/source.json`, `https://xitrix.github.io/iTorrent/AltStoreEU.json` |
| `patreonURL` at source level | 11 feeds | as above |
| `sourceURL` at source level | only 15 of 106 feeds | `https://provenance-emu.com/apps.json`, `https://community-apps.sidestore.io/sidecommunity.json`, `https://theodyssey.dev/altstore/odysseysource.json` |
| `identifier` at source level | 45 of 106 (absent from most PAL feeds) | present: `https://apps.altstore.io` (`com.rileytestut.AltStore`); absent: `https://marketplace.altstore.io`, `https://altstore.framasoft.org/source.json` |
| `marketplaceID` (PAL) | 107 apps in 70 feeds; **no mixed feeds** | `https://marketplace.altstore.io` (`"6478868316"`, a **string**; the app comment says "we used String in 2.0rc and now we're stuck with it"), Epic sends it as a **number** (`6483539426`). Accept both. |
| PAL `downloadURL` = ADP `manifest.json` | 146 versions | `https://altstore.framasoft.org/source.json`, `https://loopsusercontent.com/apps/ios/alt/repo-source.json` |
| PAL `downloadURL` = ADP directory (trailing `/`) | 255 versions | Epic (`https://content-download-egs.distro.on.epicgames.com/iOS/Org/o-…/`), `https://cdn.squadblast.com/market/marketplace.json`, `https://get.furaffinity.app/altstore` |
| PAL `downloadURL` = opaque path, no extension | 362 versions | `https://marketplace.altstore.io` → `https://altstore.io/adps/altstore/2_3_3`, `https://pal.getutm.app/config.json` |
| `assetURLs: {manifest, signature}` (Patreon-hosted ADP) | 5 versions | `https://marketplace.altstore.io`, `https://partyknights.app/source` |
| `size` as string | Epic sends `"size": "2151346176"` (string); everyone else int | Epic feed |
| `date` formats | 1,408 ISO datetimes, 369 `YYYY-MM-DD`, 935 legacy `YYYY-MM-DD`, 11 malformed | Epic `2026-08-26T00:00:00.0000000Z` (7 fractional digits) and `2023-2-02T03:00:00-…` (unpadded month), Quantum `2025-6-25T00:00:00.…`, `https://skythor.io/ios_download/source.json` |
| Undocumented localisation keys | 20 apps / 4 sources | `localizedDescriptions`, `localizedSubtitles`, `localizedNames`, `_localizedDescriptions` (Epic), news `localizedTitles/localizedCaptions` — parsed by PAL (`decodeLocalizedValue`), not in the public docs. `https://marketplace.altstore.io`, `https://i.cizzuk.net/altstore/source.pal.json`, `https://alt.march.games` |
| Non-standard extra keys | — | source: `apiVersion`, `userinfo`, `version`, `lastchange`, `crypto`, `$schema`, `_comment`; app: `appID` (Quantum/SideStore community copy the bundle id here), `absoluteVersion`, `title/description/url` (Omni copies news fields into apps), `securityToken`; version: `maxOSVersion_0` (WuXu), `metadata`, `hash` (Hot Tub), `changes`, `beta` |
| Missing optional fields | 849 apps without `subtitle`; 27 sources without `tintColor`; 62 without `news`; no app without `iconURL` | — |
| Duplicate `bundleIdentifier` within one feed | CyPwn 15 dupes, swaggyP 52 dupes | the apps' Core Data merge keeps one; the hub must key on (source, bundleID, version) |
| News `appID` | 253 of 537 news items | `https://apps.altstore.io`, `https://provenance-emu.com/apps.json` |
| `featuredApps` | 73 of 106 feeds | — |
| `nsfw` key | 7 feeds, **all `false`**; the adult sources omit it | `https://altstore.tfourj.com`, `https://kodono.info/altstore/PALSource.json` |
| Invalid JSON: trailing commas (valid JSON5) | 4 feeds | `https://neoarz.github.io/Countdown-App/Countdown.json`, `https://alt.thatstel.la/`, `https://raw.githubusercontent.com/ChuteSpyro/ChutSpyroAltSources/refs/heads/main/ChutSpyroAltSource`, `https://apps.v0.si/ios/repo.json` |
| 200 OK but HTML body | 6 feeds | `https://git.ryujinx.app/melonx/emu/-/raw/XC-ios-ht/source.json` (GitLab sign-in page), `https://esign.app/altstore.json`, `https://high-society.app/source.json`, `https://repo.ethsign.fyi`, `https://appdb.to/altstore.json` |
| Wrong content type on valid JSON | 16 `text/plain` (GitHub raw), 2 `text/html` (`https://apps.manicemu.site/altstore`, `https://app.bmverse.bruu.eu`), 2 `application/octet-stream` (GitHub release asset, `https://alt.getutm.app`) | never trust `Content-Type`; sniff the body |
| No BOM seen | 0 of 160 | — |
| Redirects | 14 feeds | `https://apps.altstore.io` → `https://cdn.altstore.io/file/altstore/apps.json` (301); `https://marketplace.altstore.io` → `https://cdn.altstore.io/file/altstore/marketplace.json`; bit.ly → quarksources/wuxu; `github.com/.../raw/...` → `raw.githubusercontent.com`; GitHub release asset → signed `release-assets.githubusercontent.com/...?jwt=…` URL that **expires in ~1 h** (never cache the final URL); `https://alts.lao.sb` → `/source.json`; `https://pokemmo.eu/altstore/` → `pokemmo.com`; `https://sidestore.io/default-sources` → trailing slash |
| Huge feeds | max 435 KB (swaggyP, 623 apps), 431 KB (Quantum, 38 apps but long version histories), 243 KB (CyPwn), 173 KB (`marketplace.altstore.io`, 10 apps, localised text). Median feed is 5.5 KB. | — |
| Category values | documented set is lowercase; seen `Games`, `Entertainment`, `Social`, `Lifestyle` (capitalised), `dylib`, `music`, `news` | `https://ipa.cypwn.xyz/cypwn.json` |

---

## 4. Scale and operational facts

**Counts (today)**

| Metric | Value |
|---|---|
| Distinct source URLs collected | ~265 (287 fetched incl. mirrors and shortlinks; 212 of them come from ipasearch, 85 of which were already known) |
| Valid feeds | 182 URLs = 170 distinct feeds |
| PAL-format feeds / apps | 72 feeds / 109 apps (1–4 apps each; most have exactly one) |
| Classic-format feeds / app entries | 98 feeds / 16,590 entries, of which all but ~375 sit in the 28 piracy/tweak feeds |
| Unique bundle IDs across everything | 2,292; **250** after excluding the 28 piracy/tweak feeds (375 app entries across 142 feeds) |
| Bundle IDs present in more than one feed | 1,030 overall (dominated by cracked copies of Spotify 20, YouTube 18, Instagram 17, Twitter 16, Discord 13); **52** among clean feeds (science.xnu.undecimus 6, net.nerd.iNDS 4, org.ppsspp.ppsspp 4, com.google.ios.youtube 4, com.spotify.client 4, com.rileytestut.AltStore 3, com.utmapp.UTM 3, com.utmapp.UTM-SE 3) — this is the realistic "available in N sources" population |
| ipasearch's own numbers, same exclusion | 29,008 apps / 160 online → **398 apps across 132 sources** |
| Dead URLs among the 287 | 24 DNS/TLS/timeout, 34 HTTP 404, 3 HTTP 5xx, 1 HTTP 403, 35 HTML-with-200, 8 invalid JSON (trailing commas) |

**Sizes**: median 7.4 KB, p90 137 KB, max 8.7 MB (AppTesters); all 170 feeds together are 19.2 MB, the 142 clean feeds 3.2 MB. Server-side polling of the clean set every 30 min is trivial; the piracy mega-feeds are the only thing that makes the crawl heavy.

**CORS**: 113 of 170 valid feeds send `Access-Control-Allow-Origin` (almost all `*`, 2 only `https://alteditor.app`, 1 reflects the request origin); **57 do not** (including OatmealDome, crystall1ne, Framasoft, Stremio, Epic, LiveContainer's GitHub release asset, Hot Tub, most self-hosted PAL feeds). GitHub Pages/raw, `cdn.altstore.io`, `sidestore.io/default-sources` all send `*`. Conclusion: a purely client-side hub cannot fetch 40 % of feeds; a server-side fetcher/proxy is required (this is the same limitation altsource-viewer documents in its README).

**Caching headers**: 36 feeds send none; GitHub raw `max-age=300`; GitHub Pages `max-age=600`; `cdn.altstore.io/file/altstore/apps.json` sends `max-age=0, no-cache, no-store` (the official source disables caching); the CDN list files send `public, max-age=3600`. ETags are common on GitHub/Cloudflare hosts. Conditional GET is worth doing but cannot be relied on.

**Image hosting** (icons + screenshots across all feeds): `raw.githubusercontent.com` 662, `ipa.cypwn.xyz` 210, `cdn.omnidev.org` 115 (**unreachable today**), `i.imgur.com` 108, `user-images.githubusercontent.com` 19, `github.com` release assets 18 (served as `application/octet-stream`), `img.ipa4fun.com` 14, `is1-ssl.mzstatic.com` 13 (Apple's App Store CDN), `cdn.altstore.io` 8, `external-content.duckduckgo.com` 8 (a proxy), then a long tail of 83 hosts. Sample hotlink test with a foreign `Origin`/`Referer`: all 200 except `cdn.omnidev.org` (connection failure) and one PokeMMO icon (404); `ACAO: *` present on GitHub raw, imgur, mzstatic, `cdn.altstore.io`, `alt.getutm.app`, `loopsusercontent.com`, `i.cizzuk.net`; **absent** on `ipa.cypwn.xyz`, `img.ipa4fun.com`, `user-images.githubusercontent.com`, `static.appdb.to`, `alt.stux.me`, `cdn.oatmealdome.me`, GitHub release assets. Plain `<img>` hotlinking works everywhere that is up; canvas/`fetch` processing (blurhash, dominant colour, resizing in the browser) does not.

**Rate limits / hotlink policies**: GitHub's 2025-05-08 changelog states unauthenticated rate limits apply to "downloading files from raw.githubusercontent.com" (403/429 when exceeded; the exact raw limit is not published; REST anonymous limit is 60/h per IP). With 662 GitHub-hosted images plus ~35 GitHub-hosted feeds, an image proxy/cache is needed rather than hotlinking at scale. Imgur throttles "based on the requesting domain or IP" (Discourse meta thread, 2023) and is known to blacklist hotlinking sites; 108 images depend on it. Backblaze B2 behind Cloudflare (`cdn.altstore.io`) and Bunny (`b-cdn.net`), CloudFront, Netlify, Azure Blob all behaved normally. No Cloudflare R2 `r2.dev` hosts were seen.

**Change frequency**: newest version date per feed is <30 days old for 25 feeds, 30–90 days for 23, 90–365 days for 28, >1 year for 30. The three AltStore CDN list files all carried today's `Last-Modified`, SideStore's list 2026-08-09, Community Source rebuilds hourly (last change 2026-07-02), Quark aggregator frozen since 2026-01-16. explore.alt.store adds accounts continually (newest 2026-09-01).

---

## 5. Policy and licensing

* **AltStore stance on third-party sources**: fully allowed in both apps; the Sources FAQ says "just add the source from the developer's website". "Trusted Sources" (Classic) are "reviewed to make sure they meet our safety standards". Both apps implement a remote **`blocked`** list (empty today) that force-removes a source by identifier or URL.
* **PAL App Guidelines** (https://faq.altstore.io/developers/app-guidelines, updated 2025-04-10): apply to PAL only, "not AltStore Classic". Apps must comply with Apple's Notarization guidelines including content and business model, accurate metadata, legal everywhere offered, IP rights, no harm; "we reserve the right to block". Adult apps are evidently accepted on PAL (Hot Tub, PornTotal are in the trusted list). Developer terms at `https://altstore.io/developer-terms.html` — UNVERIFIED (not fetched).
* **`nsfw` flag** (make-a-source.md): "Signifies whether your source contains any apps with adult (NSFW) content. This value must be accurate if you've opted in for discovery." It is a *directory* signal for explore.alt.store. **No client parses it**: `nsfw` is absent from the `Source` CodingKeys in AltStore `marketplace`, AltStore `develop` and SideStore `develop`; grep across all three trees finds nothing. The Mastodon directory showed no NSFW badge either. So the hub cannot rely on it; only 7 of 106 feeds set it and the adult feeds don't.
* **Discovery contract**: `fediUsername` is "required for REST API discoverability"; federation via `POST api.altstore.io/federate`. AltStore staff curate the trusted list and the collections manually (no published criteria beyond the guidelines).
* **SideStore**: Community Source guidelines (repo README): no pornography/overly sexual/discriminatory content, no pirated or stolen apps, no copycats, required screenshots/icons, entitlements listed, md5 for direct downloads, virus scans, category required. SideStore docs impose nothing on third-party sources beyond the deep link and the "remove `marketplaceID`" note. SideStore has a `blocked` list mechanism too (empty).
* **Licences**: altsource-viewer **MIT**; luh-99 list **MIT**; SideStore Community-Source **MIT**; quarksources.github.io **MIT**; AltStore and SideStore apps **AGPL-3.0** (relevant if you port `URL.normalized()` or `UIColor(hexString:)` logic verbatim); awesome-altstore **no licence** (facts/URLs are reusable, the descriptions are not); AltStore trusted lists and explore.alt.store data carry no stated licence (UNVERIFIED).

---

## 6. Prior art for the UX

* **AltStore app (Classic 2.2 / PAL 2.3)**: tabs Browse, Sources, My Apps, News (+ Featured on PAL). Browse merges *all added sources* into one list with search and source filter; each app row shows icon, name, subtitle, tint-coloured Get button and a source badge. App detail: header with tint, screenshots (iPhone/iPad variants), description, permissions (entitlements + privacy strings), version history, developer, news for that app (`appID`). Sources tab: list of added sources with icon/header/tint; "+" opens Add Source with a URL field, **Recommended Sources** (the CDN `trusted` list) and, on PAL 2.3, **collections** (emoji + tint card per collection from `recommended-sources.json`). Each source page shows featured apps (`featuredApps`), all apps, news, website/Patreon links. Share sheet produces `https://altstore.io/source/<host><path>` for a source, `...?app=<bundleID>` for an app and `...?app=<bundleID>&version=<v>` for a version (`Source.swift:293`, `StoreApp.swift:660`, `AppVersion.swift:191`, marketplace branch).
* **Deep links (verified in Info.plist + AppDelegate)**: Classic `altstore://source?url=<encoded URL>`; PAL registers both `altstore` and `altstore-pal` schemes, so `altstore-pal://source?url=` is the PAL-specific form (used on altstore.io); SideStore `sidestore://source?url=` (docs.sidestore.io; scheme `sidestore`). The query key is matched case-insensitively (`url`). The docs' badge page also documents `https://altstore.io/source/<host>/<path>.json[?app=…[&version=…]]`. In practice `https://altstore.io/source/...` 301s to `https://api.altstore.io/source/...`, which renders an HTML landing page (title = app or source name) whose button is `altstore-pal://source?url=…` — even for a Classic-only source such as `alt.getutm.app`. `https://altstore.io/source?url=` (query form) returns 404, and no `apple-app-site-association` is served at `altstore.io/.well-known/` (404), so true universal-link interception is UNVERIFIED.
* **explore.alt.store (PAL web)**: a Mastodon profile directory: grid of source accounts (avatar, display name, bio, follower counts, "newest/most active" ordering); each account's profile lists `Source URL`/`Website` fields and posts one status per app release with screenshots. There is no category browsing, no cross-source app search, no NSFW gating on the page itself (Mastodon's own sensitive-media flag is not used by the source metadata).
* **SideStore**: same UI lineage as AltStore 1.x/2.x (Browse/Sources/My Apps/News); Add Source sheet shows the `default` list from `sidestore.io/default-sources`. No web catalogue.
* **altsource-viewer**: single-page vanilla JS. Home: URL input, a "featured" row (9 hard-coded feeds), "recents" from localStorage. Source view (`view/`): source header with tint/icon/header image, featured apps, news, "all apps" page. App view: screenshots, description, permission list resolved through bundled `entitlements.json`/`privacy.json`/`legacy-permissions.json` dictionaries, version history page, "Get" buttons that build `altstore://source?url=` and `sidestore://source?url=` links. One source at a time; no aggregation, no "available in N sources", no server (hence its CORS caveat).
* **altsource.by.lao.sb/browse/**: same idea (paste URL, browse one source), plus an editor; used by SideStore's README as the "view IPAs" link.
* **Aggregator feeds** (Quantum Source, AltStore Complete, WuXu, Burrito): the community's historical answer to "many sources" was to *merge upstream feeds into one giant source* (AltSourceParser every 30 min). That model is now archived and its feeds are stale, which is the gap a hub fills.
* **ipasearch.xyz** (see §2): the only existing cross-source search. Client-side search over a nightly prebuilt index, trust/PAL badges per source, type badges per app, raw Download + Copy-Source buttons, expandable source cards. It has no install deep links, no per-source or per-app permalinks that work, no NSFW handling, no dedup across sources, and its catalogue is 98.6 % cracked apps.
* Nobody today offers cross-source search, "available in N sources", per-source pages **and** deep links to all three clients in one place.

---

## Table: every source URL collected

Columns: name (from the feed when reachable), URL, origin list(s), app count, PAL/Classic, NSFW/piracy flag, notes (HTTP status; JSON status; size; CORS; format flags; redirect). Origin keys: `alt-classic-trusted` = cdn sources.json; `alt-pal-trusted` = marketplace-sources.json; `alt-pal-collections` = recommended-sources.json; `explore` = explore.alt.store directory; `sidestore-default` = sidestore.io/default-sources; `sidestore-docs`; `altstore.io` = homepage links; `awesome` = awesome-altstore; `luh-99`; `altsource-viewer`; `onejailbreak`/`zeejb`/`idevicecentral` = blog lists; `ipasearch[tier]` = listed by ipasearch.xyz with its trust tier (`-` = unverified). Notes carry ipasearch's own app count and online/failed status where the URL is in its list.

| # | Name | URL | Origin list(s) | Apps | PAL/Classic | NSFW / piracy | Notes |
|---|---|---|---|---|---|---|---|
| 1 | AppTesters IPA Repo | `https://repository.apptesters.org` | ipasearch[community] | 8857 | Classic | PIRACY (cracked App Store apps; mega-source) | 8863.9 KB; CORS; legacy-only; extra:META,ipawebsite; dup-bundles:545; ctype:text/html; latest:2026-09-02; ipasearch:8844 apps, online |
| 2 | Neoncat-OG IPA Library | `https://raw.githubusercontent.com/Neoncat-OG/TrollStore-IPAs/main/apps_esign.json` | ipasearch[-] | 1988 | Classic | PIRACY/tweaks (mega-source) | 1451.1 KB; CORS; legacy-only; dup-bundles:194; ctype:text/plain; latest:2026-04-11; ipasearch:1988 apps, online |
| 3 | 𝘐𝘵𝘵𝘻_𝐀7𝐚𝐚 VIP | `https://ittza7aa.com/repo.json` | ipasearch[-] | 1794 | Classic | PIRACY (mega-source) | 1368.2 KB; no-CORS; legacy-only; extra:META; dup-bundles:222; latest:2025-07-02; ipasearch:1794 apps, online |
| 4 | Sidelix App Store | `https://apps.nabzclan.vip/repos/altstore.php` | ipasearch[-] | 1289 | Classic | PIRACY ("(Hacked)"; mega-source) | 1888.5 KB; CORS; legacy-only; extra:META,apiVersion,ipawebsite; dup-bundles:186; latest:2026-09-02; ipasearch:1287 apps, online |
| 5 | swaggyP36000 IPA Library | `https://raw.githubusercontent.com/swaggyP36000/TrollStore-IPAs/main/apps_esign.json` | ipasearch[-], onejailbreak, zeejb | 623 | Classic | PIRACY/tweaks | 435.4 KB; CORS; legacy-only; dup-bundles:52; ctype:text/plain; latest:2023-12-27; ipasearch:623 apps, online |
| 6 | Realmzer iOS Repository | `https://web.archive.org/web/20250310010244if_/https://repo.realmzer.xyz/` | ipasearch[-] | 349 | Classic | jailbreak tools (Wayback snapshot) | 505.0 KB; no-CORS; legacy+versions; tint-no#; beta; odd-dates; latest:2025-03-09; ipasearch:0 apps, failed: The operation was aborted. |
| 7 | MySign IPA's | `https://raw.githubusercontent.com/Gliddd4/gliddd4-repo/refs/heads/main/app.json` | ipasearch[-] | 252 | Classic | jailbreak/TrollStore tools + tweaks | 139.8 KB; CORS; legacy-only; tint-no#; ctype:text/plain; latest:None; ipasearch:252 apps, online |
| 8 | CyPwn IPA Library | `https://ipa.cypwn.xyz/cypwn.json` | awesome, ipasearch[-], luh-99, zeejb | 210 | Classic | PIRACY/tweaks (+1 app described "NSFW") | 242.8 KB; no-CORS; legacy-only; screenshotURLs; tint-no#; extra:crypto; dup-bundles:15; latest:2026-08-28; ipasearch:209 apps, online |
| 9 | CyPwn IPA Library | `https://gablilli.github.io/somereposblocked/cypwn.json` | ipasearch[-] | 209 | Classic | PIRACY/tweaks (CyPwn mirror) | 241.7 KB; CORS; legacy-only; screenshotURLs; tint-no#; extra:crypto; dup-bundles:15; latest:2026-07-23; ipasearch:0 apps, failed: The operation was aborted.; redirect→repos.gabrx.eu.org |
| 10 | OwO Source | `https://repo.owo.network/` | ipasearch[-] | 150 | Classic | mixed; includes JavDB (adult) | 144.3 KB; CORS; legacy-only; extra:META,sourceicon; dup-bundles:13; ctype:text/html; latest:2026-08-30; ipasearch:150 apps, online |
| 11 | CyPwn Trollstore Library | `https://ipa.cypwn.xyz/cypwn_ts.json` | ipasearch[-] | 127 | Classic | tweaks/cracked TrollStore tools | 144.1 KB; no-CORS; legacy-only; screenshotURLs; tint-no#; extra:crypto; dup-bundles:7; latest:2026-03-17; ipasearch:127 apps, online |
| 12 | Omni-Development IPA Repo | `https://raw.githubusercontent.com/Omni-Development/The-Omni-Repository/refs/heads/main/app-repo.json` | ipasearch[-], luh-99 | 116 | Classic | PIRACY/tweaks | 108.0 KB; CORS; legacy+versions; tint-no#; beta; ctype:text/plain; latest:2024-11-17; ipasearch:116 apps, online |
| 13 | Alan's Gigantic Repo (AltStore) | `https://fastsign.dev/repo.lite.altstore.json` | ipasearch[-] | 113 | Classic | PIRACY (cracked) | 129.3 KB; no-CORS; screens-dict; latest:2026-09-02; ipasearch:113 apps, online |
| 14 | Riftys Repo | `https://raw.githubusercontent.com/notrifty1/riftysrepo/refs/heads/main/reposource.json` | ipasearch[-] | 44 | Classic | PIRACY (cracked games) | 27.8 KB; CORS; legacy-only; dup-bundles:5; ctype:text/plain; latest:2025-03-03; ipasearch:44 apps, online |
| 15 | Quantum Source | `https://quarksources.github.io/quantumsource.json` | awesome, ipasearch[community] | 38 | Classic | aggregator incl. unc0ver (archived) | 431.1 KB; CORS; screenshotURLs; tint-no#; beta; odd-dates; extra:apiVersion,userinfo; latest:2025-12-30; ipasearch:38 apps, online |
| 16 | Quantum Source | `https://bit.ly/Quantumsource` | awesome | 38 | Classic | aggregator (archived) | 431.1 KB; CORS; screenshotURLs; tint-no#; beta; odd-dates; extra:apiVersion,userinfo; latest:2025-12-30; redirect→quarksources.github.io |
| 17 | Quantum Source | `https://quarksources.github.io/dist/quantumsource.min.json` | altsource-viewer, ipasearch[community], luh-99 | 38 | Classic | aggregator (archived) | 403.3 KB; CORS; screenshotURLs; tint-no#; beta; odd-dates; extra:apiVersion,userinfo; latest:2025-12-30; ipasearch:38 apps, online |
| 18 | Quantum Source++ | `https://quarksources.github.io/quantumsource++.json` | awesome, ipasearch[-] | 35 | Classic | PIRACY/tweaks (++) | 153.6 KB; CORS; screenshotURLs; tint-no#; beta; extra:apiVersion,userinfo; latest:2025-05-20; ipasearch:35 apps, online |
| 19 | Quantum Source++ | `https://bit.ly/Quantumsource-plus` | awesome | 35 | Classic | PIRACY/tweaks (++) | 153.6 KB; CORS; screenshotURLs; tint-no#; beta; extra:apiVersion,userinfo; latest:2025-05-20; redirect→quarksources.github.io |
| 20 | Quantum Source++ | `https://quarksources.github.io/dist/quantumsource%2B%2B.min.json` | altsource-viewer, luh-99 | 35 | Classic | PIRACY/tweaks (++) | 136.7 KB; CORS; screenshotURLs; tint-no#; beta; extra:apiVersion,userinfo; latest:2025-05-20 |
| 21 | SideStore Team Picks | `https://community-apps.sidestore.io/sidecommunity.json` | awesome, ipasearch[official], sidestore-default, zeejb | 23 | Classic |  | 73.6 KB; CORS; legacy+versions; screenshotURLs; permissions[]; tint-no#; beta; extra:apiVersion,userinfo,version; latest:2025-02-28; ipasearch:23 apps, online |
| 22 | iDevPatcher | `https://astear17.github.io/iDevicePatcher/repo.json` | ipasearch[-] | 21 | Classic | PIRACY (premium unlocks) | 28.0 KB; CORS; legacy+versions; tint-no#; dup-bundles:1; latest:2025-12-12; ipasearch:0 apps, failed: The operation was aborted.; redirect→astear17.sino.tw |
| 23 | WuXu's Library | `https://bit.ly/wuxuslibrary` | awesome | 20 | Classic | aggregator incl. jailbreaks | 74.1 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; latest:2026-08-07; redirect→wuxu1.github.io |
| 24 | WuXu's Library | `https://wuxu1.github.io/wuxu-complete.json` | idevicecentral, ipasearch[community] | 20 | Classic | aggregator incl. jailbreaks | 74.1 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; latest:2026-08-07; ipasearch:20 apps, online |
| 25 | Bunduuk's AltStore | `https://bunduuk.github.io/altstore-source/apps.json` | ipasearch[-] | 18 | Classic | mixed incl. ++ tweaks | 24.9 KB; CORS; legacy-only; screenshotURLs; permissions[]; tint-no#; beta; latest:2020-5-02; ipasearch:18 apps, online |
| 26 | Panda App Ru++ | `https://raw.githubusercontent.com/vizunchik/AltStoreRus/master/apps.json` | awesome, ipasearch[-] | 18 | Classic | PIRACY/tweaks (++) | 39.8 KB; CORS; legacy-only; screenshotURLs; permissions[]; tint-no#; beta; ctype:text/plain; latest:2020-04-19; ipasearch:18 apps, online |
| 27 | WuXu's Library++ | `https://bit.ly/wuxuslibraryplus` | awesome | 13 | Classic | PIRACY/tweaks (++) | 85.8 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; latest:2026-08-03; redirect→wuxu1.github.io |
| 28 | WuXu's Library++ | `https://wuxu1.github.io/wuxu-complete-plus.json` | idevicecentral, ipasearch[community] | 13 | Classic | PIRACY/tweaks (++) | 85.8 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; latest:2026-08-03; ipasearch:13 apps, online |
| 29 | Dan's Workshop | `https://github.com/dvntm0/AltStore/raw/refs/heads/main/feather.json` | ipasearch[-] | 12 | Classic | tweaks (YouTube Plus, Infuse Plus) | 50.9 KB; CORS; legacy+versions; screenshotURLs; dup-bundles:3; ctype:text/plain; latest:2026-08-03; ipasearch:12 apps, online; redirect→raw.githubusercontent.com |
| 30 | DanielTheManiel's Repo | `https://raw.githubusercontent.com/Dan1elTheMan1el/IOS-Repo/refs/heads/main/altstore-repo.json` | ipasearch[developer] | 12 | Classic |  | 175.4 KB; CORS; ctype:text/plain; latest:2026-08-31; ipasearch:12 apps, online |
| 31 | RipeStore | `https://github.com/RipeStore/repos/raw/refs/heads/main/RipeStore.json` | ipasearch[-] | 11 | Classic | delisted paid games (abandonware) | 34.7 KB; CORS; screenshotURLs; ctype:text/plain; latest:2026-07-01; ipasearch:11 apps, online; redirect→raw.githubusercontent.com |
| 32 | AltStore | `https://marketplace.altstore.io` | alt-pal-trusted, altstore.io, awesome, explore, ipasearch[official] | 10 | PAL |  | 172.8 KB; CORS; screens-objects; tint-no#; beta; patreon; adp-manifest; extra:localizedDescriptions,localizedSubtitles; latest:2026-07-28; ipasearch:0 apps, failed: The operation was aborted.; redirect→cdn.altstore.io |
| 33 | driftywinds' AltStore Repo | `https://raw.githubusercontent.com/driftywinds/driftywinds.github.io/master/AltStore/apps.json` | ipasearch[-] | 10 | Classic | tweaks/cracked | 24.6 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2026-09-02; ipasearch:10 apps, online |
| 34 | AltStore Complete | `https://quarksources.github.io/altstore-complete.json` | awesome, ipasearch[community] | 8 | Classic | aggregator (archived) | 94.9 KB; CORS; screenshotURLs; tint-no#; beta; extra:apiVersion; latest:2025-05-12; ipasearch:8 apps, online |
| 35 | AltStore Complete | `https://bit.ly/Altstore-complete` | awesome, luh-99 | 8 | Classic | aggregator (archived) | 94.9 KB; CORS; screenshotURLs; tint-no#; beta; extra:apiVersion; latest:2025-05-12; redirect→quarksources.github.io |
| 36 | AppMarket AltStore | `https://appmarket.tech/altstore.json` | ipasearch[-] | 8 | Classic |  | 10.3 KB; no-CORS; legacy-only; screenshotURLs; tint-no#; beta; latest:2020-03-24; ipasearch:8 apps, online |
| 37 | RandomSource | `https://randomblock1.com/altstore/apps.json` | awesome, ipasearch[community] | 8 | Classic | jailbreaks/mixed | 12.5 KB; CORS; legacy-only; screenshotURLs; tint-no#; extra:$schema; latest:2022-03-06; ipasearch:8 apps, online |
| 38 | SideStore Connect | `https://connect.sidestore.io/apps.json` | ipasearch[official] | 8 | Classic |  | 67.6 KB; no-CORS; legacy+versions; screenshotURLs; permissions[]; screens-dict; tint-no#; beta; extra:feedbackURL; latest:2025-01-07; ipasearch:8 apps, online |
| 39 | 🍻 » Bitte ein Git! Repo 🗿 | `https://repo.heyfordy.dev/apps.json` | ipasearch[-] | 8 | Classic | tweaks/cracked (+) | 16.5 KB; CORS; screens-objects; latest:2026-08-27; ipasearch:8 apps, online |
| 40 | azu0609's alt repo | `https://azu0609.github.io/repo/altstore_repo.json` | ipasearch[-] | 7 | Classic |  | 49.9 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; latest:2025-01-08; ipasearch:7 apps, online |
| 41 | Burrito's AltStore | `https://burritosoftware.github.io/altstore/channels/burritosource.json` | awesome, ipasearch[community], luh-99 | 7 | Classic | jailbreaks/emulators | 11.0 KB; CORS; legacy-only; screenshotURLs; permissions[]; tint-no#; latest:2020-02-19; ipasearch:7 apps, online; redirect→website.burrito.software |
| 42 | Burrito's AltStore | `https://website.burrito.software/altstore/channels/burritosource.json` | ipasearch[community] | 7 | Classic | jailbreaks/emulators | 11.0 KB; CORS; legacy-only; screenshotURLs; permissions[]; tint-no#; latest:2020-02-19; ipasearch:7 apps, online |
| 43 | stux | `https://alt.stux.me/repo.json` | alt-pal-collections, alt-pal-trusted, awesome, explore, ipasearch[developer] | 7 | PAL |  | 14.7 KB; no-CORS; latest:2025-04-01; ipasearch:7 apps, online |
| 44 | WSF Source | `https://raw.githubusercontent.com/WhySooooFurious/Ultimate-Sideloading-Guide/refs/heads/main/app-repo.json` | ipasearch[-] | 7 | Classic |  | 9.6 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:unknown; ipasearch:7 apps, online |
| 45 | AltStore | `https://apps.altstore.io` | alt-classic-trusted, ipasearch[official] | 6 | Classic |  | 98.8 KB; CORS; legacy+versions; screenshotURLs; permissions[]; screens-dict; screens-objects; tint-no#; beta; patreon; latest:2026-07-28; ipasearch:0 apps, failed: The operation was aborted.; redirect→cdn.altstore.io |
| 46 | Celestial iOS Repo | `https://raw.githubusercontent.com/RealBlackAstronaut/CelestialRepo/main/CelestialRepo.json` | ipasearch[-] | 6 | Classic | redistributed Epic IPAs | 7.0 KB; CORS; legacy+versions; tint-no#; ctype:text/plain; latest:2024-11-05; ipasearch:6 apps, online |
| 47 | SamHub Apps | `https://raw.githubusercontent.com/jay-goobuh/samhub/main/apps` | ipasearch[-] | 6 | Classic | PIRACY ("Hacked:") | 3.9 KB; CORS; legacy-only; screenshotURLs; tint-no#; extra:paypal; dup-bundles:1; ctype:text/plain; latest:2024-02-14; ipasearch:6 apps, online |
| 48 | Cizzuk Source | `https://i.cizzuk.net/altstore/source.pal.json` | alt-pal-collections, alt-pal-trusted, awesome, explore, ipasearch[developer] | 5 | PAL |  | 110.6 KB; CORS; screens-dict; beta; adp-dir; extra:localizedDescriptions,localizedSubtitles; latest:2026-08-12; ipasearch:5 apps, online |
| 49 | Quark Source Cracked | `https://quarksources.github.io/quarksource-cracked.json` | ipasearch[-] | 5 | Classic | PIRACY (cracked) | 21.6 KB; CORS; legacy-only; screenshotURLs; permissions[]; extra:sourceIconURL; latest:2020-12-18; ipasearch:5 apps, online |
| 50 | The Resurrection Repo | `https://pak-vin.github.io/The-Resurrection-Repo/source.json` | ipasearch[-] | 5 | Classic | delisted paid games (abandonware) | 22.1 KB; CORS; screens-dict; latest:2025-07-23; ipasearch:5 apps, online |
| 51 | march.games | `https://alt.march.games` | explore, ipasearch[developer] | 4 | PAL |  | 20.9 KB; no-CORS; screens-objects; adp-dir; extra:localizedDescriptions,localizedSubtitles; latest:2026-03-23; ipasearch:4 apps, online |
| 52 | Quriosities | `https://altstore.content.as207960.net/source.json` | alt-pal-trusted, explore | 4 | PAL |  | 7.3 KB; CORS; screens-dict; adp-manifest; latest:2025-12-10 |
| 53 | SideloadLabs Repo | `https://raw.githubusercontent.com/jaydenjcpy/Altstore-Repo/refs/heads/main/apps.json` | ipasearch[-] | 4 | Classic |  | 3.7 KB; CORS; legacy-only; tint-no#; ctype:text/plain; latest:2026-08-20; ipasearch:4 apps, online |
| 54 | Accessible System Apps | `https://raw.githubusercontent.com/YourName028/System-Apps/main/repo.json` | ipasearch[-] | 3 | Classic |  | 2.9 KB; CORS; legacy-only; extra:META; ctype:text/plain; latest:2024-09-06; ipasearch:3 apps, online |
| 55 | driftywinds' ESign Repo | `https://driftywinds.github.io/repos/esign.json` | ipasearch[-] | 3 | Classic |  | 4.6 KB; CORS; legacy-only; screenshotURLs; tint-no#; extra:crypto; latest:2024-07-23; ipasearch:3 apps, online |
| 56 | Epic Games, Inc. | `https://content-download-egs.distro.on.epicgames.com/iOS/altstore/source.json` | alt-pal-collections, altstore.io, awesome, explore, ipasearch[developer] | 3 | PAL |  | 84.7 KB; no-CORS; screens-objects; beta; adp-dir; odd-dates; latest:2026-08-26; ipasearch:3 apps, online |
| 57 | Provenance Emulator | `https://provenance-emu.com/apps.json` | alt-classic-trusted, altsource-viewer, awesome, ipasearch[official], sidestore-default | 3 | Classic |  | 24.8 KB; CORS; screenshotURLs; tint-no#; latest:2026-09-02; ipasearch:2 apps, online |
| 58 | SpotCompiled | `https://spotc-repo.yodaluca.dev/AltStore%20Repo.json` | ipasearch[-] | 3 | Classic | tweaked Spotify | 88.6 KB; CORS; legacy+versions; screenshotURLs; permissions[]; tint-no#; beta; odd-dates; extra:META; latest:2025-9-26; ipasearch:3 apps, online |
| 59 | SpotCompiled | `https://tiny.one/SpotC` | ipasearch[-] | 3 | Classic | tweaked Spotify | 88.6 KB; CORS; legacy+versions; screenshotURLs; permissions[]; tint-no#; beta; odd-dates; extra:META; ctype:text/plain; latest:2025-9-26; ipasearch:3 apps, online; redirect→raw.githubusercontent.com |
| 60 | The App Fair Project | `https://appfair.net/altstore.json` | alt-pal-collections, alt-pal-trusted, awesome, explore, ipasearch[developer] | 3 | PAL |  | 8.1 KB; CORS; screens-dict; adp-manifest; latest:2026-01-04; ipasearch:3 apps, online |
| 61 | Anne Ferret's apps | `https://altstore.anneferret.eu/source.json` | alt-pal-collections, explore, ipasearch[developer] | 2 | PAL |  | 7.7 KB; CORS; screens-dict; adp-manifest; latest:2026-03-20; ipasearch:2 apps, online |
| 62 | crystall1ne.dev | `https://alt.crystall1ne.dev` | alt-classic-trusted, awesome, ipasearch[official], sidestore-default | 2 | Classic |  | 14.7 KB; no-CORS; screens-dict; screens-objects; latest:2026-08-10; ipasearch:2 apps, online |
| 63 | EeveeSpotify unofficial repo | `https://raw.githubusercontent.com/titouan336/Spotify-AltStoreRepo-mirror/refs/heads/main/source.json` | ipasearch[-] | 2 | Classic | tweaked Spotify | 9.0 KB; CORS; legacy+versions; ctype:text/plain; latest:2026-05-11; ipasearch:2 apps, online |
| 64 | Foxster's AltSource | `https://therealfoxster.github.io/altsource/apps.json` | altsource-viewer, ipasearch[-] | 2 | Classic | tweaked apps | 24.5 KB; CORS; legacy+versions; screenshotURLs; permissions[]; screens-objects; tint-no#; latest:2026-03-04; ipasearch:2 apps, online |
| 65 | Gemo Lagerinredningar AB | `https://app.bifab.se/altstore/source.json` | alt-pal-trusted | 2 | PAL |  | 2.5 KB; no-CORS; latest:2026-03-05 |
| 66 | InMyStream | `https://www.inmystream.it/appstore/inmystream.json` | alt-pal-trusted, explore, ipasearch[developer] | 2 | PAL |  | 2.9 KB; CORS; latest:2024-02-13; ipasearch:2 apps, online |
| 67 | InMyStream | `https://inmystream.it/appstore/inmystream.json` | alt-pal-trusted, explore, ipasearch[developer] | 2 | PAL |  | 2.9 KB; CORS; latest:2024-02-13; ipasearch:2 apps, online |
| 68 | jApps Source | `https://apps.jvrcruz.games` | explore | 2 | PAL |  | 4.5 KB; CORS; adp-dir; latest:2026-08-17 |
| 69 | OatmealDome's AltStore Source | `https://altstore.oatmealdome.me` | alt-classic-trusted, awesome, ipasearch[official], sidestore-default | 2 | Classic |  | 6.7 KB; no-CORS; legacy+versions; screenshotURLs; tint-no#; beta; latest:2026-06-16; ipasearch:0 apps, failed: The operation was aborted. |
| 70 | Odyssey | `https://theodyssey.dev/altstore/odysseysource.json` | awesome, ipasearch[developer], sidestore-default | 2 | Classic | jailbreak | 2.5 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; latest:2023-04-03; ipasearch:2 apps, online |
| 71 | OpenAni | `https://raw.githubusercontent.com/maxchang3/ani-altstore-source/main/generated/apps.json` | ipasearch[developer] | 2 | Classic | anime streaming | 19.4 KB; CORS; screens-dict; ctype:text/plain; latest:2026-08-28; ipasearch:2 apps, online |
| 72 | SalupovTeam | `https://adp.salupovteam.com/altrepo.json` | alt-pal-trusted, awesome, explore, ipasearch[developer] | 2 | PAL |  | 4.6 KB; no-CORS; latest:2025-01-26; ipasearch:2 apps, online |
| 73 | Sicilian4ever | `https://carmelosammarco.github.io/AltstoreSource/Sicilian4ever.json` | ipasearch[developer] | 2 | Classic |  | 3.4 KB; CORS; legacy-only; screenshotURLs; permissions[]; latest:2025-06-17; ipasearch:2 apps, online |
| 74 | StikDebug & More! | `https://stikdebug.xyz/index.json` | ipasearch[developer], sidestore-default | 2 | Classic |  | 4.5 KB; CORS; screens-dict; latest:2026-08-27; ipasearch:2 apps, online |
| 75 | StreamerApp Source | `https://raw.githubusercontent.com/StreamerApp/Streamer/main/altstore.json` | ipasearch[developer] | 2 | Classic |  | 7.2 KB; CORS; screenshotURLs; tint-no#; dup-bundles:1; ctype:text/plain; latest:2025-05-22; ipasearch:2 apps, online |
| 76 | TfourJ's Apps | `https://altstore.getnickel.site` | alt-pal-collections, awesome, ipasearch[developer] | 2 | PAL |  | 10.7 KB; CORS; screens-dict; adp-manifest; latest:2026-07-07; ipasearch:2 apps, online |
| 77 | TfourJ's Apps | `https://altstore.tfourj.com` | alt-pal-trusted, explore | 2 | PAL | nsfw:false | 12.4 KB; CORS; screens-dict; adp-manifest; latest:2026-08-10 |
| 78 | ThatFinns's Corner | `https://altstorepal.fullcodes.thatfinn.dev/repo.json` | alt-pal-trusted, awesome, explore, ipasearch[developer] | 2 | PAL |  | 5.2 KB; CORS; legacy+versions; screens-objects; tint-no#; adp-manifest; extra:lastchange; latest:2024-08-11; ipasearch:2 apps, online |
| 79 | UTM Repository | `https://alt.getutm.app` | alt-classic-trusted, altsource-viewer, awesome, ipasearch[official], sidestore-default | 2 | Classic |  | 26.3 KB; CORS; screenshotURLs; ctype:text/html; latest:2026-01-03; ipasearch:2 apps, online |
| 80 | Aidoku Source | `https://raw.githubusercontent.com/Aidoku/Aidoku/altstore/apps.json` | ipasearch[developer] | 1 | Classic |  | 3.1 KB; CORS; screens-objects; tint-no#; ctype:text/plain; latest:2026-07-03; ipasearch:1 apps, online |
| 81 | AltStore Classic | `https://f000.backblazeb2.com/file/rileytestut/sources/altstore-classic.json` | alt-pal-trusted | 1 | PAL |  | 3.0 KB; no-CORS; tint-no#; adp-manifest; latest:2025-04-10 |
| 82 | AnymeX | `https://raw.githubusercontent.com/RyanYuuki/AnymeX/refs/heads/main/repo/source.json` | ipasearch[developer] | 1 | Classic | anime streaming | 32.4 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2026-08-30; ipasearch:1 apps, online |
| 83 | Apes of Thoth | `https://rotaro.apesofthoth.com/source.json` | explore | 1 | PAL |  | 2.5 KB; no-CORS; patreon; latest:2026-03-25 |
| 84 | Apollo for Reddit | `https://raw.githubusercontent.com/Balackburn/Apollo/refs/heads/main/apps.json` | altsource-viewer, awesome | 1 | Classic | modified Apollo | 17.6 KB; CORS; legacy+versions; ctype:text/plain; latest:2026-08-18 |
| 85 | Appy Bois | `https://web.archive.org/web/20210225095501if_/https://appybois.com/` | ipasearch[-] | 1 | Classic |  | 2.0 KB; no-CORS; legacy-only; screenshotURLs; latest:2020-04-03; ipasearch:0 apps, failed: The operation was aborted. |
| 86 | Audiobookshelf | `https://binyaminyblatt.github.io/audiobookshelf-altstore-repo/apps.json` | ipasearch[developer] | 1 | Classic |  | 45.4 KB; CORS; extra:homepage; latest:2026-05-12; ipasearch:1 apps, online |
| 87 | Auties00 | `https://raw.githubusercontent.com/auties00/artemis/refs/heads/main/source_pal.json` | alt-pal-trusted, awesome, ipasearch[developer] | 1 | PAL |  | 2.0 KB; CORS; screens-objects; tint-no#; ctype:text/plain; latest:2024-10-31; ipasearch:1 apps, online |
| 88 | Auties00 | `https://raw.githubusercontent.com/Auties00/Artemis/refs/heads/main/source.json` | ipasearch[-] | 1 | Classic |  | 2.9 KB; CORS; screens-objects; tint-no#; ctype:text/plain; latest:2024-10-31; ipasearch:1 apps, online |
| 89 | Avi Bortnick Apps | `https://raw.githubusercontent.com/aviavi123/timeguru-altstore/main/source.json` | explore | 1 | PAL |  | 2.3 KB; CORS; adp-manifest; ctype:text/plain; latest:2026-05-14 |
| 90 | BlueMatter | `https://raw.githubusercontent.com/RajnishOne/qbitconnect-releases/main/altstore-pal.json` | awesome, explore, ipasearch[developer] | 1 | PAL |  | 5.4 KB; CORS; screens-dict; adp-dir; ctype:text/plain; latest:2025-12-05; ipasearch:1 apps, online |
| 91 | BusinessPAD's Source | `https://egmsistemi.website/source.json` | alt-pal-trusted | 1 | PAL |  | 1.5 KB; no-CORS; latest:2025-03-08; redirect→www.egmsistemi.website |
| 92 | Camelus | `https://camelus.app/.well-known/sources/alt-store-source.json` | alt-pal-trusted | 1 | PAL |  | 2.8 KB; CORS; adp-dir; latest:2026-05-06 |
| 93 | CARDMATE | `https://weztling.se/altstore.json` | awesome, explore, ipasearch[developer] | 1 | PAL |  | 1.5 KB; CORS; adp-manifest; latest:2025-12-02; ipasearch:1 apps, online |
| 94 | cbruegg's PAL source | `https://raw.githubusercontent.com/cbruegg/altstore-source/refs/heads/main/source.json` | alt-pal-trusted, awesome, explore, ipasearch[developer] | 1 | PAL |  | 1.4 KB; CORS; adp-dir; ctype:text/plain; latest:2024-09-30; ipasearch:1 apps, online |
| 95 | Ceylo's Apps Hub | `https://get.furaffinity.app/altstore` | alt-pal-trusted, awesome | 1 | PAL | borderline (FurAffinity client) | 23.2 KB; CORS; screens-objects; adp-dir; latest:2026-07-13; redirect→get.furaffinity.app |
| 96 | Ceylo's Apps Hub | `https://get.furaffinity.app/altstore-world/` | ipasearch[-] | 1 | PAL | borderline (FurAffinity client) | 27.3 KB; CORS; legacy+versions; screenshotURLs; screens-objects; latest:2026-07-13; ipasearch:1 apps, online |
| 97 | Charon Source | `https://courtpredict-ios.web.app/PALSource.json` | awesome, explore, ipasearch[developer] | 1 | PAL |  | 2.1 KB; no-CORS; adp-manifest; latest:2025-10-27; ipasearch:1 apps, online |
| 98 | Chodlik | `https://bevel.studio/Chodlik/ios/altstore.json` | explore | 1 | PAL |  | 3.1 KB; no-CORS; screens-objects; adp-manifest; latest:2026-06-23 |
| 99 | Chromium for iOS | `https://raw.githubusercontent.com/TheNightmanCodeth/chromium-ios/master/altstore-source.json` | ipasearch[-] | 1 | Classic |  | 1.3 KB; CORS; legacy-only; screenshotURLs; beta; ctype:text/plain; latest:2021-03-25; ipasearch:1 apps, online |
| 100 | Couch Potato | `https://couc.hpota.to/altstore/source.json` | explore | 1 | PAL | nsfw:false | 2.4 KB; no-CORS; screens-dict; adp-manifest; latest:2026-07-17 |
| 101 | cranci's repo | `https://www.cranci.me/PAL.json` | ipasearch[developer] | 1 | PAL |  | 2.1 KB; CORS; latest:2026-03-23; ipasearch:1 apps, online |
| 102 | DevilutionX | `https://iamtrial.github.io/DevilutionX-AltStore-Source/devilutionx.json` | ipasearch[developer] | 1 | Classic |  | 1.9 KB; CORS; screens-objects; latest:2024-02-05; ipasearch:1 apps, online |
| 103 | driftywinds' Nyx AltStore Repo | `https://raw.githubusercontent.com/driftywinds/driftywinds.github.io/master/AltStore/nyx.json` | ipasearch[-] | 1 | Classic |  | 5.4 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2026-03-14; ipasearch:1 apps, online |
| 104 | driftywinds' Theta AltStore Repo | `https://raw.githubusercontent.com/driftywinds/driftywinds.github.io/master/AltStore/theta.json` | ipasearch[-] | 1 | Classic |  | 5.4 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2026-03-14; ipasearch:1 apps, online |
| 105 | EhPanda AltStore Source | `https://raw.githubusercontent.com/EhPanda-Team/EhPanda/main/AltStore.json` | ipasearch[developer] | 1 | Classic | ADULT (E-Hentai client, no nsfw flag) | 3.8 KB; CORS; ctype:text/plain; latest:2026-07-20; ipasearch:1 apps, online |
| 106 | Enmity | `https://enmity-mod.github.io/repo/altstore.json` | ipasearch[developer] | 1 | Classic | Discord tweak | 4.4 KB; CORS; screens-dict; latest:2025-01-08; ipasearch:1 apps, online |
| 107 | EQ Labs | `https://d2iyzj4mbja74u.cloudfront.net/altstore/source.json` | explore | 1 | PAL |  | 2.2 KB; no-CORS; adp-manifest; latest:2026-08-10 |
| 108 | Feather Repository | `https://github.com/khcrysalis/Feather/raw/main/app-repo.json` | ipasearch[-] | 1 | Classic |  | 2.8 KB; CORS; legacy+versions; screenshotURLs; tint-no#; ctype:text/plain; latest:2026-07-05; ipasearch:1 apps, online; redirect→raw.githubusercontent.com |
| 109 | Finanze | `https://static.finanze.me/store/altstore/source.json` | alt-pal-collections, explore | 1 | PAL |  | 9.8 KB; CORS; screens-dict; adp-manifest; latest:2026-07-24 |
| 110 | Flycast-iOS26 | `https://github.com/chachillie/Flycast-iOS/raw/refs/heads/main/flycast-ios.json` | ipasearch[developer], sidestore-default | 1 | Classic |  | 1.0 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2025-01-21; ipasearch:1 apps, online; redirect→raw.githubusercontent.com |
| 111 | Flyinghead | `https://flyinghead.github.io/flycast-builds/altstore.json` | alt-classic-trusted, altsource-viewer, awesome, ipasearch[official] | 1 | Classic |  | 1.0 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; latest:2025-05-07; ipasearch:1 apps, online |
| 112 | Foxxoccino & Hoojao's Source | `https://foxxoccino.github.io/PALSource.json` | awesome, explore, ipasearch[developer] | 1 | PAL |  | 2.5 KB; CORS; adp-manifest; latest:2025-01-09; ipasearch:1 apps, online |
| 113 | Framasoft | `https://altstore.framasoft.org/source.json` | alt-pal-collections, alt-pal-trusted, altstore.io, explore, ipasearch[developer] | 1 | PAL |  | 7.8 KB; no-CORS; screens-dict; adp-manifest; latest:2026-07-15; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 114 | Geode | `https://ios-repo.geode-sdk.org/altsource/main.json` | ipasearch[-], sidestore-default | 1 | Classic |  | 18.9 KB; CORS; screens-objects; latest:2026-04-01; ipasearch:1 apps, online |
| 115 | Green Mobile Source | `https://raw.githubusercontent.com/mvxGREEN/VsLoader/main/VSCLoader.json?v=1` | explore | 1 | PAL |  | 2.2 KB; CORS; screens-dict; patreon; ctype:text/plain; latest:2026-05-27 |
| 116 | HackerWeb | `https://alt.hackerwebapp.com/PALSource.json` | awesome, explore, ipasearch[developer] | 1 | PAL |  | 1.9 KB; CORS; adp-manifest; latest:2025-12-02; ipasearch:1 apps, online |
| 117 | Handy Globe | `https://nc-research-dev.github.io/handy-globe-altstore/PALSource.json` | explore | 1 | PAL |  | 2.0 KB; CORS; adp-manifest; latest:2026-05-19 |
| 118 | Holos Social | `https://files.fedilab.app/altstore/pal.json` | alt-pal-collections, alt-pal-trusted, explore | 1 | PAL |  | 7.5 KB; no-CORS; adp-manifest; latest:2026-07-19 |
| 119 | Hot Tub | `https://hottubapp.io/altstore/pal` | alt-pal-trusted, explore, ipasearch[developer] | 1 | PAL | ADULT (no nsfw flag) | 21.3 KB; no-CORS; adp-manifest; latest:2026-08-08; ipasearch:1 apps, online |
| 120 | Hot Tub | `https://staging.hottubapp.io/altstore/pal` | alt-pal-trusted | 1 | PAL | ADULT (no nsfw flag) | 21.3 KB; no-CORS; adp-manifest; latest:2026-08-08 |
| 121 | Hot Tub | `https://hottubapp.io/altstore` | ipasearch[-] | 1 | Classic | ADULT (Classic build, no nsfw flag) | 19.7 KB; no-CORS; latest:2026-08-08; ipasearch:1 apps, online |
| 122 | Hot Tub (AltStore Beta) | `https://hottubapp.io/altstore/beta` | ipasearch[-] | 1 | Classic | ADULT (Classic beta, no nsfw flag) | 21.8 KB; no-CORS; latest:2026-08-18; ipasearch:1 apps, online |
| 123 | Ignited Source | `https://altstore.ignitedemulator.com/` | alt-pal-trusted, awesome, explore, ipasearch[developer], sidestore-default | 1 | PAL |  | 9.8 KB; CORS; latest:2024-07-25; ipasearch:1 apps, online |
| 124 | iPhanpy | `https://raw.githubusercontent.com/matfantinel/iphanpy/refs/heads/main/altstore/source.json` | alt-pal-collections, alt-pal-trusted, altstore.io, awesome, explore, ipasearch[developer] | 1 | PAL |  | 5.0 KB; CORS; adp-manifest; ctype:text/plain; latest:2026-07-03; ipasearch:1 apps, online |
| 125 | iSH | `https://ish.app/altstore.json` | awesome, ipasearch[developer], luh-99 | 1 | Classic |  | 0.9 KB; no-CORS; legacy-only; screenshotURLs; tint-no#; latest:2026-08-22; ipasearch:1 apps, online |
| 126 | iTorrent Source | `https://xitrix.github.io/iTorrent/AltStoreEU.json` | alt-pal-collections, alt-pal-trusted, awesome, explore, ipasearch[developer] | 1 | PAL |  | 23.4 KB; CORS; legacy+versions; screenshotURLs; permissions[]; tint-no#; beta; patreon; latest:2026-07-19; ipasearch:1 apps, online |
| 127 | iTorrent Source | `https://xitrix.github.io/iTorrent/AltStore.json` | ipasearch[developer] | 1 | Classic |  | 24.5 KB; CORS; legacy+versions; screenshotURLs; permissions[]; tint-no#; beta; patreon; latest:2026-07-19; ipasearch:1 apps, online |
| 128 | Kodono | `https://kodono.info/altstore/PALSource.json` | explore | 1 | PAL | nsfw:false | 1.9 KB; no-CORS; adp-dir; extra:_comment; latest:2026-07-21 |
| 129 | Ksign Repository | `https://raw.githubusercontent.com/Nyasami/Ksign/refs/heads/main/repo.json` | ipasearch[-] | 1 | Classic |  | 6.9 KB; CORS; legacy+versions; tint-no#; ctype:text/plain; latest:2026-05-25; ipasearch:1 apps, online |
| 130 | Laoalts | `https://alts.lao.sb` | awesome, ipasearch[-] | 1 | Classic |  | 2.5 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; latest:2020-03-30; ipasearch:1 apps, online; redirect→alts.lao.sb |
| 131 | Libretro | `https://buildbot.libretro.com/stable/altstore.json` | ipasearch[developer] | 1 | Classic |  | 2.3 KB; no-CORS; legacy+versions; screenshotURLs; tint-no#; beta; latest:2025-11-20; ipasearch:1 apps, online |
| 132 | LiveContainer | `https://github.com/LiveContainer/LiveContainer/releases/download/1.0/apps.json` | sidestore-default | 1 | Classic |  | 61.2 KB; no-CORS; legacy+versions; screenshotURLs; beta; ctype:application/octet-stream; latest:2026-07-17; redirect→release-assets.githubusercontent.com |
| 133 | lo.cafe Repository | `https://raw.githubusercontent.com/lo-cafe/winston-altstore/main/apps.json` | ipasearch[-] | 1 | Classic |  | 16.7 KB; CORS; legacy+versions; screenshotURLs; beta; ctype:text/plain; latest:2024-06-24; ipasearch:1 apps, online |
| 134 | Madari Repo | `https://repo.madari.media/nightly/repo.json` | ipasearch[-] | 1 | Classic |  | 1.0 KB; no-CORS; legacy-only; beta; extra:icon; ipasearch:1 apps, online |
| 135 | Mangayomi | `https://raw.githubusercontent.com/kodjodevf/mangayomi/refs/heads/main/repo/source.json` | ipasearch[developer] | 1 | Classic |  | 59.0 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2026-09-01; ipasearch:1 apps, online |
| 136 | Manic EMU | `https://apps.manicemu.site/altstore` | ipasearch[developer], sidestore-default | 1 | Classic |  | 10.4 KB; no-CORS; screens-dict; ctype:application/octet-stream; latest:2026-04-16; ipasearch:1 apps, online |
| 137 | Mascae's AltStore PAL Source | `https://mascae.github.io/kodi-repo/source.json` | ipasearch[developer] | 1 | Classic |  | 2.1 KB; CORS; latest:2025-07-24; ipasearch:1 apps, online |
| 138 | Merlin Baer (Metal) | `https://app.bmverse.bruu.eu` | awesome, explore, ipasearch[developer] | 1 | PAL |  | 7.3 KB; no-CORS; ctype:text/html; latest:2026-08-14; ipasearch:1 apps, online |
| 139 | MEXC AltStore ソース | `https://alt.mexc.co` | awesome, explore, ipasearch[developer] | 1 | PAL |  | 17.2 KB; no-CORS; screens-dict; adp-manifest; latest:2026-08-13; ipasearch:1 apps, online |
| 140 | Michael-128 | `https://raw.githubusercontent.com/Michael-128/qBitControl-releases/main/source.json` | alt-pal-collections, alt-pal-trusted, awesome, explore, ipasearch[developer] | 1 | PAL |  | 8.7 KB; CORS; patreon; ctype:text/plain; latest:2026-07-23; ipasearch:1 apps, online |
| 141 | Moga PAL Source | `https://raw.githubusercontent.com/inb4ohnoes/moga-releases/refs/heads/master/moga-pal-source.json` | alt-pal-collections, alt-pal-trusted, explore | 1 | PAL |  | 7.1 KB; CORS; screens-dict; adp-manifest; ctype:text/plain; latest:2026-07-20 |
| 142 | Mona | `https://raw.githubusercontent.com/delia-cheminot/mona-hrt/refs/heads/main/ios_source.json` | ipasearch[developer], sidestore-default | 1 | Classic |  | 14.6 KB; CORS; legacy+versions; screenshotURLs; ctype:text/plain; latest:2026-08-26; ipasearch:1 apps, online |
| 143 | MVP Omnichannel | `https://mvp.trls.com.br/altstore/source.json` | explore | 1 | PAL | nsfw:false | 3.0 KB; no-CORS; adp-manifest; latest:2026-07-12 |
| 144 | NeoFreeBird | `https://raw.githubusercontent.com/actuallyaridan/NeoFreeBird/refs/heads/main/AltSource.json` | ipasearch[-] | 1 | Classic |  | 1.2 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2025-11-01; ipasearch:1 apps, online |
| 145 | Newspool | `https://thmsfchtnr.github.io/newspool-support/altstore/source.json` | explore | 1 | PAL | nsfw:false | 3.0 KB; CORS; adp-manifest; latest:2026-08-06 |
| 146 | nnsnodnb Apps Source | `https://as.nnsnodnb.moe/source.pal.json` | awesome, explore, ipasearch[developer] | 1 | PAL |  | 3.5 KB; CORS; adp-dir; extra:localizedDescriptions; latest:2026-03-02; ipasearch:1 apps, online |
| 147 | orbyt | `https://getorbyt.com/altstore/source.json` | alt-pal-collections, alt-pal-trusted, explore, ipasearch[developer] | 1 | PAL |  | 3.2 KB; no-CORS; adp-manifest; latest:2026-04-22; ipasearch:1 apps, online |
| 148 | osu! | `https://apikusu.github.io/altstore/osu` | ipasearch[developer] | 1 | Classic |  | 106.5 KB; CORS; tint-no#; extra:header_url; latest:2026-08-04; ipasearch:1 apps, online; redirect→apikusu.github.io |
| 149 | osulazer Source | `https://d-dandrew.github.io/osu-altsource/` | ipasearch[developer] | 1 | Classic |  | 0.9 KB; CORS; screenshotURLs; tint-no#; ctype:text/html; ipasearch:1 apps, online |
| 150 | Party Knights - Trinkspiel | `https://partyknights.app/source` | alt-pal-collections, awesome, explore, ipasearch[developer] | 1 | PAL |  | 20.6 KB; no-CORS; screens-objects; adp-manifest; latest:2026-07-19; ipasearch:1 apps, online |
| 151 | Pixelfed | `https://loopsusercontent.com/apps/ios/alt/repo-source.json` | alt-pal-collections, alt-pal-trusted, altstore.io, explore, ipasearch[developer] | 1 | PAL |  | 3.2 KB; CORS; adp-manifest; latest:2026-02-01; ipasearch:1 apps, online |
| 152 | PokeMMO | `https://pokemmo.eu/altstore/` | awesome, ipasearch[developer], sidestore-default | 1 | Classic |  | 1.2 KB; no-CORS; legacy-only; screenshotURLs; tint-no#; latest:2026-08-16; ipasearch:1 apps, online; redirect→pokemmo.com |
| 153 | PokeMMO | `https://pokemmo.com/altstore/` | awesome, ipasearch[developer] | 1 | Classic |  | 1.2 KB; no-CORS; legacy-only; screenshotURLs; tint-no#; latest:2026-08-16; ipasearch:1 apps, online |
| 154 | pokerecomp | `https://raw.githubusercontent.com/Decryptu/pokerecomp/main/.github/altstore/source.json` | explore | 1 | Classic |  | 98.3 KB; CORS; legacy+versions; screens-objects; ctype:text/plain; latest:2026-09-02 |
| 155 | PornTotal | `https://ios.porntotal.com/index.json` | alt-pal-trusted | 1 | PAL | ADULT (no nsfw flag) | 2.4 KB; CORS; screens-dict; latest:2022-05-01 |
| 156 | POSPro 的应用仓库 | `https://pospro-atl.pospro.es/apps.json` | explore | 1 | PAL |  | 2.8 KB; no-CORS; adp-dir; latest:2026-08-28 |
| 157 | Rate Me | `https://www.rateme.lv/altstore/source.json` | explore | 1 | PAL |  | 3.2 KB; no-CORS; screens-objects; adp-manifest; latest:2026-08-09 |
| 158 | RuthVision | `https://ruthaccess.com/altstore.json` | explore | 1 | PAL | nsfw:false | 4.4 KB; no-CORS; adp-manifest; latest:2026-08-05 |
| 159 | Rádio J-Hero | `https://api.radiojhero.com/ios-app/source.json` | explore | 1 | PAL |  | 3.0 KB; CORS; adp-manifest; latest:2026-08-02 |
| 160 | Scumm Apps | `https://app.scumm.it/index.json` | alt-pal-trusted | 1 | PAL |  | 2.0 KB; no-CORS; latest:2025-02-28 |
| 161 | Semmelstulle | `https://atkins.sh/altstore/apps.json` | alt-pal-collections, explore, ipasearch[developer] | 1 | PAL |  | 4.7 KB; CORS; legacy+versions; screenshotURLs; adp-manifest; latest:2026-04-08; ipasearch:1 apps, online |
| 162 | SideStore Official | `https://apps.sidestore.io/` | ipasearch[official] | 1 | Classic |  | 25.8 KB; CORS; legacy+versions; screenshotURLs; permissions[]; tint-no#; beta; odd-dates; latest:2025-07-01; ipasearch:1 apps, online |
| 163 | Soar Gaming | `https://skythor.io/ios_download/source.json` | alt-pal-trusted | 1 | PAL |  | 5.0 KB; no-CORS; adp-dir; odd-dates; latest:2026-09-01 |
| 164 | Spark Social | `https://distribution.sprk.systems/source.json` | alt-pal-collections, alt-pal-trusted, explore | 1 | PAL |  | 2.9 KB; no-CORS; adp-manifest; latest:2026-07-08 |
| 165 | Spicy Sparks | `https://esound.app/downloads/source.json` | alt-pal-collections, alt-pal-trusted, awesome, explore, ipasearch[developer] | 1 | PAL |  | 6.0 KB; no-CORS; adp-manifest; latest:2026-08-28; ipasearch:1 apps, online |
| 166 | Streamr AI | `https://streamrai.app/pal-source.json` | explore | 1 | PAL |  | 3.3 KB; no-CORS; adp-manifest; latest:2026-07-15 |
| 167 | Stremio | `https://dl.strem.io/apple/altstore/source.json` | alt-pal-collections, alt-pal-trusted, altstore.io, explore | 1 | PAL |  | 5.0 KB; no-CORS; screens-dict; adp-manifest; latest:2026-08-25 |
| 168 | Taurine | `https://taurine.app/altstore/taurinestore.json` | awesome, ipasearch[developer] | 1 | Classic | jailbreak | 1.7 KB; CORS; legacy-only; screenshotURLs; tint-no#; beta; latest:2023-08-23; ipasearch:1 apps, online |
| 169 | TopScrech | `https://topscrech.dev/alt-store/source.json` | alt-pal-trusted | 1 | PAL |  | 2.6 KB; no-CORS; adp-manifest; latest:2025-03-09 |
| 170 | Toshiaki Shirakura | `https://polymorph-distribution.netlify.app/source.json` | awesome, explore, ipasearch[developer] | 1 | PAL |  | 2.0 KB; no-CORS; latest:2025-12-18; ipasearch:1 apps, online |
| 171 | ULTRAHORSE Market | `https://cdn.squadblast.com/market/marketplace.json` | alt-pal-trusted, awesome, explore, ipasearch[developer] | 1 | PAL |  | 11.1 KB; CORS; tint-no#; adp-dir; latest:2025-12-04; ipasearch:1 apps, online |
| 172 | UntitledCharts | `https://repo.untitledcharts.com` | ipasearch[developer], sidestore-default | 1 | Classic |  | 3.0 KB; no-CORS; screenshotURLs; latest:2026-03-19; ipasearch:1 apps, online |
| 173 | UTM Repository (AltStore PAL) | `https://pal.getutm.app/config.json` | alt-pal-collections, alt-pal-trusted, altstore.io, awesome, explore, ipasearch[developer] | 1 | PAL |  | 4.6 KB; CORS; screens-dict; latest:2026-01-11; ipasearch:1 apps, online |
| 174 | Volksverpetzer | `https://vvpapps.b-cdn.net/source.json` | alt-pal-collections, alt-pal-trusted, awesome, explore, ipasearch[developer] | 1 | PAL |  | 5.5 KB; no-CORS; adp-manifest; latest:2026-07-24; ipasearch:1 apps, online |
| 175 | World of Creators | `https://application.woc.earth/public/altstore/altstore.json` | alt-pal-trusted | 1 | PAL |  | 5.7 KB; no-CORS; screens-objects; adp-dir; latest:2025-06-12 |
| 176 | Xdevel | `https://mediasender.it/mobile/ios/xdevelsource.json` | alt-pal-trusted | 1 | PAL |  | 4.3 KB; no-CORS; adp-dir; latest:2025-02-19 |
| 177 | YTLitePlus | `https://raw.githubusercontent.com/YTLitePlus/YTLitePlus-Altstore/main/apps.json` | altsource-viewer, ipasearch[community] | 1 | Classic | tweaked YouTube | 79.9 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2024-09-03; ipasearch:1 apps, online |
| 178 | YTLitePlus | `https://raw.githubusercontent.com/Balackburn/YTLitePlusAltstore/main/apps.json` | ipasearch[-] | 1 | Classic | tweaked YouTube | 79.9 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2024-09-03; ipasearch:1 apps, online |
| 179 | YTLitePlus | `https://raw.githubusercontent.com/itzthatm1nn/EeveeSpotify-AltSource/main/apps.json` | ipasearch[-] | 1 | Classic | tweaked YouTube/Spotify | 79.9 KB; CORS; legacy+versions; screenshotURLs; tint-no#; beta; ctype:text/plain; latest:2024-09-03; ipasearch:1 apps, online |
| 180 | 轻松签源 | `https://esign.yyyue.xyz/app.json` | ipasearch[-] | 1 | Classic |  | 0.9 KB; no-CORS; legacy-only; tint-no#; latest:2024-01-28; ipasearch:1 apps, online |
| 181 |  | `https://css.eyz.ink/appstore` | ipasearch[-] | 0 | Classic |  | 14.7 KB; no-CORS; extra:appstore_v1; ctype:application/octet-stream; ipasearch:0 apps, online |
| 182 |  | `https://gbox.run/Public/Source.json` | ipasearch[-] | 0 | Classic |  | 32.5 KB; no-CORS; extra:appCategories,appRepositories,sourceAuthor; ipasearch:0 apps, online |
| 183 |  | `https://git.ryujinx.app/melonx/emu/-/raw/XC-ios-ht/source.json` | ipasearch[developer], sidestore-default |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:0 apps, failed: Invalid JSON; redirect→git.ryujinx.app |
| 184 |  | `https://neoarz.github.io/Countdown-App/Countdown.json` | ipasearch[developer], sidestore-default |  | ? |  | HTTP 200; INVALID: Illegal trailing comma before e; ipasearch:0 apps, failed: Invalid JSON |
| 185 |  | `https://repos.yattee.stream/alt/apps.json` | ipasearch[developer], sidestore-default |  | ? |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: The operation was aborted. |
| 186 |  | `https://alt.thatstel.la/` | ipasearch[-], sidestore-default |  | ? |  | HTTP 200; INVALID: Illegal trailing comma before e; ipasearch:0 apps, failed: Invalid JSON |
| 187 |  | `https://raw.githubusercontent.com/LiveContainer/LiveContainer/refs/heads/main/apps.json` | ipasearch[-], sidestore-docs |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 188 |  | `https://hann8n.github.io/JackCracks/MovieboxPro.json` | awesome |  | ? | PIRACY (dead) | HTTP 404; NOT-JSON(html/other) |
| 189 |  | `https://raw.githubusercontent.com/ChuteSpyro/ChutSpyroAltSources/refs/heads/main/ChutSpyroAltSource` | alt-pal-trusted, awesome |  | PAL (per list) |  | HTTP 200; INVALID: Illegal trailing comma before e |
| 190 |  | `https://9ani.app/api/altstore` | luh-99 |  | ? | anime streaming (522) | HTTP 522; NOT-JSON |
| 191 |  | `https://repo.ethsign.fyi` | ipasearch[-], luh-99 |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:0 apps, failed: Invalid JSON |
| 192 |  | `https://esign.app/altstore.json` | onejailbreak, zeejb |  | ? | blog-listed, dead | HTTP 200; NOT-JSON(html/other) |
| 193 |  | `https://itweaked.app/altstore.json` | onejailbreak, zeejb |  | ? | blog-listed tweaks, dead | HTTP 000; INVALID: Expecting value: line 1 column  |
| 194 |  | `https://beta.altstore.io` | onejailbreak, zeejb |  | ? |  | HTTP 000; INVALID: Expecting value: line 1 column  |
| 195 |  | `https://tweakra1n.app/altstore.json` | onejailbreak, zeejb |  | ? | blog-listed, dead | HTTP 000; INVALID: Expecting value: line 1 column  |
| 196 |  | `https://sidestore.io/community.json` | onejailbreak, zeejb |  | ? |  | HTTP 404; NOT-JSON(html/other) |
| 197 |  | `https://lpro.max/altstore.json` | onejailbreak, zeejb |  | ? | blog-listed bypass tool, dead | HTTP 000; INVALID: Expecting value: line 1 column  |
| 198 |  | `https://appdb.to/altstore.json` | onejailbreak, zeejb |  | ? | blog-listed, HTML | HTTP 200; NOT-JSON(html/other) |
| 199 |  | `https://iosappstore.litviva.com/app/source.json` | alt-pal-trusted |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column  |
| 200 |  | `https://kishta.io/.well-known/iossource.json` | alt-pal-trusted |  | PAL (per list) |  | HTTP 404; NOT-JSON(html/other) |
| 201 |  | `https://ejssoft.pt/ios/tapeloader.json` | alt-pal-trusted |  | PAL (per list) |  | HTTP 404; NOT-JSON(html/other) |
| 202 |  | `https://raw.githubusercontent.com/youvataque/altstore/main/privatesource/source.json` | alt-pal-trusted |  | PAL (per list) |  | HTTP 404; NOT-JSON |
| 203 |  | `https://apps.v0.si/ios/repo.json` | alt-pal-trusted |  | PAL (per list) |  | HTTP 200; INVALID: Illegal trailing comma before e |
| 204 |  | `https://high-society.app/source.json` | alt-pal-trusted |  | PAL (per list) | ADULT (UNVERIFIED, dead) | HTTP 200; NOT-JSON(html/other) |
| 205 |  | `https://freedomstore.io/altstore-source.json` | alt-pal-trusted |  | PAL (per list) |  | HTTP 404; NOT-JSON(html/other) |
| 206 |  | `https://sweety-of-territory.mindtech.by/altstore` | alt-pal-trusted |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column  |
| 207 |  | `https://apps.renker.it` | alt-pal-trusted |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column  |
| 208 |  | `https://mobile.flio.xyz` | alt-pal-trusted |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column  |
| 209 |  | `https://raw.githubusercontent.com/whoeevee/EeveeSpotify/swift/repo.json` | ipasearch[developer] |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 210 |  | `https://repo.whoeevee.com/esign` | ipasearch[developer] |  | ? |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 211 |  | `https://aio.yippee.rip/repo.json` | ipasearch[-] |  | ? |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 212 |  | `https://raw.githubusercontent.com/arichornloveralt/arichornloveralt.github.io/main/apps.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 213 |  | `https://repo.chungchi365.com/repo.json` | ipasearch[-] |  | ? |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 214 |  | `https://gablilli.github.io/somereposblocked/repo.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: The operation was aborted.; redirect→repos.gabrx.eu.org |
| 215 |  | `https://raw.githubusercontent.com/zigwangles/zigwangles-repo/refs/heads/main/app-repo.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 216 |  | `https://raw.githubusercontent.com/AntonP29/AntonP29-Repo/refs/heads/main/repo.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 217 |  | `https://balackburn.github.io/Apollo/apps.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: HTTP 404 |
| 218 |  | `https://raw.githubusercontent.com/tapframe/NuvioStreaming/main/nuvio-source.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 219 |  | `https://binnichtaktiv.signapp.me/repo/esign.json` | ipasearch[-] |  | ? |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 220 |  | `https://dvntm0.github.io/AltStore/raw/refs/heads/main/esign.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: The operation was aborted.; redirect→repo.dvntm.com |
| 221 |  | `https://ia601404.us.archive.org/11/items/ms_20220903/MS.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: The operation was aborted. |
| 222 |  | `https://ia601407.us.archive.org/11/items/ms_20220903/MS.json` | ipasearch[-] |  | ? |  | HTTP 200; INVALID: Illegal trailing comma before e; ipasearch:0 apps, failed: Invalid JSON |
| 223 |  | `https://ia601505.us.archive.org/10/items/motoca-store/Motoca%20Store.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: The operation was aborted. |
| 224 |  | `https://ikghd.site/repo.json` | ipasearch[-] |  | ? |  | HTTP 403; NOT-JSON(html/other); ipasearch:0 apps, failed: HTTP 403 |
| 225 |  | `https://madari.media/nightly/repo.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: HTTP 404 |
| 226 |  | `https://nabzclan.vip/repos/esign.php` | ipasearch[-] |  | ? | PIRACY (dead) | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: HTTP 404 |
| 227 |  | `https://raw.githubusercontent.com/arichornloverALT/arichornloveralt.github.io/main/apps2.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 228 |  | `https://raw.githubusercontent.com/sinceohsix/lcdl-repo/refs/heads/main/repo.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 229 |  | `https://raw.githubusercontent.com/ssalggnikool/.github/refs/heads/main/b.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 230 |  | `https://repo.starfiles.co` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: HTTP 404 |
| 231 |  | `https://repo.zsign.app/repo.json` | ipasearch[-] |  | ? |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: The operation was aborted. |
| 232 |  | `https://tweakrain.pages.dev/ios/altstore.json` | ipasearch[-] |  | ? |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 233 |  | `https://www.sachcharak.com/esign/repo/RAK.json` | ipasearch[-] |  | ? |  | HTTP 200; INVALID: Illegal trailing comma before e; ipasearch:0 apps, failed: Invalid JSON |
| 234 |  | `https://delvek.net/repo.json` | ipasearch[-] |  | ? |  | HTTP 200; INVALID: Illegal trailing comma before e; ipasearch:0 apps, failed: Invalid JSON |
| 235 |  | `https://raw.githubusercontent.com/Xiseous/Telos/main/Assets/JSON/store.json` | ipasearch[-] |  | ? |  | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 236 |  | `https://raw.githubusercontent.com/ChuteSpyro/EpicGamesIPA/refs/heads/main/UnofficialEpicGamesIPASource.json` | ipasearch[-] |  | ? |  | HTTP 200; INVALID: Illegal trailing comma before e; ipasearch:0 apps, failed: Invalid JSON |
| 237 | Aidoku | `https://github.com/Aidoku/Aidoku/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:2 apps, online |
| 238 | Alex Tarana | `https://peopledrop.app/apps.json` | alt-pal-collections, alt-pal-trusted, awesome, explore, ipasearch[developer] |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 239 | animeko | `https://github.com/open-ani/animeko/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 240 | AnymeX | `https://github.com/RyanYuuki/AnymeX/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 241 | ApolloPatcher | `https://github.com/ichitaso/ApolloPatcher/releases` | ipasearch[community] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:3 apps, online |
| 242 | app | `https://github.com/Paperback-iOS/app/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 243 | App Testers (alternative URL) | `https://apptesters.org/altstore/` | awesome |  | ? | PIRACY (dead) | HTTP 404; NOT-JSON(html/other); redirect→apptesters.org |
| 244 | App Testers Repo | `https://repo.apptesters.org` | awesome, zeejb |  | ? | PIRACY (dead alias of repository.apptesters.org) | HTTP 000; INVALID: Expecting value: line 1 column  |
| 245 | AppFair | `https://www.appfair.net/fairapps-ios.json` | awesome |  | ? |  | HTTP 000; INVALID: Expecting value: line 1 column  |
| 246 | BHTwitter | `https://github.com/BandarHL/BHTwitter/releases` | ipasearch[community] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:6 apps, online |
| 247 | BlissQuake | `http://blissquake.net/AltStore/source` | awesome, explore, ipasearch[developer] |  | PAL (per list) |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 248 | Boocord | `https://music.boocord.com/altstore/source.json` | explore |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column  |
| 249 | BTLoader | `https://github.com/CloudySn0w/BTLoader/releases` | ipasearch[-] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:2 apps, online |
| 250 | CercubePlusExtra | `https://github.com/Balackburn/CercubePlusExtra/releases` | ipasearch[community] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 251 | Cowabunga | `https://github.com/leminlimez/Cowabunga/releases` | ipasearch[-] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 252 | cranci's repo | `https://www.cranci.tech/PAL.json` | awesome, explore |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column  |
| 253 | Delta | `https://github.com/rileytestut/Delta/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:2 apps, online |
| 254 | EverPwnage | `https://github.com/LukeZGD/EverPwnage/releases` | ipasearch[-] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 255 | Feather | `https://github.com/khcrysalis/Feather/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:4 apps, online; redirect→github.com |
| 256 | FloridaMan Source | `https://floridaman7588.me/altjb/altsource.json` | awesome, ipasearch[-] |  | ? | jailbreak (dead) | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 257 | Folium | `https://github.com/folium-app/Folium/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:0 apps, online |
| 258 | Hi There | `https://seanxu1984.github.io/hithere/source.json` | explore, ipasearch[developer] |  | PAL (per list) |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: HTTP 404 |
| 259 | Kho ứng dụng UCerts | `https://repo.ucerts.io` | ipasearch[-] |  | ? | PIRACY (mega-source; 502 today, UNVERIFIED) | HTTP 502; NOT-JSON; ipasearch:4148 apps, online |
| 260 | LiveContainer | `https://github.com/LiveContainer/LiveContainer/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:2 apps, online |
| 261 | mangayomi | `https://github.com/kodjodevf/mangayomi/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 262 | ManicEMU | `https://github.com/Manic-EMU/ManicEMU/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:2 apps, online |
| 263 | NineAnimator | `https://github.com/SuperMarcus/NineAnimator/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:2 apps, online |
| 264 | NineAnimator Source | `https://altstore.9ani.app` | awesome |  | ? | anime streaming (522) | HTTP 522; NOT-JSON; redirect→9ani.app |
| 265 | Nirvati | `https://ios-cdn.nirvati.eu/manifest.json` | alt-pal-collections, explore, ipasearch[developer] |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: certificate has expired |
| 266 | nuumi | `https://altstore.nuumi.io/source.json` | alt-pal-trusted, awesome, explore, ipasearch[developer] |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 267 | PojavLauncher_iOS | `https://github.com/PojavLauncherTeam/PojavLauncher_iOS/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 268 | Qn_'s AltStore Repo | `https://bit.ly/40Isul6` | awesome, luh-99 |  | ? | tweaked ++ apps (dead) | HTTP 404; NOT-JSON; redirect→raw.githubusercontent.com |
| 269 | QnBlackCat | `https://raw.githubusercontent.com/qnblackcat/AltStore/gh-pages/apps.json` | awesome, ipasearch[-] |  | ? | tweaked ++ apps (dead) | HTTP 404; NOT-JSON; ipasearch:0 apps, failed: HTTP 404 |
| 270 | QnBlackCat (GitHub Pages) | `https://qnblackcat.github.io/AltStore/apps.json` | altsource-viewer, awesome, ipasearch[-] |  | ? | tweaked ++ apps (dead) | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: HTTP 404 |
| 271 | rosiecord | `https://github.com/acquitelol/rosiecord/releases` | ipasearch[community] |  | ? | Discord tweak (GitHub releases pseudo-source) | HTTP 200; NOT-JSON(html/other); ipasearch:24 apps, online |
| 272 | SantanderEscaped | `https://github.com/haxi0/SantanderEscaped/releases` | ipasearch[-] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 273 | SideStore | `https://github.com/SideStore/SideStore/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 274 | SpotC-Plus-Plus | `https://github.com/SpotCompiled/SpotC-Plus-Plus/releases` | ipasearch[community] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:0 apps, online |
| 275 | SpotveeC | `https://github.com/SpotCompiled/SpotveeC/releases` | ipasearch[community] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:0 apps, online |
| 276 | Starfiles Community Repo | `https://repo.starfiles.co/public?gbox` | awesome, zeejb |  | ? | PIRACY (dead) | HTTP 404; NOT-JSON(html/other) |
| 277 | Stephen's Apps (StikDebug & Mo | `https://stikdebug.xyz/apps.json` | awesome, explore |  | PAL (per list) |  | HTTP 404; NOT-JSON(html/other) |
| 278 | Streamer | `https://github.com/StreamerApp/Streamer/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:4 apps, online |
| 279 | TrollApps | `https://github.com/TheResonanceTeam/TrollApps/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 280 | TTJB IPA Repo | `https://ipa.thuthuatjb.com/repo` | ipasearch[-] |  | ? | PIRACY (mega-source; HTML today, UNVERIFIED) | HTTP 200; NOT-JSON(html/other); ipasearch:8731 apps, online; redirect→ipa.thuthuatjb.com |
| 281 | Tweaked-iOS-Apps | `https://github.com/purp0s3/Tweaked-iOS-Apps/releases` | ipasearch[-] |  | ? | tweaks (GitHub releases pseudo-source) | HTTP 200; NOT-JSON(html/other); ipasearch:22 apps, online |
| 282 | URnetwork | `https://bringyour.com/altstore/source.json` | alt-pal-trusted, awesome, explore, ipasearch[developer] |  | PAL (per list) |  | HTTP 404; NOT-JSON(html/other); ipasearch:0 apps, failed: The operation was aborted.; redirect→ur.io |
| 283 | UTM | `https://github.com/utmapp/UTM/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:9 apps, online |
| 284 | WEEX - Buy Bitcoin & Crypto | `https://apk.wxio.site/PALSource02.json` | awesome, explore, ipasearch[developer] |  | PAL (per list) |  | HTTP 000; INVALID: Expecting value: line 1 column ; ipasearch:0 apps, failed: Unable to connect. Is the comp |
| 285 | WhatsApp-Watusi-Restore | `https://github.com/iammanpreetsingh/WhatsApp-Watusi-Restore/releases` | ipasearch[-] |  | ? | tweaks (GitHub releases pseudo-source) | HTTP 200; NOT-JSON(html/other); ipasearch:15 apps, online |
| 286 | winston | `https://github.com/lo-cafe/winston/releases` | ipasearch[developer] |  | ? |  | HTTP 200; NOT-JSON(html/other); ipasearch:1 apps, online |
| 287 | zxcvbn AltStore Source | `https://aio.zxcvbn.fyi/r/repo.altstore.json` | awesome |  | ? |  | HTTP 000; INVALID: Expecting value: line 1 column  |
