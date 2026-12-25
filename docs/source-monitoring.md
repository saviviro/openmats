# Source monitoring playbook

This document turns source discovery into a repeatable maintenance task. Routine
checks start from `data/source-registry.json`; they do not repeat an unrestricted
web search every week.

## Cadence

- **Weekly light check:** inspect priority-one schedules, dated calendars and
  visitor-policy pages for sources that currently have publishable events or
  time-bounded candidates.
- **Season-boundary check:** review every seasonal timetable when summer,
  autumn, Christmas or spring schedules are published. Expire old candidates;
  never extend them by assumption.
- **Monthly broad discovery:** search official websites and current official
  social channels for new or renamed Gi/BJJ and No-gi/submission-wrestling venues
  in Helsinki, Espoo, Vantaa and Kauniainen.
- **Before publishing a dated event:** check date-specific cancellations,
  holidays, competitions and access conditions again.

## Weekly review beyond seasonal boundaries

Include every venue marked `weeklyReview: true` in each due routine run,
even when no recurring series, dated events or candidates remain. The
publication gate checks the venue review timestamp independently of event dates.

For Loop, inspect the rendered [full schedule](https://www.loopmartialarts.fi/kalenteri)
and [Jiu-Jitsu and Nogi schedule](https://www.loopmartialarts.fi/jiujitsu-schedule).
Check dated holiday notices and the next timetable across the 56-day window.
Report the last covered date, next confirmed slot or missing coverage in the
run summary. A heading alone is not a schedule. If access fails, report it,
preserve confirmed dates and do not mark unseen information as checked.

## Scheduled Codex checks

Five worktree-isolated Codex tasks provide several chances for a due check to
start while the computer and Codex app are running. Three weekly triggers share
one routine check interval of 168 hours. Two monthly triggers share one
broad-discovery interval of 28 days. A trigger is only an opportunity to start:
it does not repeat a check that is not yet due. The user's active local branch
and unfinished local work do not affect these worktree runs.

`data/automation-state.json` is the sole source of truth for the last fully
successful routine and discovery runs. The tasks must not infer success from an
individual event's `verifiedAt` or a venue's `checkedAt`, because a partial
source check can update those fields without completing the full run.

Every Node or pnpm command in a scheduled worktree must be run through
`sh scripts/with-automation-runtime.sh <command>`. The wrapper prepends Codex's
versionless bundled Node and fallback-binary directories to `PATH`, while still
falling back to an already configured system Node. It is checked into the
repository so every newly created automation worktree receives the same
bootstrap logic; a scheduled run must not wait for a separate runtime-path
lookup before starting.

Before any source-site access or file changes, a scheduled task must run
`sh scripts/with-automation-runtime.sh pnpm automation:github-preflight` with
direct network permission. The preflight checks the credential stored in the
macOS keyring, the GitHub API and `origin/main` without printing the token. Its
result must be interpreted strictly:

- `authentication_failed` or `missing_credential` is an actual login problem
  and may request GitHub CLI reauthentication;
- `credential_unavailable` means the configured macOS keyring credential could
  not be read in the current execution environment;
- `authorization_unavailable` means GitHub was reached but access is blocked by
  a 403 response, organization SSO or rate limiting;
- `network_unavailable` and `git_unavailable` indicate connectivity or Git
  transport failure;
- `gh_unavailable` means GitHub CLI is not installed or is not visible in the
  execution environment;
- none of `credential_unavailable`, `authorization_unavailable`,
  `network_unavailable`, `git_unavailable` or `gh_unavailable` is evidence of
  an expired token, and none should request reauthentication;
- a restricted-shell failure must be retried once with direct network
  permission before the scheduled run stops.

After the GitHub preflight succeeds, a scheduled task must:

1. verify that its isolated worktree is clean; a detached HEAD is expected and
   must not be rejected;
2. fetch `origin/main`, switch the worktree to detached `origin/main` and
   verify that `HEAD` matches it;
3. verify that production matches that commit with
   `sh scripts/with-automation-runtime.sh pnpm automation:verify-production -- --commit <origin-main-sha>`,
   even when the next source review is not yet due;
4. acquire the shared operating-system temporary lock with
   `sh scripts/with-automation-runtime.sh pnpm automation:gate -- acquire <routine|discovery>`
   and retain the returned `lock.ownerId`;
5. record the exact `origin/main` base commit for the final publication check;
6. read the deterministic due status with
   `sh scripts/with-automation-runtime.sh pnpm automation:gate -- status <routine|discovery>`.

The lock is shared by routine and discovery tasks. Every successfully acquired
lock must be released on every later exit path with
`sh scripts/with-automation-runtime.sh pnpm automation:gate -- release <routine|discovery> <ownerId>`.
`record` requires the same owner:
`sh scripts/with-automation-runtime.sh pnpm automation:gate -- record <routine|discovery> <ownerId> <summary>`.
Never call either command with another run's owner ID, and do not call
`release` after an unsuccessful `acquire`.

A due run works from `origin/main` on a uniquely timestamped
`codex/scheduled-source-...` branch; it never checks out the user's local
`main` branch. Only a fully completed check may update the successful
timestamp. Before recording success, every recurring and explicitly dated
published source must have been reviewed after this run acquired its lock,
`pnpm events:refresh` must rebuild the eight-week publication window and the
generated `src/data/events.json` must match the canonical series, templates and
source registry. Permission, source-access, materialization or validation
failures must be reported without advancing the timestamp or publishing to
`main`.

The lock path is reported by the gate command and lives in the operating
system's temporary directory so every Openmats worktree sees the same lock.
`acquire` automatically reclaims an invalid lock or a lock older than eight
hours and reports `reclaimedStaleLock: true`. A fresh lock is never reclaimed,
and the unique owner ID prevents a second run from releasing it.

These are local worktree scheduled tasks. The computer must be awake and the
Codex app running for a trigger to execute. If the computer is asleep, a later
one of the staggered triggers can run the still-due check. Review the next due
run manually from the Scheduled view before relying on the repaired cadence.

After a due check has completed, the task runs `pnpm events:refresh`,
`pnpm validate` and the owner-bound success-recording gate through the runtime
wrapper. It then commits and pushes its timestamped branch, opens a pull request
to protected `main` and enables GitHub auto-merge. The required GitHub checks
must pass before GitHub merges the PR. This preserves branch protection while
removing the need for a manual merge. If authentication, authorization, network
access, materialization, branch push, PR creation, validation or auto-merge
fails, the task leaves its branch intact and does not change production.

After GitHub merges the PR, run:

```sh
sh scripts/with-automation-runtime.sh pnpm automation:verify-production -- --commit <merged-main-commit-sha>
```

The verifier retries `https://openmats.fi` and requires the exact Cloudflare
build commit, the latest successful automation timestamp and a newly
materialized recurring occurrence near the rolling window's end. Checking the
date alone is not sufficient.

Direct scheduled publication requires a narrower evidence rule than a manual
review: a member-only or cancellation label may be applied only when the
official source clearly attaches it to that exact session or to an explicitly
defined scope containing the session. Every `excludedDates` value must have one
matching `excludedDateEvidence` object with the exact date, official source URL,
review timestamp and explanation. Text from another timetable row, an event at
another venue, or an unreadable or missing source is never cancellation
evidence and must not delete previously verified events.

## Check order

For each venue, use this order:

1. dated official calendar or event post;
2. current seasonal or weekly schedule;
3. official visitor and pricing policy;
4. official news and public social announcements;
5. broad web discovery only when the maintained sources do not answer the
   question.

An `open mat` label does not by itself prove access for visitors from other
clubs. Record exact times even when access is unresolved, but keep those entries
out of published event data.

## High-yield official sources

| Organization            | What to monitor                                                       | Official source                                                                                                                                                                                                                                                        |
| ----------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Art of Ground Games     | Dynamic location schedule and session-specific restrictions           | [Erottaja booking](https://erottaja.artofgroundgames.com/book), [Sörnäinen booking](https://sornainen.artofgroundgames.com/book), [Kivenlahti booking](https://kivenlahti.gymdesk.com/book), [open mat information](https://www.artofgroundgames.com/classes/open-mat) |
| GB Gym                  | Exact monthly dates, cancellations and seasonal recurring slots       | [Calendar](https://www.gbgym.com/kalenteri/), [summer schedule](https://www.gbgym.com/kesaaikataulu/)                                                                                                                                                                  |
| Combat Academy          | Seasonal validity and the preliminary autumn schedule                 | [Training schedule](https://www.combat.fi/harjoitusajat/)                                                                                                                                                                                                              |
| HIPKO                   | Location-specific PDFs, member-only labels and separate public events | [Schedules](https://www.hipko.fi/harjoitusajat/), [locations](https://www.hipko.fi/salit/)                                                                                                                                                                             |
| Helsingin Ju-jutsuklubi | Saturday slot and space-occupying exceptions                          | [BJJ training times](https://ju-jutsuklubi.fi/brasilialainen-ju-jutsu/harjoitukset/)                                                                                                                                                                                   |
| Tundra Jiu-Jitsu        | Seasonal slot, advance visitor contact and open-mat-specific price    | [Schedule](https://tundrajiujitsu.fi/harjoitusajat/), [general prices](https://tundrajiujitsu.fi/hinnasto/)                                                                                                                                                            |
| MMA Vantaa              | Seasonal validity, visitor wording and door-access instruction        | [Training schedule](https://www.mmavantaa.net/harjoitusajat-2/)                                                                                                                                                                                                        |
| Buli Jiu-Jitsu          | Urhea occurrence dates, annual membership and contact rule            | [Dated calendar](https://bulijj.fi/schedule), [membership](https://bulijj.fi/signup?membership=11121&type=2), [pricing](https://bulijj.fi/pricing)                                                                                                                     |
| Loop Martial Arts       | Saturday slot, seasonal end date and replacement timetable            | [Finnish calendar](https://www.loopmartialarts.fi/kalenteri), [English calendar](https://www.loopmartialarts.fi/en/kalenteri)                                                                                                                                          |
| Dojo Helsinki           | Weekly time, holiday changes and additional dated open mats           | [Finnish training times](https://www.dojohelsinki.fi/treeniajat/), [English classes](https://www.dojohelsinki.fi/en/classes/), [Instagram](https://www.instagram.com/dojohelsinki/)                                                                                    |
| Kilo Jiu-Jitsu          | Embedded dated calendar, attire and open-mat-specific price           | [Website](https://www.kilojiujitsu.com/), [live schedule](https://www.kilojiujitsu.com/aikataulut/), [general prices](https://www.kilojiujitsu.com/hinnat/), [Instagram](https://www.instagram.com/kilojiujitsu/)                                                      |
| Takado                  | Tuesday/Saturday times, exceptions, attire and price                  | [Training times](https://takado.fi/harjoitusajat/)                                                                                                                                                                                                                     |
| FireBody                | Weekly schedule, seasonal heading and access wording                  | [Schedule](https://www.firebody.fi/viikkoaikataulu.html)                                                                                                                                                                                                               |
| Savate Club             | Konala seasonal free-practice slots and visitor access                | [Konala summer schedule](https://www.savate.com/jatkokurssit/bjj/kesaharjoitusajat_konala.php)                                                                                                                                                                         |
| Salini Sports Center    | Weekly sparring and separately announced public events                | [Schedule](https://www.salini.fi/tuntiohjelma/)                                                                                                                                                                                                                        |

The full maintained list, including sources where no current open mat was found,
remains in `data/source-registry.json`.

## Discovery review: 14 July 2026

The metropolitan-area review checked Finnish- and English-language official
results for BJJ, no-gi and submission-wrestling venues and open mats. It found
no additional active in-scope venue beyond the existing registry baseline.

The review did add or refine evidence for existing venues:

- GB Gym has exact calendar entries on 30 August, 27 September, 25 October and
  27 December 2026. The project owner confirmed on 14 July 2026 that they are
  free, open to all practitioners and allow gi or no-gi. The 29 November entry
  is explicitly cancelled and remains unpublished. No dated July open mat is
  listed.
- Combat Academy's preliminary 17 August–19 December timetable has a Friday
  17:30–19:00 open mat, with outside-club access still unconfirmed.
- HIPKO Metsälä's 15 June–9 August PDF has Saturday and Sunday BJJ open mats at
  15:00–17:00, with outside-club access still unconfirmed.
- Loop Martial Arts' current summer candidate is bounded to 1 June–2 August.
  The project owner later confirmed on 16 July that the Saturday open mat is
  free, open to outside-club practitioners and allows Gi or No-gi.
- Art of Ground Games explicitly welcomes visitors generally, but its dynamic
  schedule can impose session-specific member or belt restrictions. The exact
  Erottaja and Sörnäinen booking settings show zero-euro booking for
  non-members; their recurring records use dated Gymdesk URL templates so every
  published occurrence links to its matching booking date.

Discovery results in Kirkkonummi, Vihti and other neighboring municipalities
were excluded because they are outside the current four-city scope. General
wrestling open mats were excluded when the official source did not identify BJJ,
no-gi or submission wrestling.

## Vantaa follow-up: 16 July 2026

The focused Vantaa review produced a publishable series:

- MMA Vantaa's live page now clearly combines the 1 June–9 August summer heading
  with Sunday 12:00–13:30. It explicitly welcomes outside-club visitors and
  instructs them to be at the door before the start. The previous inconsistent
  rendering is gone, so dates inside the seasonal and rolling publication
  boundaries are published.
- Combat Academy's official schedule places its open mat in Sörnäinen,
  Helsinki, not at the Myyrmäki venue.
- Salini's official schedule includes Saturday BJJ sparring in Rekola but does
  not call it a public open mat or confirm access for other clubs.
- No current official public open mat was verified for Vantaan
  Kamppailukeskus.

Vantaa remains visible in the website filter and in active monitoring.
Kauniainen remains in geographic discovery coverage, but is omitted from the
visible website city list while no active venue or open mat is known there.

## Publication audit: 16 July 2026

Every venue marked `ready` or `manual_review` was checked against its maintained
official sources. The audit changed publication data only where the source was
specific enough:

- AOGG Erottaja's Gymdesk calendar has a public Sunday 12:00–14:00 No-gi open
  mat. AOGG Sörnäinen has a Saturday 12:00–14:00 No-gi open mat for coloured
  belts. The booking rule applies. Both exact session settings show a zero-euro
  cost and allow free non-member booking, so these open mats are published as
  free despite the separate general visitor-pass price.
  Kivenlahti's current open mats are explicitly for members and remain
  unpublished.
- MMA Vantaa's time conflict was resolved as described above and its current
  summer Sundays were published.
- Loop's official summer calendar still lists Saturday 10:30–12:00 through 2
  August, and its English calendar identifies the slot as BJJ/No-Gi. The
  project owner's access and price confirmation makes dates inside the reviewed
  seasonal and rolling windows publishable; the series is not extended into
  autumn.
- Helsingin Ju-jutsuklubi, Tundra and GB Gym still match their published data.
  GB Gym's November cancellation remains excluded.
- Buli Urhea's recurring membership description has no matching dated
  occurrence in the official calendar. The membership recurrence is published
  only with a visible confirmation warning.
- Combat Academy, FireBody, Savate Club and Salini
  still lack a source-specific confirmation that the relevant recurring slot is
  open to visitors, or otherwise have unresolved seasonal validity. Their
  candidates remain unpublished.
- Crest Center and Orion's Belt still have no verified public open mat in their
  official schedules.

The FireBody record was corrected during this audit: the official page currently
lists Saturday BJJ self-practice at 12:00–13:00 under a spring 2026 heading. The
previous 13:00–14:00 autumn candidate was not supported by the live source.

## Owner-confirmed additions: 17 July 2026

- Dojo Helsinki's Finnish and English official timetables both list Saturday
  12:00–13:00 open mat at Pursimiehenkatu 14. The project owner confirmed that
  the session is public and uses No-gi attire. Dates inside the reviewed
  publication window are published. The official Instagram account is now
  monitored for holiday changes and additional dated open mats.
- The project owner confirmed Kilo Jiu-Jitsu's public Saturday 11:00–12:30 open
  mat at Kutojantie 5, second floor. The official site confirms the venue and
  lists a general 15-euro single-visit price, but its schedule page remains
  labelled 2023. Dates inside the reviewed publication window are therefore
  published with confirmation required and attire and open-mat price left
  unknown. Recheck the official Instagram account and schedule before extending
  or marking the series fully verified.

## Source and price audit: 17 July 2026

- HIPKO Metsälä's official 15 June–9 August timetable lists BJJ open mats on
  Saturdays and Sundays at 15:00–17:00. The remaining dates are published with
  confirmation required because outside-club access and price are not stated.
- Takado's official timetable lists Tuesday 16:30–18:00 and Saturday
  11:00–13:00 open mats, describes them as open to everyone and directs
  participants to myClub. Both series are published; attire and price remain
  unknown.
- Tundra's 14-euro non-member single visit and Kilo's 15-euro single visit are
  general gym prices. Neither checked source explicitly names that amount as
  the open-mat fee, so those event records use unknown price. AOGG is different:
  its exact Erottaja and Sörnäinen booking settings show free non-member booking
  for the open mat itself, so those occurrences use a zero-euro price.
- Buli's annual 25-euro open-mat membership is not a per-session fee. Recent
  community feedback says the Urhea session is running in summer, but the
  dated official calendar still provides no exact occurrence in the current
  window. Dates generated from the membership recurrence are published as
  uncertain and remain under active monitoring.

## Weekly light check: 28 July 2026

The maintained priority-one sources for published series and time-bounded
manual-review candidates were checked. Most published schedules remained
unchanged, including AOGG's dated Gymdesk sessions, GB Gym's exact dates and
November cancellation, Loop's 2 August boundary and MMA Vantaa's 9 August
boundary.

- HIPKO Metsälä's weekend BJJ rows are not labelled members-only; that wording
  belongs to other weekday open-mat rows in the same table. The Saturday and
  Sunday occurrences remain published with confirmation warnings. The direct
  PDF URL returned a 404 during this check, which is a source-read failure and
  not evidence that the previously verified sessions were cancelled.
- HJJK's 22 August Saturday is not excluded. The 22–23 August BJJ No-Gi Finnish
  Open is listed in Vantaa, not at HJJK's Kaapelitehdas gym, and therefore does
  not prove the venue conflict required by HJJK's exception rule.
- FireBody replaced its spring timetable with an autumn timetable starting
  10 August. Saturday BJJ self-practice is now 13:00–14:00; outside-club access
  remains unconfirmed, so the candidate stays unpublished.
- Savate Club's maintained Konala URL currently shows a summer 2024 timetable,
  not a 2026 schedule. The unsupported 2026 candidate was removed.

## Buli follow-up: 16 July 2026

The previous source-registry candidate was incorrectly attached to Buli
Konepaja. The current official membership flow explicitly names `URHEA | Open
Mat: GI & NOGI`, Sundays at 12:00, and the pricing page gives the end time as
13:30 and the annual open-mat membership price as 25 euros. The visitor page
requires advance contact for visitors and pre-membership trials.

The dynamic official calendar was rechecked after community feedback about the
summer session. It did not list a single Urhea open mat in the current
publication window. Konepaja therefore has no open-mat candidate, while Urhea
retains a recurring candidate with confirmation required. During weekly checks,
inspect the dated calendar first; remove the warning only after exact Urhea
occurrences appear or the organizer confirms them.

## Weekly light check: 9 August 2026

The maintained priority-one sources for published series and time-bounded
candidates were reviewed. Most recurring schedules and GB Gym's dated calendar
entries remained unchanged.

- Loop Martial Arts published its autumn timetable for 3 August–23 December.
  The Saturday 10:30–12:00 BJJ open mat continues, so the recurring series is
  extended only through the new official seasonal boundary.
- AOGG Sörnäinen's exact Gymdesk booking data marks the 15 August coloured-belt
  No-gi open mat cancelled. Only that occurrence is excluded.
- Buli Urhea's dated calendar shows the 9 August open mat but marks the day and
  session closed. Only 9 August is excluded; later Sundays remain uncertain
  because the weekly membership source is still active and the dated calendar
  does not establish later cancellations.
- HIPKO Metsälä and MMA Vantaa still end on 9 August. Their summer series were
  not extended without a new venue-specific official timetable.

## Weekly check and broad discovery: 17 August 2026

The published series and their exception sources were reviewed, and the
four-city discovery baseline was compared with the Finnish BJJ Federation's
current academy list and current official venue sources.

- Buli Urhea's dated calendar explicitly marks the 16 August open mat and the
  whole day closed. That date now has its own exclusion evidence; later Sundays
  remain uncertain rather than cancelled by assumption.
- Kilo Jiu-Jitsu's live embedded official calendar lists Saturday 11:00–12:30
  open mats on 22 and 29 August, 12, 19 and 26 September, and 3 and 10 October.
  It omits 5 September without an explicit cancellation, so the recurring date
  remains visible with a confirmation warning.
- HIPKO Metsälä's current autumn page links a technique curriculum rather than
  a weekly timetable, and MMA Vantaa still publishes only its expired summer
  schedule. Neither series was extended beyond 9 August.
- AOGG, HJJK, Tundra, TK Sports, Loop, Dojo, Takado and GB Gym retained their
  existing times and restrictions. No new dated cancellation was found for
  those published series.
- Five active venues missing from the baseline were added as discovery-only:
  Kaski Kamppailu in Helsinki; Espoon Kehähait, Sambo Espoo and Sport Club
  Achilles in Espoo; and PP Jiujitsu Helsinki's training venue in Vantaa. No
  current official public open mat was found for any of them.
- Finnish, English and Swedish searches still found no verified active BJJ or
  submission-wrestling venue in Kauniainen.

Competitions, seminars, coached classes and free-practice rows for other sports
were not treated as open mats. The additional venues expand discovery coverage
without creating speculative event rows.

## Weekly light check: 25 August 2026

The maintained official sources for every published recurring series, GB Gym's
dated entries and the time-bounded manual-review candidates were checked.

- MMA Vantaa's current official timetable replaces the expired summer slot
  with a weekly Sunday 12:00–14:00 open mat on the small tatami. Outside-club
  visitors remain welcome. The linked Vantaa exception-hours page shows no
  Rajatorppa kalliosuoja Sunday closure inside the reviewed rolling window.
- Buli Urhea's dated calendar lists the 30 August and 6 September open mats as
  bookable. The earlier 9 and 16 August closures remain date-specific.
- AOGG, HJJK, Tundra, TK Sports, Loop, Dojo, Kilo, Takado and GB Gym retained
  their published times and restrictions. No new source-backed cancellation
  was found.
- HIPKO Metsälä remains bounded to its expired summer schedule. Combat Academy
  and FireBody still do not establish outside-club access for their candidates.

## Weekly light check: 1 September 2026

The maintained official sources for every published recurring series, GB Gym's
dated entries and the time-bounded manual-review candidates were checked.

- Kilo Jiu-Jitsu's live calendar lists a Sebastian Sonntag seminar at the Kilo
  gym from 11:00 to 15:00 on 5 September, overlapping the full 11:00–12:30
  open-mat slot. Only 5 September is excluded with date- and venue-specific
  official evidence. The calendar lists the normal Saturday open mat from 12
  September through the reviewed rolling window.
- Buli Urhea's live calendar lists the Sunday 12:00–13:30 open mat on every
  reviewed date through 25 October. The earlier 9 and 16 August closures remain
  date-specific.
- AOGG, HJJK, Tundra, TK Sports, Loop, Dojo, Takado, MMA Vantaa and GB Gym
  retained their published times and restrictions. The Vantaa exception-hours
  page shows no Rajatorppa Sunday closure inside the reviewed rolling window.
- HIPKO Metsälä remains bounded to its expired summer schedule. Combat Academy
  and FireBody still do not establish outside-club access for their candidates.

## Weekly light check: 10 September 2026

The maintained official sources for every published recurring series, GB Gym's
dated entries and the time-bounded manual-review candidates were checked.

- Buli Urhea's dated calendar lists the reviewed Sundays through 1 November as
  bookable and now gives the recurring open mat an explicit end date of
  13 December 2026. The series is bounded to that date; the earlier 9 and
  16 August closures remain date-specific.
- Takado replaced its former `/harjoitusajat/` page with a single-page official
  site. The new `#harjoitusajat` section retains the Tuesday 16:30–18:00 and
  Saturday 11:00–13:00 open mats. The retired URL's 404 is not treated as
  evidence that previously confirmed visitor access has ended.
- AOGG, HJJK, Tundra, TK Sports, Loop, Dojo, Kilo, MMA Vantaa and GB Gym retain
  their published times and restrictions. Kilo's live calendar lists the
  Saturday open mat through 31 October without a new same-venue conflict, and
  the Vantaa exception-hours page shows no Rajatorppa Sunday closure inside
  the reviewed rolling window.
- HIPKO Metsälä remains bounded to its expired summer schedule. Combat Academy
  and FireBody still do not establish outside-club access for their candidates.

## Weekly light check: 22 September 2026

The maintained schedules and exception sources were reviewed for the rolling
22 September–17 November publication window. Kilo's live calendar confirms
Saturday open mats through 14 November, and Buli's dated calendar confirms all
eight Sundays through 15 November as bookable without cancellation flags.
GB Gym's dated entries and November cancellation remain unchanged.

Dojo's public Instagram profile advertises an Aki Teräväinen seminar on
26 September at 11:30–13:00 and 13:30–15:00. The public poster does not explicitly
identify the venue and the full caption requires login. The open mat is retained
with a confirmation warning; no cancellation is inferred. HJJK's event list names
events on 10 and 31 October without exact venue details. Its occurrences are also
retained with a warning identifying these dates. No new exclusions were added.

The public Instagram profiles were readable in the browser after the text-fetch
tool failed; restricted post captions were not accessed. Other published weekly
times and prices remain unchanged. HIPKO's expired summer series is retained
without extension; Combat Academy and FireBody still lack confirmed visitor
access. Historical exclusions and owner-provided confirmations remain intact.

## Weekly light check: 1 October 2026

The maintained official sources for every published recurring series, GB Gym's
dated entries and the time-bounded manual-review candidates were checked for
the rolling 1 October–26 November publication window.

- AOGG's Erottaja and Sörnäinen booking calendars list every reviewed weekly
  occurrence without a new cancellation marker. Kilo's live Asio calendar
  lists the Saturday 11:00–12:30 open mat through 21 November, and Buli's dated
  calendar lists the Sunday 12:00–13:30 Urhea open mat through 22 November with
  its cancellation flag unset.
- HJJK's timetable still lists Saturday 13:00–15:00. Its 10 October event is
  identified only as being in Helsinki and therefore still requires
  confirmation, while the 31 October autumn camp is explicitly in Riihimäki
  and no longer creates a possible Kaapelitehdas conflict.
- Dojo's Finnish and English timetables retain Saturday 12:00–13:00. The
  previously monitored 26 September seminar is outside the new publication
  window, and no current dated exception was found.
- TK Sports' official domain now displays an expired-domain notice. The
  previously verified uncertain series is retained because a source-read
  failure is not cancellation or access-restriction evidence.
- Tundra, Loop, Takado, MMA Vantaa and GB Gym retain their published schedules
  and access or price qualifications. The Vantaa exception-hours page gives no
  Sunday Rajatorppa closure in this window. HIPKO remains expired, while Combat
  Academy and FireBody still do not confirm outside-club access.

## Weekly light check: 8 October 2026

The maintained official sources for every published recurring series, GB Gym's
dated entries and the time-bounded manual-review candidates were checked for
the rolling 8 October–3 December publication window.

- AOGG's Erottaja and Sörnäinen booking pages retain their weekly sessions
  without a new cancellation marker. Kilo's live Asio calendar lists every
  Saturday open mat through 28 November, and Buli's dated calendar lists every
  reviewed Sunday through 29 November without a cancellation marker.
- GB Gym's calendar, updated on 5 October, retains the 25 October and
  27 December open mats and the explicit 29 November cancellation. HJJK's
  10 October Helsinki event still lacks a venue, while the 31 October camp and
  28 November competition are explicitly outside Kaapelitehdas.
- Tundra, Loop, Dojo, Takado and MMA Vantaa retain their published schedules.
  The Vantaa exception-hours page shows no Rajatorppa Sunday closure inside the
  rolling window. TK Sports still shows an expired-domain notice, so its
  previously verified uncertain series is retained rather than cancelled.
- HIPKO remains bounded to its expired summer schedule. Combat Academy and
  FireBody retain their current autumn slots but still do not confirm
  outside-club access, so neither candidate is published.

No new exclusion, visitor restriction, format or open-mat-specific price was
supported by the reviewed sources.

## Weekly light check: 18 October 2026

The maintained official sources for every published recurring series, GB Gym's
dated entries and the time-bounded manual-review candidates were checked for
the rolling 18 October–13 December publication window.

- AOGG's Erottaja and Sörnäinen booking pages retain their weekly sessions
  without a new cancellation marker. Kilo's live Asio calendar lists the
  Saturday 11:00–12:30 open mat on every reviewed date through 12 December,
  and Buli's dated calendar retains the Sunday 12:00–13:30 Urhea recurrence
  through 13 December without a new cancellation marker.
- GB Gym's calendar retains the 25 October and 27 December open mats and the
  explicit 29 November cancellation. HJJK retains Saturday 13:00–15:00; its
  newly listed October and November events are outside Kaapelitehdas and do not
  establish a venue conflict.
- Tundra, Loop, Dojo, Takado and MMA Vantaa retain their published schedules.
  The Vantaa exception-hours page shows no Rajatorppa Sunday closure inside the
  rolling window. TK Sports remains unreadable, so its previously verified
  uncertain series is retained rather than cancelled.
- HIPKO remains bounded to its expired summer schedule. Combat Academy and
  FireBody retain their current autumn slots but still do not confirm
  outside-club access, so neither candidate is published.

No new exclusion, visitor restriction, format or open-mat-specific price was
supported by the reviewed sources.

## Broad discovery: 21 October 2026

The maintained four-city baseline was compared with the current Finnish BJJ
Federation and ADCC Finland club lists, and all maintained official source URLs
were checked. No additional publishable public BJJ or submission-wrestling
open mat was verified. The published schedules, visitor conditions, formats
and prices remained unchanged.

The old HIPKO summer PDF still returns 404, TK Sports and Vantaan
Kamppailukeskus remain unreadable because of TLS errors, and the PP Jiujitsu
domain still does not resolve. These source failures were retained for
monitoring and were not interpreted as cancellations or new access limits.

## Weekly light check: 25 October 2026

The maintained official sources for every published recurring series, GB Gym's
dated entries and the time-bounded manual-review candidates were checked for
the rolling 25 October–20 December publication window.

- AOGG's Erottaja and Sörnäinen booking pages retain their weekly sessions
  through the end of the window without a new cancellation marker. Kilo's live
  Asio calendar lists every Saturday 11:00–12:30 open mat through 19 December;
  the following week has no open mat listed. Buli's dated calendar still shows
  the current Sunday 12:00–13:30 Urhea open mat, while its source-backed series
  remains bounded to 13 December.
- MMA Vantaa retains its public Sunday 12:00–14:00 slot at Rajatorppa. Vantaa's
  official exception-hours calendar now places Sunday 6 December inside the
  rolling window and marks Hakunila and Rajatorppa rock shelters closed for
  Independence Day. That exact occurrence is excluded with date- and
  venue-specific evidence; no other date is generalized from the closure.
- GB Gym's calendar retains the explicit 29 November cancellation and the
  scheduled 27 December open mat. HJJK, Tundra, Loop and Dojo retain their
  published schedules and existing access, format and price qualifications.
- HIPKO remains bounded to its expired summer schedule. Combat Academy and
  FireBody retain their current autumn slots but still do not confirm
  outside-club access. TK Sports remains unreadable, and Takado's dynamic
  content did not load during this check; both previously verified series were
  retained rather than treated as cancelled.

No new visitor restriction, format or open-mat-specific price was supported by
the reviewed sources.

## Weekly light check: 3 November 2026

The maintained official sources for every published recurring series, GB Gym's
dated entries and the time-bounded manual-review candidates were checked for
the rolling 3 November–29 December publication window.

- AOGG's Erottaja and Sörnäinen Gymdesk records retain their weekly sessions,
  zero-euro non-member booking and existing No-gi or coloured-belt scope without
  a new cancellation marker. Buli's dated calendar retains the Sunday Urhea
  open mat recurrence through 13 December without a new future cancellation.
- Kilo's previously reviewed live calendar supports Saturday open mats only
  through 19 December and has no 26 December occurrence. The series is now
  explicitly bounded to 19 December so the rolling generator cannot extend it
  beyond the source-backed season.
- GB Gym retains the explicit 29 November cancellation and scheduled 27
  December open mat. HJJK, Tundra, Loop, Dojo, Takado and MMA Vantaa retain
  their published schedules and existing access, format and price
  qualifications. Vantaa's 6 December Rajatorppa closure remains excluded with
  venue- and date-specific official evidence.
- HIPKO remains bounded to its expired summer schedule. Combat Academy and
  FireBody retain their current autumn slots but still do not confirm
  outside-club access. TK Sports remains a source-read failure rather than
  cancellation evidence.

No new visitor restriction, format or open-mat-specific price was supported by
the reviewed sources.

## Weekly light check: 10 November 2026

The maintained official sources for every published recurring series, GB Gym's
dated entries and the time-bounded manual-review candidates were checked for
the rolling 10 November 2026–5 January 2027 publication window.

- Buli Urhea's dated calendar lists the 15 November 12:00–13:30 open mat
  normally, then marks the 22 and 29 November and 6 and 13 December sessions
  closed. Only those four occurrences are excluded, each with its own dated
  official calendar URL and review timestamp.
- AOGG's Gymdesk records retain the Erottaja and Sörnäinen weekly sessions,
  zero-euro non-member booking and existing No-gi or coloured-belt scope. GB
  Gym retains the explicit 29 November cancellation and scheduled 27 December
  open mat.
- HJJK, Tundra, Loop, Dojo, Takado and MMA Vantaa retain their published
  schedules and existing access, format and price qualifications. Vantaa's 6
  December Rajatorppa closure remains excluded with venue- and date-specific
  official evidence.
- Kilo remains bounded to the last previously source-backed calendar date, 19
  December. HIPKO remains bounded to its expired summer schedule. Combat
  Academy and FireBody retain their current autumn candidates but still do not
  confirm outside-club access. TK Sports returned a source-read error and was
  retained rather than treated as cancelled.

No new visitor restriction, format or open-mat-specific price was supported by
the reviewed sources.

## Broad discovery: 18 November 2026

The maintained four-city baseline was compared with current official venue
sources and the Finnish BJJ Federation and ADCC Finland club lists. No new
in-scope venue with a first-party public open mat was verified, and Kauniainen
still has no verified active BJJ or submission-wrestling venue.

HIPKO's official autumn announcement added two publishable women's open mats at
Metsälä: 29 November from 12:00 to 14:00 and 20 December from 12:00 to 15:00.
The announcement explicitly welcomes women from all clubs, permits Gi or No-gi,
states that the events are free and requires no advance registration. These are
stored as exact dated events under their own stable series identifier; the
information is not generalized to HIPKO's other open-mat rows.

The other published schedules and dated exceptions retained their existing
times and restrictions. The old HIPKO summer PDF still returns 404 and TK
Sports remains unreadable because of a protocol error. Those access failures
were retained for monitoring and were not interpreted as cancellations or new
access limits.

## Weekly light check: 19 November 2026

The maintained official sources for every published recurring series, the
HIPKO and GB Gym dated entries, and the time-bounded manual-review candidates
were checked for the rolling 19 November 2026–14 January 2027 publication
window.

- HJJK's timetable still lists the Saturday 13:00–15:00 open mat. Its event
  calendar now lists Christmas training and an evening event in Helsinki on
  19 December without identifying the venue. That occurrence remains
  published with a confirmation warning; the unspecific city-level listing is
  not treated as Kaapelitehdas cancellation evidence.
- Kilo's live Asio calendar lists every Saturday 11:00–12:30 open mat through
  19 December and none after that date, so its source-backed seasonal boundary
  remains unchanged. Buli's dated calendar retains the four exact closures on
  22 and 29 November and 6 and 13 December.
- AOGG, Tundra, Loop, Dojo, Takado and MMA Vantaa retain their published
  schedules and existing access, format and price qualifications. Vantaa's
  6 December Rajatorppa closure remains excluded with venue- and date-specific
  official evidence.
- HIPKO's 29 November and 20 December women's open mats and GB Gym's scheduled
  27 December open mat remain supported by their official dated sources. GB
  Gym's 29 November cancellation also remains explicit. TK Sports remains a
  source-read failure rather than cancellation evidence.

No new exclusion, visitor restriction, format or open-mat-specific price was
supported by the reviewed sources.

## Recording a review

## Broad discovery: 16 December 2026

The maintained four-city baseline was compared with current official venue
sources and the Finnish BJJ Federation and ADCC Finland club lists. No new
in-scope venue with a first-party public BJJ or submission-wrestling open mat
was verified, and Kauniainen still has no verified active in-scope venue.

The published schedules and dated events retained their existing times and
restrictions. Dojo Helsinki still lists Saturday 12:00–13:00, MMA Vantaa still
lists the visitor-accessible Sunday 12:00–14:00 session, and GB Gym's official
calendar still lists the 27 December open mat. The old HIPKO summer PDF still
returns 404, TK Sports remains unreadable because of a protocol error, PP
Jiujitsu's domain does not resolve and Vantaan Kamppailukeskus has a certificate
error. These source failures were retained for monitoring and were not treated
as cancellations or new access limits.

Update the registry's `discoveryReviewedAt` and `discoveryReviewNotes` after a
broad review. Update a venue's `checkedAt` only when its official evidence was
actually inspected. Use `datedOpenMats` for exact calendar entries, including
cancellations, and give every row a stable `seriesId` with a matching event
template. Use `candidateOpenMats` for recurring time-bounded slots. Every
recurring `excludedDates` entry requires matching date-specific
`excludedDateEvidence`; never infer an exclusion from another venue, a
different timetable row or a source-read error.

Run `pnpm events:refresh` and `pnpm validate` after every canonical input
change. `src/data/events.json` is generated output and must not be edited
directly.

## Loop, 25 December 2026

Keep the 26 December listing separate from the autumn series. Dated rows with
`secondaryEvidence` retain the listing URL and its own check time and require
both `needs_access_confirmation` and an uncertain template. Check the official
calendar for a replacement schedule before adding recurring Saturdays.
