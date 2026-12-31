# Exam Atlas

> **The quiet map for Indian careers & exams.**  
> A distraction-free, Classic Ink & Paper career decision guide built for Indian students and families—featuring interactive notebook-tree flowcharts, live eligibility checks, category-wise attempt calculators, and personal decision tracking across 30 high-demand sectors.

---

## Why Exam Atlas?

Most Indian exam portals are cluttered ad-farms built for SEO clicks rather than helping a student or parent actually decide what to pursue. **Exam Atlas** is not a coaching or study platform—it is a calm, handbook-style decision compass.

---

## Core Features

* **30 High-Demand Sectors (Tiered Rollout):** Organized into four clear groups (*Core Government & Public Service*, *Finance, Business & Corporate*, *Tech, Engineering & Industrial*, and *Science, Health & Creative*).
  * **Tier 1 (Full Verified Roadmaps):** Deep, structured paths for flagship exams including UPSC CSE, State PSC, SSC CGL, SBI PO, IBPS PO, RBI Grade B, CA, CAT, RRB NTPC, GATE, NEET UG, CLAT, and CDS/AFCAT.
  * **Tier 2 (Honest Coming Soon Queue):** Unpopulated paths display a clean `Roadmap Coming Soon` badge with a one-click **`Request this exam`** button saved to Firestore.
* **Dual Exploration Modes:**
  * **Jobs to Exams:** Pick a target career to view its complete multi-stage journey (e.g., *CA Foundation → Intermediate → Articleship/SPOM → Final*).
  * **Exams to Jobs (Reverse Match):** Pick an exam to see every career role it unlocks.
* **Interactive Notebook-Tree Flowcharts:**
  * Clean, hierarchical top-to-bottom SVG/CSS trees with crisp downward connector arrows.
  * **Click-to-Drill-Down:** Click any stage inside a career roadmap (e.g., *CA Foundation*) to open that exam's full paper breakdown, syllabus list, registration window, and passing rules.
  * **Expand to Full Page:** Distraction-free full-screen view with `Esc` key support.
  * **Story-Style Reality Checks:** Click any stage or paper card to read a plain-English reality check.
* **Live Eligibility & Attempts Calculator:**
  * Set your age, qualification, stream, and category (**General, EWS, OBC, SC, ST, PwBD**) once in the **About You** strip.
  * Displays personalized eligibility badges (never hiding restricted careers—ineligible roles remain readable with an explanation).
  * Tracks **Attempts Already Used** and shows **Which Runs Out First: Age or Attempts?** across every exam.
* **"Day in the Life" Snapshots:** Honest 2-line cards describing what each role actually feels like beyond official job descriptions.
* **Decision Tracking, Applied Notes & Exam Cart:**
  * Bookmark paths as **Considering**, **Target 2027**, or **Ruled Out**.
  * Log personal application notes (registration ID, date, center preference, reminders).
  * Add upcoming exams to your **Exam Cart** for live countdowns and in-app/browser deadline notifications.
* **Optional BYOK Official Notice Check:** Works completely out of the box with verified cached data. Power users can optionally add their own Gemini API key (stored strictly in local browser storage) to check official portals for fresh notices without overwriting shared verified data.
* **Interactive Labrador Companion:** A free-roaming, 3D-feeling yellow Labrador puppy (`dog-run.png`, `dog-excited.png`, `dog-sit.png`) that guides interactions, fetches clicked tabs/cart items, and can be paused or woken anytime from the navbar.
* **Firebase Authentication:** Full sign-in via **Google**, **Email & Password** (with password reset), and **Phone Number (OTP)**, plus a local **Guest Preview Mode**.

---

## Visual Theme ("Classic Ink & Paper")

| Token | Hex | Usage |
| :--- | :--- | :--- |
| Warm Parchment | `#F9F7F2` | Main app background |
| Paper White | `#FFFFFF` | Cards, modals, flowcharts |
| Hairline Stone | `#E2DDD3` | 1px solid borders |
| Deep Navy Ink | `#1C2A39` | Primary text, headings, CTAs |
| Muted Sage | `#E3EADD` | Eligible badges, positive states |
| Muted Rose | `#F5E6E6` | Restricted badges, inline errors |

* **Typography:** `Merriweather` (headings & logo title) + `Inter` (body text, badges, flowchart nodes).

---

## Tech Stack

* **Frontend:** React, TypeScript, Tailwind CSS
* **Animations:** Framer Motion, CSS 3D Perspective & Transforms
* **Icons:** Lucide React
* **Auth & Database:** Firebase Authentication & Cloud Firestore
* **Optional AI Sync:** `@google/genai` (BYOK client-side Google Search grounding)
* **Deployment:** Vercel
