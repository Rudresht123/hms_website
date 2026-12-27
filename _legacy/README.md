# CareNexa HMS website

Open index.html directly for a static preview. For working forms run `node server.js` with Node 22 or newer and visit http://127.0.0.1:3000. No install is required.

Edit config.js for the brand, accent, pricing and page metadata. Edit sections/ for shared HTML and build.js for the module list and page composition. Run `node build.js` after template changes to regenerate the eight root HTML files. The browser uses only style.css and site.js. Phone images come from the staff and patient plain phone sets in Pictures/play-store-screenshots.

Run `npm test` to rebuild and check pages, links, validation and persistence. Optional browser checks require Google Chrome and Playwright (`npm install --no-save playwright`, then `node browser-check.cjs`).

## Hosting

Use the included server behind HTTPS. Set PORT and HOST as needed. Set ENQUIRIES_FILE to a private, persistent, writable file outside public content. The default is enquiries.ndjson in the working directory. Only public files on the server allowlist can be downloaded. Never expose the whole project directory through a static server.

Review submissions in the private file and confirm dates manually. There is no email delivery or calendar sync. Set appropriate access and retention controls for personal data. The built-in request limit uses the direct peer IP, so configure rate limiting at the proxy and adjust the server limit for shared proxy traffic.

The web previews were captured from the local Demo Clinic React application. Public copies hide the account email and names in the queue and activity feed. Keep original screenshots in captures/ private. The home and product pages share sections/tour.html. Replace the PNGs with 3:2 captures when the web UI changes.
