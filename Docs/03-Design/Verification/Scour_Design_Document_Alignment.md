# Scour design document alignment

6 October 2026. Updated four existing Word and editable-text pairs; originals are preserved in Archive/Package-Snapshots/Scour_Design_Documents_before_UI_Alignment_2026-10-06.zip.

- Application design blueprint version 0.3: current palette/type, page families, home sentence/presets, editable search states, partial evaluation, needs confirmation, profile order, journey/workspace navigation, Skoo and motion boundaries.
- Design research and direction version 0.3: accepted reference and decisions, workflow changes, evidence and remaining usability work. Historical research references retain their original access dates.
- Architecture and flows version 0.2: current entry/search journey, status/cancellation/version boundary, partial consent and Skoo implementation boundary.
- Database and API design version 0.2: typed current needs, unsupported/partial evaluation scope, stale response protection, private text and truthful status contract. No executable schema or backend was implemented.

Supporting MASTER, Search-Experience, D-Brand-Redesign and phase navigation were aligned. Retired H/cobalt references are labeled historical; current identity is D / Skoo. Twenty-four Skoo poses are still illustrations; neutral SVG use is implemented, expression switching and animation are not.

Verification: all four Markdown/Word body contents match exactly after formatting normalization; Word packages pass ZIP integrity checks; all eight files share the same underlying files in Downloads. Native Word exported PDFs from an isolated empty application instance. Bundled PDFium rendered 26 final pages: blueprint 16, research 4, architecture 3 and API 3. Every final page was visually inspected. Table header pagination and sparse trailing pages were corrected; no clipping, overlap or orphan table headers remain. Internal evidence is in work/Design-Document-QA/Verification.json.

The standard render_docx.py failed because soffice.exe is unavailable. Native Word export provided the layout verification instead. No new browser tests were needed because this task changed documentation only; the 449 prior browser checks remain referenced evidence, not tests rerun in this task. Local usability studies, complete accessibility validation, real data and production services remain open. Development remains on hold.
