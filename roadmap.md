# Profile decision pills
- [x] Use restrained green/red glass capsule actions in the shared profile and reveal only after its end is visible.
- [x] Verify scroll reveal, per-profile reset, hover colors and presenter demo into Focus chat at 1280x1800 and 390x844; 14 targeted regression tests pass. Browser checks use guest screens, not authenticated accounts or physical phones.

# Sprint 5
- [x] SCRUM-46: Add a tunable semantic cutoff, accurate empty-drop states and campus sharing; leave cadence for SCRUM-56.
- [ ] SCRUM-46: Verify cutoff with a staged test drop and signed-in queue; blocked: test-account creation fails, and live drop would affect real students.
- [x] Guest-only skip/sample data; drop-state landing; Pacific countdown auto-opens queue.
- [x] Exit + recalibrate feedback steers nightly scoring.
- [x] Loom+ "Why you matched" locked breakdown.
- [ ] Real end-to-end test with two non-admin student accounts (needs two real .edu signups).

# SCRUM-54: Mobile welcome before auth
- [x] Add campus-photo cover with Join and Sign in destinations, legal links and quick motion.
- [x] Preserve desktop landing, guest journey and signed-in landing selection.
- [x] Verify mobile entry, both auth destinations, back navigation and desktop dialog at 390x844, 843x872 and 1280x1800; 11 entry-rule tests pass. Signed-in bypass covered by rules tests, not a real session.

# Guest journey loop
- [x] Use descriptive onboarding labels and separate optional account screens from main-journey arrows.
- [x] Loop guest Focus chat and End connection back to Daily prompt, resetting demo matches only.
- [x] Verify main journey, account-screen arrows, and chat-ending loop on mobile and desktop.


# SCRUM-52: Profile card unification
- [x] Share clean match and self-preview hierarchy without yellow banners or prototype specs.
- [x] Keep match rationale inside Alignment Spec and preserve existing access rules.
- [x] Add a daily-question typing indicator without repeating the greeting.
- [x] Verify guest match cards and self-preview on mobile and desktop.


# Profile consistency follow-up
- [x] Use shared UW-aligned information for the guest account and sample match.
- [x] Sync guest and live self-preview public fields, including the saved daily answer.
- [x] Restore the original glowing Alignment Spec button, glass modal, and guest summary.
- [x] Check guest preview, editing, Eli's card, and Alignment Spec on mobile and desktop.

# Restore two guest matches and streamline profiles
- [x] Restore Maya with distinct UW-aligned public answers.
- [x] Remove spacing around the match back-button header and simplify the daily-prompt label in the shared live/preview renderer.
- [x] Name the personal guest account Alex, keeping Maya and Eli as the two matches.
- [x] Verify both restored matches and Alex's self-preview on mobile and desktop (live, preview, and guest use the same Profile renderer; signed-in visual testing is not included).

# Profile navigation cleanup
- [x] Place the back arrow within the shared profile content and remove the header divider.
- [x] Return from account preview and editing to the daily prompt without reopening the menu.
- [x] Keep guest navigation visible and add direct public-profile and prefilled-editor destinations.
- [x] Verify guest navigation, editing, save/readback, and shared profile headers at 390x844 and 1280x1800 (signed-in visual checks not included).
- [x] Audit chat profile entry and guest jumps during greenlight confirmation; preserve guest context and clear transient overlays when navigating.

# SCRUM-51: Private profile photos
- [x] Create private owner-upload, authorized-match-read photo storage and validated ordered paths.
- [x] Add compressed uploads, replacement/removal and the one-photo Spec Sheet gate, including profile editing.
- [x] Interleave photos in shared live/preview/guest profiles and add fictional guest portraits.
- [x] Verify guest upload/readback and mobile/desktop layout; 59 regression tests pass.
- [ ] Verify signed-in upload/readback, cross-account access isolation and account photo deletion. Blocked: temporary test-account creation fails with an internal gateway error. Do not close SCRUM-51 until checked.

# One green light per drop
- [x] Enforce one final choice per drop with a persistent choice record, serialized actions and no direct match updates; close alternatives without pass feedback.
- [x] Sync live and guest queue, safe back navigation, explicit passes and completion states.
- [x] Run 33 decision/navigation regressions and verify guest exploration, greenlight locking, Focus loop and two-pass completion on phone and desktop.
- [ ] Verify authenticated decisions, concurrent tabs and mutual chat with real accounts. Blocked: temporary test-account creation fails with an internal gateway error.

# SCRUM-55: Presenter autoplay demo
- [x] Keep guest prompts aligned with scripted answers without fetching live rotation. Verified desktop and phone-sized demo screens, two regression tests, and Dec 10 live prompt selection. No real signed-in submission tested.
- [x] Triple-tap the yellow period or open `?autoplay=1` to run Alex's scripted journey with a visible cursor, typing, controls and a longer Maya chat.


# SCRUM-53: Terms and Privacy revision
- [x] Revise both legal pages using competitor topics as a checklist, not copied policy promises.
- [x] Describe actual matching, display-only fields, private photos, retained chats, AI processing, and hosting analytics.
- [x] Verify public page navigation, unique metadata, and mobile/desktop reading layouts at 390x844 and 1280x1800; 23 related regression tests pass.
- [ ] Finalize operator identification and legal sign-off before publishing. Blocked: operator legal name and attorney review.

# Onboarding title and campus prompt
- [x] Rename Step 2 to Beyond the Bio and align guest/demo labels.
- [x] Replace the repeated daily question in the guest fixture and live catalog, preserving saved answers.
- [x] Verify onboarding and guest Daily Prompt at 1280x1800 and 390x844, plus live question selection. Signed-in submission not tested.

# Embedded demo for the portfolio
- [x] Embed mode at `/?demo=1&embed=1`: demo only, starts paused, no landing page, label or guest controls; normal demo and homepage unchanged.
- [x] Outside play, pause, restart, speed and step controls with ready/state/ended updates, limited to hassanainali.com and www.hassanainali.com.
- [x] Verified inside a test page at 1280x800 and 390x780 (full run to the last chat message, no clipping, host page never scrolled). Not checked on a physical phone or from hassanainali.com itself.
- [ ] Add the portfolio's Lovable preview address to the allowed list. Waiting on: the exact address.
- [ ] Publish Loom so tryloom.cc serves embed mode. Waiting on: owner publishing.
