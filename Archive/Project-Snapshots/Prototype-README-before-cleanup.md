# Scour application prototype v2

25 application pages and 50 dedicated fictional school URLs. Start with index.html, use Explore schools, and follow an institution to its full school page. The screen directory opens from the top preview banner; mobile users can access it in the footer.

The design includes discovery, AI conversation, guided needs, shortlist, comparison, visit checklist, guides, coverage, reports, school claim/entry, school dashboard/editors/submissions and administrator review/import/correction pages.

## Run

For reliable state across pages, serve this folder with a local HTTP server and open index.html. The current desktop preview is http://127.0.0.1:8765/Scour_Prototype_v2/index.html. The server serves the workspace outputs folder on localhost only. Direct file opening may have browser-specific storage restrictions.

No package installation or build is needed. Shared assets: styles.css, app.js and data.js. Institution routes are in schools/. All facts, profiles and costs are fictional. AI and identity/review/contact services are simulated; no application is sent and no admission is decided.

Selections, example needs, proposals/publications, visit checks and reports persist in session storage in the current browser tab. Settings → Reset preview clears this state. Use fictional input only. Photos and fonts request external Unsplash and Google Fonts services; the prototype is not fully offline.

Production design is in Scour_Application_Design_Blueprint_v2.docx and Scour_Design_Research_and_Direction_v2.docx beside this folder in the design package. The previous tiny v0.1 preview is superseded for visual/screen design. Earlier architecture/data drafts remain background, subject to review.
