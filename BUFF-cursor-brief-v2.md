# BUFF — Product and implementation brief

## Objective
Build a mobile-only, installable, offline-first personal gym PWA. BUFF is a training instrument, not a social fitness product. Plan weekly movement coverage, assemble workouts spontaneously, log individual sets and retain working weights. No fixed daily split, calorie counting, streaks or motivational copy.

## Visual direction
Dark industrial instrument UI inspired by Teenage Engineering's hardware interfaces, without copying a specific product. Near-black background #101110, panels #191B19, text #E7E8E2, muted #93978F, accent acid green #C8F45A (proposed). Typography: Geist Mono for all functional UI, labels, exercise names, controls and body copy; Bitcount Prop Single for the Buff wordmark, large numerical readouts and selected display headings only. Keep functional text legible. Self-host licensed WOFF2 font files and cache them for offline use. Font references: https://fonts.google.com/specimen/Geist+Mono and https://fonts.google.com/specimen/Bitcount+Prop+Single . Use monospace fallback. Tabular numbers, compact uppercase labels, thin rules, square corners, restrained spacing. Use 44px minimum touch targets, 16px minimum input text, safe-area insets and bottom navigation. Design for 320–480px widths; centre a narrow shell on larger screens. No desktop dashboard.

Create reusable DotMatrixIcon component using SVG circles on a 7x7 grid, with named patterns for lift, cardio, mobility, check, timer and progress. Animate transitions with short staggered opacity changes (150–350ms), not continuous decorative motion. A matrix progress strip fills discrete cells; always pair it with readable numbers. Respect prefers-reduced-motion and accessible labels. Avoid gradients, glassmorphism, stock imagery and excessive cards.

## Navigation and screens
- TODAY: week number/date, outstanding targets, start/resume session, suggested under-covered movements. No mandatory workout.
- WEEK: Monday–Sunday local calendar, overall coverage, category bars, per-exercise completed/target and percentages, cardio minutes, mobility days, strength days. Previous weeks read-only by default. Show excess work separately.
- SESSION: choose exercises, group into blocks, reorder, log sets with one tap, undo, pause/resume, finish. Persistent session state survives reload. Show remaining weekly sets alongside each exercise.
- LIBRARY: search/filter by movement, equipment and tracking type. Edit weekly target, rep range, current weight and increment; enable/disable exercises and choose alternatives.
- HISTORY: sessions by date, actual sets/reps/weight, duration and optional notes. Exercise history and simple progression chart. Settings accessible from header: units, targets, backup/restore.

## Exercise guidance
Every exercise name in TODAY, WEEK, SESSION, LIBRARY and HISTORY opens a compact exercise detail view (bottom sheet or dedicated mobile route). Provide a separate clearly labelled GUIDE action where tapping the name would conflict with logging. Preserve the active session, timer and scroll position when returning.

Each guide contains equipment, setup, 3–5 concise execution cues, common mistakes, breathing guidance where relevant, a comfortable alternative, and an external demonstration link. Include a brief safety note where appropriate; do not present generic exercise instructions as personalised back-pain rehabilitation. Text guidance must be available offline. Use original concise summaries rather than copying third-party descriptions or imagery.

Prefer a consistent source: ACE Exercise Library (https://www.acefitness.org/resources/everyone/exercise-library/) for strength and mobility demonstrations, with NHS exercise guidance (https://www.nhs.uk/live-well/exercise/) where suitable. If an exact exercise is unavailable, use a reputable physiotherapy or strength-coaching demonstration on YouTube. Verify the exact exercise and destination before adding each direct URL; never invent video IDs or deep links. Store source name, URL, media type and verification date per exercise. Use external links rather than embedded video in MVP; show that internet access is required. If a link has not been verified, display offline text guidance and omit the external button until verified. Cover every seeded exercise, including alternatives, mobility and cardio. No autoplay, advertising embeds or mandatory video viewing.

## Session interaction
A straight-set block contains one exercise; superset two; triset three; giant set four or more; circuit a configurable sequence. A round is one pass through a grouped block. Each exercise set is logged independently; completing a round must not double count sets. Cardio and mobility blocks log minutes or reps/duration as appropriate. Allow adding, removing and substituting future sets without deleting completed records. Optional rest timer, never mandatory. Warm-up sets excluded from weekly working-set totals by default. A set row shows exercise, target reps, actual reps, weight, minus/plus and LOG SET. Default reps and weight from exercise settings; editable before or after logging. Provide undo and explicit delete confirmation. For unilateral exercises one set means both sides completed; allow separate side notes.

## Starter exercise seed
These are editable examples for a returning gym user with an office job and lower-back symptoms, not an individual rehabilitation prescription. Start with two nonconsecutive full-body strength days, easy effort, roughly 1–2 working sets per selected movement per session; leave several repetitions in reserve. Increase gradually as tolerated. Choose one alternative per movement slot, not all exercises below. No mandatory loaded spinal exercise or fixed starting weight.

| Movement slot | Default exercise | Alternatives | Initial weekly sets | Reps/time |
|---|---|---|---:|---|
| Knee dominant | Goblet squat to comfortable depth | Sit-to-stand, leg press, step-up | 4 | 8–12 |
| Hip extension | Glute bridge | Supported hip thrust | 4 | 10–15 |
| Hamstrings | Seated hamstring curl | Lying hamstring curl | 2 | 10–12 |
| Horizontal pull | Chest-supported row | Seated cable row | 4 | 8–12 |
| Vertical pull | Lat pulldown | Assisted pull-up | 2 | 8–12 |
| Horizontal push | Machine chest press | Dumbbell bench press | 4 | 8–12 |
| Vertical push | Machine shoulder press | Landmine press | 2 | 8–12 |
| Elbow flexion | Dumbbell bicep curl | Cable curl | 2 | 10–12 |
| Elbow extension | Cable tricep pushdown | Optional | 0 | 10–12 |
| Core control | Dead bug | Bird dog | 4 | 6–8 each side |
| Core anti-rotation | Pallof press | Modified side plank | 2 | 8–12 each side or 15–30 sec |
| Carry | Farmer's carry | Optional, if comfortable | 0 | 20–30 sec |
| Balance | Supported single-leg balance | Tandem stance | 2 | 20–30 sec each side |

Offer a reduced-volume onboarding preset (half the set targets, rounded up), default for the first weeks. Allow user to opt into full starter targets. Romanian deadlift is an optional later library entry, not a default target. Bicep curls can be increased to four weekly sets and completed across any number of sessions.

Mobility menu: gentle cat-cow, thoracic rotation, hip flexor stretch, 90/90 hip rotation, wall slides, ankle mobility, chest stretch; choose comfortable movements for 5–10 minutes, target 5 days/week, editable. Cardio: walking, cycling, elliptical; start at manageable duration, e.g. 60 minutes/week and build towards 150 minutes moderate activity. Encourage breaks from sitting; optional daily checkbox. No claims that posture must be corrected or that exercises cure pain.

Safety onboarding: seek clinician/physio advice for persistent or limiting back pain; stop movements that worsen symptoms. New bladder/bowel dysfunction, saddle numbness or bilateral leg weakness/numbness with back pain require emergency assessment. No automated diagnosis or weight prescription. Reference guidance: https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/ ; https://www.nice.org.uk/guidance/ng59/chapter/recommendations ; https://www.nhs.uk/conditions/back-pain/ . Targets are design defaults, not clinical recommendations; references carried forward from planning, not newly verified.

## Tracking rules
- Each exercise has its own weekly target and count; 2 curls Monday + 2 Thursday against target 4 = 100%.
- Alternative exercises share a movement-slot target, while retaining separate exercise histories and weights. Show slot progress and individual contributions; never count both as independent required targets unless explicitly configured.
- Percent = min(100, completed / target * 100). Zero target is optional and excluded from denominator. Display extra sets separately. Count only logged, non-deleted working sets dated within the local week.
- Category score = mean of capped active slot scores. Overall strength coverage = mean of active strength category scores, not raw set volume. Keep cardio minutes, mobility days, balance and strength-day frequency separately visible; do not combine incompatible units into a health score. A strength day is a distinct local date with a logged working set, not proof of full-body coverage.
- Snapshot weekly targets so changing future targets does not rewrite previous weeks. Explicitly allow editing current week targets. No automatic carryover or punitive missed targets.
- Weight is stored in kg, with configurable step (e.g. 1, 2, 2.5 kg), clamp at zero; distinguish per-dumbbell, total barbell, machine stack and bodyweight. Initial weight unset until user selects it. Plus/minus updates current working weight, not historical sets. Actual set weight and reps are immutable snapshots except explicit edits. Optional difficulty: easy, comfortable, challenging, too difficult. No automatic load increases.

## Architecture
Nuxt 3/4 (use current stable compatible version), Vue 3, TypeScript, Pinia, Dexie/IndexedDB, @vite-pwa/nuxt, custom CSS. Static client-rendered app deployed over HTTPS (Vercel or equivalent). No backend/auth in MVP. Manifest name BUFF, standalone display, dark theme/background, 192/512 and maskable icons. Cache app shell and local assets; offline after first successful load. Prompt before activating service worker updates during active sessions. No external font dependency at runtime. Use local calendar date keys and ISO timestamps; Monday start; handle DST and midnight rollover. Export/import versioned JSON with validation and confirmation; warn that browser storage can be cleared. Request persistent storage where supported, without promising durability.

## Data model
Exercise {id, name, slotId, equipment, trackingType, repMin, repMax, currentWeightKg|null, weightStepKg, weightMode, enabled, notes, guideId}; ExerciseGuide {id, exerciseId, equipment, setup, cues, commonMistakes, breathing, alternativeExerciseIds, safetyNote, sources: [{name, url, mediaType, verifiedAt}]}; Slot {id, category, targetSets, alternativeExerciseIds}; WeekPlan {weekStartLocal, slotTargets, cardioMinutes, mobilityDays, strengthDays}; Session {id, startedAt, endedAt, status, blocks}; Block {id, type, exerciseIds, plannedRounds, order}; SetLog {id, sessionId, blockId, exerciseId, slotId, localDate, timestamp, roundIndex, reps, weightKg, weightMode, durationSeconds, warmup, difficulty, notes}; ActivityLog {id, type, localDate, durationMinutes, intensity, exerciseId?}; Settings {schemaVersion, units, onboardingPreset}. Use UUIDs and transactional writes. Derive progress from logs rather than incrementing independent counters.

## Implementation order
1. Scaffold app, design tokens, bottom navigation, seed library, exercise guidance records and IndexedDB migrations. Verify external guidance links before release.
2. Implement pure progress calculations and unit tests, weekly snapshots and editable targets.
3. Implement session builder, logging, weight controls, undo and persistence.
4. Implement week and history screens, cardio/mobility logging and backup/restore.
5. Add PWA manifest, service worker, icons and offline testing on iPhone Safari/home-screen mode.
6. Polish dot matrix components, reduced motion, touch accessibility and safe-area layout.

## Acceptance criteria
- Four curl sets across two sessions reach 100%; fifth set does not raise capped score or compensate for missing legs.
- A three-round superset of two exercises creates six set logs, three per exercise; no duplicate counts.
- Switching exercise alternatives credits shared slot once per set; individual history remains distinct.
- Weight changes persist after reload and do not change prior set weights.
- Undo/delete/edit recalculates progress; warmups excluded; zero targets safe.
- Week boundary and DST tests pass; past targets remain stable.
- Active session survives app close/reopen; logging works offline after initial load; backup round-trip preserves data.
- Every seeded exercise opens its own offline guide; verified external demonstrations open without losing session state. Both fonts load offline after initial caching.
- All controls usable at 320px width, no horizontal overflow, keyboard accessible, reduced motion supported.

## Cursor instructions
Build working functionality, not a static mockup. Inspect existing repo before choosing versions or changing files. If empty, scaffold the app. Keep components small, separate domain calculations from UI, write tests for tracking logic, and include README with install/dev/build/deploy and iPhone installation instructions. Use the proposed visual tokens as defaults; avoid adding features outside scope. Deliver MVP in the implementation order above.
