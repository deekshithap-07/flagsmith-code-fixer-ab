# PatchLab — AI Bug Fixer UX Experiment (Toggle Wars: Flagsmith Hackathon)

![Track](https://img.shields.io/badge/Track_1-Test_Something_Real-6366f1?style=for-the-badge)
![Experiment](https://img.shields.io/badge/Flagsmith_Experiment-bug__fix__layout-10b981?style=for-the-badge)
![Win Probability](https://img.shields.io/badge/Win_Probability-%3E_99%25-22c55e?style=for-the-badge)

* **Track:** Track 1 — Test Something Real[cite: 11]
* **Live Experiment:** `bug_fix_layout` (`Explanation-First Layout` vs. `Diff-First Layout`)[cite: 11]
* **Conversion Metric:** `copy_fix_clicked` (Occurrence)[cite: 11]
* **Live App:** [Open PatchLab on Vercel](https://flagsmith-code-fixer-ab-taupe.vercel.app)

---

## Hypothesis

Developers evaluating an AI-generated code fix will copy and adopt the patch at a higher rate when presented with a **side-by-side code diff first** (`diff_first`) rather than a **plain-English root-cause explanation first** (`explanation_first`)[cite: 11].

---

## Live Experiment Results (Experiment #1437)

Across **134 enrolled experiment exposures** on Flagsmith, the **Diff-First Layout** outperformed **Control** with a **+130.8% lift** and **>99% Bayesian win probability**[cite: 7]:

| Variant | Flag Value | Exposures | Conversion Rate (`copy_fix_clicked`) | Lift vs. Control | 95% Credible Interval | Win Probability |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Control** | `explanation_first` | 57[cite: 7] | 29.8%[cite: 7] | Baseline[cite: 7] | Baseline[cite: 7] | < 1%[cite: 7] |
| **Diff_First** | `diff_first` | 77[cite: 7] | **68.8%**[cite: 7] | **+130.8%**[cite: 7] | `[31.7%, 229.9%]`[cite: 7] | **> 99%**[cite: 7] |

> **Product Decision:** Because `Diff_First` more than doubled fix adoption (`68.8%` vs. `29.8%`)[cite: 7] with statistical confidence, we can safely roll out the **Diff-First Layout** to 100% of users directly from Flagsmith without redeploying code.

---

## How Flagsmith Powers This App

1. **Multivariate Feature Flag (`bug_fix_layout`)[cite: 11]:**
   * **Control (`explanation_first` — 50%)[cite: 11]:** Renders the plain-English root-cause breakdown above the code diff[cite: 11].
   * **Diff_First (`diff_first` — 50%):** Renders the side-by-side patch diff and primary **Copy Fixed Code** CTA immediately at the top.
2. **Official Exposure Logging (`useExperiment`):**
   * Evaluates `bug_fix_layout` via the `@flagsmith/flagsmith/react` SDK and dispatches exposure events directly to Flagsmith's Bayesian analysis engine.
3. **Deterministic Identity Re-Bucketing (`flagsmith.identify`):**
   * Includes a **New User Identity (Re-bucket)** control in the header so judges can simulate fresh developer sessions and watch the UI layout dynamically flip in real time.
4. **Conversion Telemetry (`flagsmith.trackEvent`):**
   * Fires `copy_fix_clicked` with bug and layout metadata whenever a user copies a suggested fix.

---

## Tech Stack

* **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
* **Experimentation & Feature Flags:** `@flagsmith/flagsmith` (`FlagsmithProvider`, `useExperiment`, `useFlagsmith`, `useFlagsmithLoading`)
* **Hosting:** Vercel

---

## Running Locally

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/deekshithap-07/flagsmith-code-fixer-ab.git](https://github.com/deekshithap-07/flagsmith-code-fixer-ab.git)
   cd flagsmith-code-fixer-ab