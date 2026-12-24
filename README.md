# Campbell River Astronomy Club website

The official website of the Campbell River Astronomy Club, Campbell River, British Columbia.

Live site: https://campbell-river-astronomy-club.github.io

## What is here

| Path | Page |
| --- | --- |
| `index.html` | Home |
| `events.html` | Events and the 12-month sky calendar |
| `conditions.html` | Live sky conditions and the observing score |
| `sky-this-week.html` | This week’s sky: best night, Moon, planets, targets |
| `join.html` | Membership and the Telescope Loan Program |
| `gallery.html` | Member photo gallery |
| `publications.html` | Ingress magazine and the newsletter |
| `publications/` | Magazine reader pages, page images and PDFs |
| `about.html` | About, partners, contact and credits |
| `account/` | Member account (sign in, email settings) |
| `server.json` | Current address of the club server, updated automatically by the server |
| `ingress/` | Project Ingress: overview, transit planner, photometry lab, open roles |
| `privacy.html`, `cookies.html`, `terms.html`, `accessibility.html` | Policies |
| `assets/` | Styles, scripts, fonts and images |

The site is plain HTML, CSS and JavaScript with no build step needed to host it.
It sets no cookies and loads no analytics.

## Updating

- **Photos:** add the full image to `assets/img/photos/` and a smaller copy (about 720 px) to `assets/img/thumbs/` with the same file name, then add it to the gallery list.
- **Text:** edit the HTML file for the page.

Version 2.0, December 12, 2026. Built by SCODE.

## Forms

Forms post to a Google Apps Script web app in the club's Google account (set `FORMS_URL` in `assets/js/site.js`). It saves each submission to the club's Google Sheet, emails a confirmation from the club Gmail, and notifies the organizers. Until `FORMS_URL` is set, forms fall back to Formspree.

## Version history

- 3.5 (December 23, 2026): Sponsor page and sponsor spots taken down until the server form is ready. The finished version is saved on the `sponsors` branch.
- 3.4 (December 23, 2026): The home page sponsor section is now a compact strip higher up the page, with current sponsors and a Become a sponsor button.
- 3.3 (December 23, 2026): Sponsor page (sponsor.html) with four levels, a live preview of a business name or logo, the 2027 goal and an enquiry form (posts form=sponsor to the club server). SCODE Technologies added as a sponsor. Sponsor spots on the home, About and Events pages, and a footer link on every page.
- 3.2 (December 23, 2026): Square corners on every page to match the rest of the design (real circles, such as the Moon and the eyepiece view, stay round). Sky guide charts and the sky map now place every name inside the chart, clear of buttons and other names, on any screen size. The “Up tonight” curve stays in its box, and faint nebulae show a club photo in the last step instead of an almost black circle.
- 3.1 (December 23, 2026): 24 more sky guides (25 in all) with a page to browse them (objects/), linked from the menu, home page, sky map, gallery, Plan my night and This week’s sky. New site search in the header (also / or Ctrl+K), with typo help and everyday words; it runs in the browser and sends nothing. Guides come from tools/guides_data.py through tools/build_guides.py. Run tools/build_search.py after editing pages so search stays up to date.
- 3.0 (December 23, 2026): New Plan my night (plan.html): choose your gear, night and time, and get a timed list of targets with step-by-step directions, a sky map, the Environment Canada cloud forecast and a red screen for outside. New object guide pages, starting with the Orion Nebula (objects/orion-nebula.html). Small Plan my night strip on the home page. Times now use a fixed UTC-7, since B.C. no longer changes its clocks. Weather alerts for the mainland coast no longer appear. The new pages use assets/js/guide.js, assets/css/guide.css and assets/data/guide.json.
- 2.18 (December 17, 2026): The “Tonight over Campbell River” banner now uses the same Environment Canada GEM forecast as the rest of the weather, so its cloud and conditions match the Now card and observing score.
- 2.17 (December 17, 2026): Aurora card reads solar wind from NOAA’s real-time feed for the active spacecraft (now SOLAR-1, as SpaceWeatherLive uses), shows when and where it was measured, and lines the Kp period up with NOAA’s 3-hour blocks.
- 2.16 (December 17, 2026): Simpler sky map (fewer, dimmer stars; main objects only until zoomed in; bigger symbols), search for objects, Messier/NGC numbers, named stars and planets, Linden’s Pleiades as its main photo, Pleiades listed as an open cluster. Aurora card uses the same NOAA solar wind feed as SpaceWeatherLive (active spacecraft only) and shows Kp in standard notation with its 3-hour period. Home feature redesigned as a full-width band over Cal Dawson’s Orion Nebula.
- 2.15 (December 17, 2026): Sky map fixes: correct ground when looking high (no more black screen with a strip), zoom to about 25×, more objects shown when zoomed, compact phone controls. Aurora card falls back to NOAA’s real-time solar wind feed and hides missing readings. Les Disher’s photo relabelled as the Cone Nebula (NGC 2264). Cleaner, smaller home page feature for the sky map.
- 2.14 (December 17, 2026): New interactive sky map (sky-map.html): stars, constellations, the Milky Way, planets, the Moon and about 740 deep-sky objects for Campbell River, with equipment filters, details and club photos for each object, and a ranked list of tonight’s best targets. New live aurora card on Sky Conditions with plain-language explanations. Home page feature for the sky map. Data from d3-celestial (BSD-3-Clause), built by src/skymap_data.py.
- 2.13 (December 17, 2026): Compact redesign of the Tonight panel: summary with current weather, score and quick links beside four tiles for sunset, darkness, Moon and planets. Fixed the panel showing the previous night’s date in the morning before sunrise.
- 2.12 (December 17, 2026): New weather section on Sky Conditions in the style of a phone weather app: current conditions over a live sky, an animated wind map of Vancouver Island, one chart card that switches between temperature (actual or feels like), cloud, rain, wind and humidity with past hours, now, highs and lows marked, and rain totals for the last and next 24 hours. Coastline from Natural Earth.
- 2.11 (December 14, 2026): Added Les Disher’s Lobster Claw Nebula (Sh2-157) to the gallery.
- 2.10 (December 14, 2026): Environment Canada colour-coded weather alerts for Campbell River shown under the header on every page; forecasts now use Environment Canada’s HRDPS and GEM models; new Night forecast on Sky Conditions with 48-hour charts for cloud by height, temperature and dew point, wind, rain and humidity.
- 2.9 (December 12, 2026): the account page no longer shows a newsletter switch (the newsletter is sent from the club list; reply “unsubscribe” to stop it).
- 2.8 (December 12, 2026): member sign-in button in the header and a member feature on the home page; This week’s sky linked from the Tonight strip; Newsletter No. 4 updated with member accounts and alerts, This week’s sky, a Cal Dawson photo spotlight, the Facebook group, plans for 2027 and a note about the new email system.
- 2.7 (December 12, 2026): member accounts with email-link sign-in and email settings (newsletter, This week’s sky, clear-sky and aurora alerts); forms go to the club’s own server, found through `server.json`, and are saved on the device and sent later when the server is off overnight; privacy and storage notices updated.
- 2.6 (December 12, 2026): nine photos by Cal Dawson (North America, Orion, Pleiades, Jupiter, Horsehead, Elephant’s Trunk, Eastern Veil, Crescent, Andromeda), replacing his three older, smaller copies; weekly targets with more than one club photo now rotate between them each week.
- 2.5 (December 12, 2026): six new photos by Linden Schulz (Heart and Soul mosaic, Crescent Nebula, Pleiades, Triangulum Galaxy, Leo Triplet, first quarter Moon); This week’s sky now shows club photos for these targets and adds the Crescent Nebula.
- 2.4 (December 12, 2026): observing score out of 10 with hourly bars, factor breakdown and a seven-night outlook; new This week’s sky page with the best night, the Moon, planets, six targets filtered by gear, events and a weekly tip; score shown on the Tonight strip; Moon rise and set times now match the current night.
- 2.3 (December 12, 2026): smoother live sky on the Tonight strip, redrawn on a canvas in the style of a phone weather app, with soft cloud banks, falling rain streaks, drifting snow and twinkling stars; pauses when off screen.
- 2.2 (December 12, 2026): the Tonight strip shows the current weather in Campbell River, with a matching animated sky (stars, blue sky, cloud, rain, snow, fog or storm).
- 2.1 (December 12, 2026): Facebook group section on the home page and links on Join, Events and the footer; cloud forecast now lists tonight first in date order and skips hours that are over; the Clear Sky Chart reloads a fresh copy on every visit and every 15 minutes.
- 2.0 (December 12, 2026): built-in membership, telescope loan, contact and application forms with email confirmations; Publications section with the Ingress magazine reader and newsletter archive; new photos and videos; colour-coded sky calendar; removed the opening splash.
- 1.0 (December 12, 2026): first release.

© 2026 Campbell River Astronomy Club. All rights reserved. See `LICENSE`.
