# Scour application design prototype

26 application pages and 50 fictional school profiles. Current D redesign uses teal/cream/coral, the guide mascot, and task-specific layouts throughout. AI, school records, authentication and publication are simulated. Production development remains on hold.

Run from the root with:
```powershell
python -m http.server 8766 --bind 127.0.0.1 --directory Docs/03-Design/Prototype
```

Open http://127.0.0.1:8766/. Reuse the existing server if running. Port 8765 may show a historical export. No build/install needed.

brand-design.css/js supply the current design layer. styles.css/experience.css retain base components; app.js retains school/workspace behavior; experience.js retains simulated search; data.js holds fictional records. All shells load the layer; school paths use ../. Local logo/mascot/favicon SVGs are in assets. Photos/fonts remain remote.

Preserve form IDs/names and matching/review contracts when editing structure. Keep unknown fees, source periods, clarification/partial consent, cancellation/history, keyboard and reduced-motion behavior. Current decisions: ../Design-System/pages/D-Brand-Redesign.md. Evidence: ../../../outputs/D-Brand-Redesign and ../Verification/Scour_D_Redesign_Verification.md.

Use fictional needs only. Settings clears tab-local data. No real contacts, ads or production services connected.
