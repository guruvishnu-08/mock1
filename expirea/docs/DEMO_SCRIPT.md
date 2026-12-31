# Expirea — 3-Minute Demo Script

1. **0:00–0:30 — Landing & Disclaimer**
   - Open `/` while logged out.
   - Highlight the calm mobile-first design, dark/light theme toggle, and non-government disclaimer in the footer.
   - Point out that every seeded rule displays an **Unverified** badge and Expirea never collects ID numbers or scans.

2. **0:30–1:00 — Browse, Filter & URL State**
   - Open `/documents`, search for `passport`, switch category filters, and copy the URL.
   - Reload or open in a new tab to show the exact filtered results restore from the URL.
   - Open `/documents/passport`, check off step 1 & step 2, reload the page, and show checklist progress persisted.

3. **1:00–1:30 — Side-by-Side Compare**
   - Add two documents to Compare and visit `/compare`.
   - Toggle **Differences only**, resize to mobile width to show stacked cards, and save an immutable comparison snapshot to **Records**.

4. **1:30–2:15 — Track Dates, Reminders & "What should I do?"**
   - Sign in, visit `/assistant` ("What should I do?"), pick a document and enter an expiry date to show deterministic status branching (no AI advice).
   - Visit `/my-documents` to view status badges (`Expired`, `Urgent`, `Upcoming`, `Valid`), configure offsets (`90, 30, 7`), and download the `.ics` calendar file.

5. **2:15–2:40 — Records, CSV & Privacy**
   - Open `/records`, show the immutable comparison snapshot, and click **Export CSV** (formula-safe escaping).
   - Open `/privacy` to show JSON data export and permanent account deletion.

6. **2:40–3:00 — Admin Review Queue & Verification Guard**
   - Sign in as admin, visit `/admin`.
   - Open the **Review queue** (unverified & stale >180 days), attempt verifying with a `sourceUrl` + `lastVerified` date, and show the **Audit log** recording every change.
