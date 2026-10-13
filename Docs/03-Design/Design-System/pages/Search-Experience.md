# Scour home and search experience

Design revision: 6 October 2026. This updates the interactive prototype; production development remains on hold.

## Direction

Current direction is the founder-approved D reference: cream surface, teal landscape, coral action with dark text, navy ink, Nunito headings and Manrope body. The mascot is Skoo. Home sentence input, editable presets and education-stage links lead to /search/. This supersedes the old H hand-and-seed identity and cobalt styling. Keep predictable feedback and easy iteration; do not copy another product’s identity.

UI/UX Pro Max and Frontend Design guidance supported progress, recovery and reduced motion. Magic component tools were unavailable. Current brand-design.css/js extend the existing static prototype; matching behavior remains in app.js and experience.js.

## Journey

1. Home sentence, preset selections or education-stage link become an editable request at `/search/`. Presets provide starting text, not a fixed category.
2. The request is visible and editable before, during and after search. Ctrl/Cmd + Enter submits it; Enter retains textarea editing behavior.
3. A centered status view demonstrates reading the request, checking the fictional records, checking costs/periods and preparing options.
4. Results explain the evaluated match, separate missing required fees and link to dedicated school profiles, shortlist and comparison.
5. Missing details trigger clarification. Unsupported/unrecognized needs require explicit consent before showing partial matches; they remain visible and unassessed.

The trailing slash is the static directory route, compatible with the local HTTP server. Demo query parameters preserve the submitted sentence, including q/run/partial. Use fictional inputs only; URLs can remain in history and logs. Production must keep private text out of query strings and use safe filters or an appropriate opaque reference. Browser back restores it; cancelled searches remain idle on reload. In-flight edits/cancellation invalidate old completion callbacks.

## States and motion

Idle, progress, clarification, confirmed results, partial results, unknown-fee group, no matching facts/coverage, cancellation and retry. Loading messages are polite live text outside the busy results region. Results heading receives programmatic focus. Existing interactive focus rings, keyboard navigation and mobile dialog Escape remain available.

Motion conveys the transition: one orbit indicator, a short stage entrance and a restrained results reveal. Reduced motion disables animation and staged waits. Prototype phase timing demonstrates the interaction; production must attach statuses to actual work and must not carry over artificial waiting.

## Matching boundaries

The prototype uses 50 fictional records and a bounded English-language parser. It is not a live AI or government database integration. It checks education level, example area, day/boarding mode, one school type and known compulsory costs for the stated period. Unknown required fees are never zero. Exact budget boundaries pass. Different periods are not converted. Programme, eligibility, accessibility/support and travel requirements remain unassessed; unfamiliar requirements are not silently treated as met. A real model, validated tools and all production/privacy/security requirements remain future work.

## Assets and maintenance

Current identity uses assets/scour-guide.svg and scour-icon.svg, mirroring the clean D redraw/app tile in Branding/Official. The old scour-logo.png/H mark is historical. Skoo’s 24 still expression references in Branding/Mascot are not yet integrated or animated. Stock images and fonts remain external and illustrative.

Both pre-search and pre-D snapshots are preserved in Archive/Package-Snapshots. Current reports and screenshots are in outputs/D-Brand-Redesign: 449 checks passed across three suites. The two main Word/Markdown design documents now record the current visual and workflow revision; architecture/API drafts include search version, partial evaluation and privacy boundaries. Production remains on hold.
