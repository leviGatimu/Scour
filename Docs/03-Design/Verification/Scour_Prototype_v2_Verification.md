# Scour v2 verification

5 October 2026 · design prototype, not production acceptance

- 161 primary browser assertions passed: 25 application routes rendered headings/main; all 50 individual school URLs returned the correct institution; responsive overflow checks at 360/768/1024/1440px; search, missing costs, exact budget boundary, comparison limit, shortlist navigation, school-section deep linking/back, AI clarification, reviewed fee publication, safe report text and invalid CSV header handling.
- 45 additional audit assertions passed: 33 unique internal links inspected, malformed cost URLs, blank school-name rejection, gallery/title separation, reduced motion, landscape, a root-font scaling probe and five chosen normal-text colour-pair contrast checks.
- Zero recorded JavaScript runtime errors in the primary run. Remote imagery is illustrative and may fail independently; a fallback hides broken image glyphs.
- Home, discovery, school detail, AI, comparison, school workspace and review views inspected. Phone home and school layouts inspected. A vertical gallery overlap found in visual QA was fixed; page-gutter consistency was also corrected.
- New Word documents exported with hidden Word COM and rendered with pypdfium2. Blueprint 18 pages; research/direction 3 pages. All 21 pages inspected. One grammar correction was re-exported. Output/project copies and ZIP contents verified.

## Limits

No live AI benchmark, production authentication/authority check, real data accuracy test, qualified language review, WCAG conformance audit, load/cost evaluation, actual-device network test, real import validation/publication, backup restore or user interview was performed. Source rights, first release journey and approved processing/vendor arrangement remain open. Prototype roles are openly simulated.

The text-scaling probe does not prove real assistive-system font scaling. Route counts do not mean 75 distinct layouts: 50 school pages use a common institution template with unique fixture records.
