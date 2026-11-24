# Phase 4 Development

The founder requested full Scour development on 13 October 2026, including referral/commission administration and teacher recruitment. This folder contains the development instructions; this prompt-editing task did not implement or deploy the app.

## Current frontend rebuild instruction

The founder accepted the complete page/journey map on 14 October and requested a full restart of the frontend and user experience. Use this prompt for that work. Earlier frontend polish/layout-preservation prompts are superseded; backend requirements and contracts remain applicable.

- [Complete frontend and UX rebuild prompt](Scour_Claude_Frontend_Restart_Prompt.md)
- [Accepted page and journey basis](../03-Design/Scour_Page_and_Journey_Map.md)
- [Rebuild plan, completion matrix and report](Scour_Frontend_Rebuild_Plan_and_Report.md) — executed 14 October 2026; supersedes `Scour_UI_Pages_Plan_and_Report.md`.

## Previous prompts and product references

- [UI only visual polish prompt](Scour_Claude_UI_Visual_Polish_Prompt.md) — superseded for the current frontend rebuild; retained as prior feedback.
- [Complete pages and UI prompt](Scour_Claude_UI_and_Pages_Prompt.md)
- [Full Claude development prompt](Scour_Claude_Development_Prompt.md)
- Read the current PRD, original contracts and FR17-FR32 module additions before implementation.

The prompt specifies TypeScript, Next.js, Tailwind and the founder's existing Supabase project. It includes fifteen phases, safe existing-project migration rules, private role/file boundaries and empirical acceptance gates. Commercial terms, AI provider credentials and real-processing/release readiness remain separate from development scope. Server secrets belong only in ignored local configuration; none are stored here.

The pages/UI prompt resumes the existing web app and tested local module schema. It specifies public/auth/family/teacher/school/staff pages, backend wiring, role checks, interaction states and empirical UI verification. Its creation does not claim that missing APIs or pages were implemented.
