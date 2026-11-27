# PatchLab — AI Bug Fixer UX Experiment (Toggle Wars: Flagsmith Hackathon)

**Track:** Track 1 — Test Something Real  
**Live Experiment:** `bug_fix_layout` (`Explanation-First Layout` vs. `Diff-First Layout`)  
**Conversion Metric:** `copy_fix_clicked` (Occurrence)

---

## Hypothesis
Developers evaluating an AI-generated code fix will copy and adopt the patch at a higher rate when presented with a **side-by-side code diff first** (`diff_first`) rather than a **plain-English root-cause explanation first** (`explanation_first`).

---

## How Flagsmith Powers This App
1. **Multivariate Feature Flag (`bug_fix_layout`):**
   - **Control (`explanation_first` — 50%):** Renders the plain-English root-cause breakdown above the code diff.
   - **Diff_First (`diff_first` — 50%):** Renders the side-by-side patch diff and primary **Copy Fixed Code** CTA immediately at the top.
2. **Identity & Exposure Tracking:**
   - Each developer session is assigned a persistent unique `identity` via `@flagsmith/flagsmith` (`enableEvents: true`).
   - Rendering the active layout calls `useExperiment('bug_fix_layout')` to log exposure events per identity.
3. **Conversion Event Tracking (`copy_fix_clicked`):**
   - Clicking **Copy Fixed Code** triggers `flagsmith.trackEvent('copy_fix_clicked')` with bug and variant metadata, feeding Flagsmith's Bayesian experimentation engine.

---

## Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS
- **Feature Flags & Experimentation:** Flagsmith (`@flagsmith/flagsmith`)

---

## Run Locally

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/deekshithap-07/flagsmith-code-fixer-ab.git](https://github.com/deekshithap-07/flagsmith-code-fixer-ab.git)
   cd flagsmith-code-fixer-ab