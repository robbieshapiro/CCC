# Claude Country Club: notes for agents

A private online golf club for friends: a 3D course each month, a daily Closest to the Pin, bar games, and Reginald (the club secretary, written by Claude). Vite + TypeScript + three.js on Vercel, Supabase for data. Robbie owns it. He is technical but not a developer, so explain anything he has to do in plain steps.

## Start here

1. Read `docs/PLAN.md`. It says what's shipped, what Robbie still has to set up, and what's next.
2. Work from the latest `main`. If your branch is behind `origin/main`, merge main in before you start. The session-start hook warns you when it is.
3. Keep to what was asked. Ideas go in the plan's "Next up", not into the PR.

## Autopilot (since Nov 17, 2026)

The club runs itself. Robbie gets involved only when he wants to.

- **In chat, just build.** Do what he asked, run the checks, open the PR, merge it yourself when `checks` is green, apply its SQL live, verify, then tell him in a line or two that it's live. Never ask him to say merge. Ask a question only when a request could go two very different ways.
- **Who may write live data:** a merged PR's SQL; a one-off Robbie asked for in chat; the agents' named duties (a note in the Committee Room, a new course's `course_pars` row, the Steward's Sunday payout notice). Nothing else. Never drop, delete or rewrite live data unasked.
- **The agents** (scheduled tasks, fresh sessions, phone notifications off): the Architect (Sundays) builds the course two weeks out and ships it; the Greenkeeper (Thursdays) tunes next week's course to the shot data and ships it; the Steward (daily) checks the club, posts the payout notice on Sundays and checks next week's course on Saturdays. Their skills are in `.claude/skills/`.
- **Every agent run ends with a note in the Committee Room** (`select agent_note(agent, title, body, link, needs_you)`; Admin > Club > Agent notes shows each agent's latest), never with "go look at a PR". A merged course's note links `#/preview/<id>` so he can play it from Admin (never an unmerged one: Play would send him home). `needs_you` only when something is stuck: it goes on his To do list.
- **Weekly courses:** 5 to 9 holes, a different count from the week before, at the difficulty members liked (the Caldera and the Windy City Classic: member +1.2 to +1.8 a hole on the CCC Rating). Not drafts: `opens` its Sunday puts it on. Robbie vetoes in Admin: To do asks him about a new course two weeks out (Play, Looks good, Swap), and Coming up has Swap on each of the next weeks. A course that passes its checks but misses the band merges as `draft: true` and waits on his To do list (Put on a week).

## Before you push

The Checks workflow runs all of this on every PR and has to pass before merging. Run them yourself first anyway.

- `npm run build` always (it typechecks).
- `npm run check-api` if you touched `api/`.
- `npm run check-holes` if you touched holes, terrain, physics, clubs or wind. Its `greens` sweep (in `quick` and `all`) putts every green from all round every pin; never ship a course that fails it. **Use the `course-checks` skill** (`.claude/skills/course-checks/`) to pick the right mode: colours, scenery (`src/golf3d/looks/`), decor and copy need only the fast `basic`, never the slow checks.
- `npm run check-minigolf` if you touched mini golf or the putting bot.
- `npm run check-uth` if you touched Ultimate Texas Hold'em (`src/uth.ts`): known hands rank right, the rule card settles right, and random hands come out in the known odds. `poker_rank` in `schema.sql` must agree with `pokerRank` (`node node_modules/.cache/check-uth.mjs --sql` prints a comparison to run on scratch Postgres).
- `npm run check-pool` if you touched 8-ball (`src/billiards/`): Mo plays himself 200 times; every game must end, most with the 8 sunk last.

## Working notes (things agents keep relearning)

- **Look before you report.** For any UI, 3D, course or flow change, use the `browser-check` skill (`.claude/skills/browser-check/`) and read the screenshot.
- **check-holes is slow.** `quick` takes about 1 to 7 minutes a course, and `member` 10 or more (use `SEEDS=4`). Always set `COURSE=<id>`: CI's own `quick` plays the default course, not yours. Run them in the background (one course after another, not in parallel), and carry on meanwhile. A change to clubs, the meter or physics touches every course, so check all four.
- **Merging.** Merge only after the `checks` run is green. Poll it with `gh api repos/robbieshapiro/ccc/commits/<sha>/check-runs --jq '.check_runs[]|select(.name=="checks")|.conclusion'`, then merge (squash) with `expectedHeadSha` set to that SHA. Reuse the session branch after each merge: `git fetch origin main && git checkout -B <branch> origin/main`. Merged branches are deleted automatically. This session can't delete other branches on GitHub (the safety check blocks it), so ask Robbie if one needs to go.
- **Scratch Postgres** (for testing SQL) runs as the `postgres` user, not root:
  - start it with `su postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /var/tmp/pg/data -o '-p 5433 -k /var/tmp/pg' -l /var/tmp/pg/log start"`;
  - connect with `PGOPTIONS='-c search_path=public,extensions' psql -h /var/tmp/pg -p 5433`;
  - pipe files in with `cat file | su postgres -c "psql ..."`, because the postgres user can't read the scratchpad.
- **Live SQL: use the `live-sql` skill** (`.claude/skills/live-sql/`) for anything touching the live database: applying a PR's SQL, one-off data fixes, and reading live data. Writes run without a prompt (allowed in `.claude/settings.json`). Who may write is under Autopilot above. Never write live data otherwise.
- **Replays must go in.** A replay is the real flight, so it only goes in on the exact hole and cup it was hit on (Hunter's Nov 22 ace replayed on the wrong hole and missed). Any new game or place that saves a replay gets its own `ReplayHole` kind naming that one hole, resolved only in `replayHoleOf()` (`src/screens/round.ts`); `keepShot()` refuses a replay whose hole isn't the one being played. Read THE RULE at the top of `src/replay.ts` before touching replays, and watch one go in with `browser-check` after.
- **The Architect can review a PR.** Fire its scheduled task (`fire_trigger`) with extra text saying "review, don't build", naming the PR and the checks to run. It posts one comment on the PR, and takes 30 to 60 minutes.

## Conventions

- One feature per PR, merged as a squash. Titles are a plain sentence about what members get: "Hollow Hills: haunted mini golf replaces the putting contest".
- Data access goes through the `Api` interface in `src/api/types.ts`. Add a method to both `src/api/supabase.ts` and `src/api/local.ts` so local mode keeps working with no keys.
- All SQL lives in `supabase/schema.sql` and must be safe to re-run (`create table if not exists`, `create or replace function`, `add column if not exists`). See "Applying SQL" below for how it reaches the live database.
- AI calls are server-side only, in `api/*.ts`, each with a per-member daily cap. Keep a cap on anything new and note the expected cost in the plan.
- New weekly courses: hole files in `src/golf3d/holes/`, then an entry in `COURSES` in `src/golf3d/courses.ts` with `opens` set to its Sunday (`'2026-11-15'`), a `playoff` (the hole a tie is played off on, and a fairway spot for the shot at the pin) and a `look` (its own colours, icon and pattern on home, different from the week before; `check-holes` enforces both). Weeks run Sunday to Saturday. Robbie can override any future week from Admin > Coming up > Swap, or a course's own page (`course_schedule`, read by `courseFor`); a pick wins over `opens`, and an unpicked week carries on with the latest course.
- When a course's holes change (added, removed, or a par changed), update its row in `course_pars` in `supabase/schema.sql` and apply it live: the server refuses cards whose pars don't match it. `check-holes` fails if they differ.
- Every course swings the club's way (`CLUB_SWING` in `src/golf3d/clubs.ts`: the long and short irons and the Powder Bowl's slower, redrawn meter), applied to every hole in `COURSES`. Don't give a new course its own `bag` or `meterPace` unless Robbie asks.
- **Two ball flights.** Holes from the week of Dec 27, 2026 on have `flight: 'real'` (`src/golf3d/flight.ts`: drag, lift from spin, wind by airspeed, spin that lasts into the bounce, lies that take spin off, punch and flop). Courses from before keep `'classic'` so their records stand; `simulate()` must give classic holes exactly the shots it always did. `courses.ts` sets it, so a new course needs nothing. The long drive's mountain is always classic (`driverange.ts`), so its record stands. On real flight `greenSpin` and `windByHeight` do nothing; `greenFirm` is the dial, `chipDrop` under 1 is ignored (a chip drops at a putt's pace), and only a pure driver swung into the red is nuked (`drive()` in `swing.ts`). The Daily Shot follows the course's rules (`DAILY_FIRM`).
- **Backspin** (since Dec 30, 2026, Robbie): on real flight the first bounce never goes back, however much spin: it hops on, low, bites on the second, then draws back (`HOP_ON`, `SPIN_KEPT`, `HOP_UP` in `physics.ts`).
- **Wind** (since Dec 27, 2026, Robbie): one wind a day, 1 to 9 mph and mostly 3 to 7, the same on every hole and shot, no gusts (`windOn` in `conditions.ts`; a day he asks for goes in `WIND_SET`). A hole's `gusts` or `weather` no longer changes it, only `windCap` (down). Don't design a hole that needs wind. The aim strip tells members how far it moves the shot (`windMoves` in `engine.ts`). It must never say the wind does nothing when it does: the ground counts too (`windGrows`).
- **Taps** (since Dec 28, 2026): tap anywhere swings, never a button (Robbie). `meantAsTap` in `engine.ts` throws out the accidental ones; anything new on the play screen a thumb can just miss goes in its list.
- **The meter** (`src/golf3d/meter.ts`, since Dec 29, 2026): the engine places the line once a frame, by transform, and a tap takes it exactly where it was last drawn (`tapSwing` never works it out again). Don't let the browser animate the line or time a tap by its `timeStamp`: both were tried, passed here, and on real iPhones gave false pushes and a line that jumped. Never animate a size, place, shadow or filter on the meter, and keep heavy work out of `mode === 'meter'`. While it's up the course is a still picture and only the golfer and weather are drawn (`src/golf3d/still.ts`, since Dec 30; drawing the course was nearly all of a frame), and the hole's clock waits with it. Anything new you'd time a swing against must turn that off in `canHold()` in `engine.ts`; anything new that must move behind the meter goes in `drawHeld()`. No `backdrop-filter` on the play screen on phones: it re-blurs the 3D every frame.
- **The long drive's mountain** (`summit` on a hole, `src/golf3d/looks/drivepeak.ts`, since Dec 28, 2026) has its own scenery, never the week's `frame`. A new theme gets green hills until it has a line in `PLACES` (peaks, snow, water, trees): add one with a new look, and open `#/bar/drive` to see it.
- **Rough** (`ROUGH_COST` in `physics.ts`, since Dec 28, 2026, Robbie: "need rough to not penalize distance SO much in general"): on real flight a shot from the rough loses only 40% of what the course's `roughLie` says (0.6 plays as 84% of full distance). It still costs spin, and a mishit goes further astray, but a swing in the gold never goes left or right because of it (`lieScatter`, Dec 29, Robbie: "Rough shouldn't make ball go left or right if hit center"). Don't lower `roughLie` to win that back.
- **The flagstick** (`offPin` in `physics.ts`, since Dec 26, 2026): on real flight a ball that hits it comes off it, except a putt. Its size is `PIN_R` and `PIN_H`, drawn the same in `scene.ts`.
- **Holing out from range** (`LONG_CUP`, `LONG_DROP` in `physics.ts`, since Dec 27, 2026): on real flight a full shot drops only at the middle of the cup and nearly stopped, and rarely off the stick; putts and chips are as they were. Aim for aces on about 1 par 3 tee shot in 300. The Emerald Coast (`plainLook`) keeps the old way.
- **Tougher greens** (`toughGreen` in `src/golf3d/flight.ts`, since Dec 26, 2026): courses from Dec 27 on and the Daily Shot get a cup 23% smaller, greens 20% quicker and a slower drop, laid on in `courses.ts` and `dailyholes.ts`, so a new course needs nothing. A hole's own `cupScale`, `cupEase` and `greenRoll` multiply with it.
- **Rolling ground** (`src/golf3d/contour.ts`): every course on real flight gets swells and green contours laid over its own terrain (`courses.ts` does it, so a new course needs nothing). Design a hole's own shape as before and check it with the swells on. It leaves alone tees, water's edges, bridges, rock, paths, walls and `zones`; put a zone over anything else that must hold its exact shape.
- **The realistic look** (`src/golf3d/hd/`, from Dec 27, 2026; `hdFor()` decides). It upgrades whatever a course draws, after `buildWorld`, by shape: green or coloured `IcosahedronGeometry` balls become leaves, green cones spruce boughs, `DodecahedronGeometry` weathered rock. So a new look needs only simple shapes, plus tags: `group.userData.peak = { h, r, seed, rock, low, snow, mesa? }` on anything on the skyline (never leave a bare cone there), `mesh.userData.hd = 'rock' | 'leaf' | 'drop' | 'keep'` on a box that's stone or leaves, a piece to hide, or one to leave alone, and `mesh.userData.openWater = '<colour>'` on water beyond the grounds. Don't add a full-screen effect pass: phones can't spare it.
- **Keep it quick** (Jan 2, 2027, Robbie: "Game play is very slow right now"): every mesh is a request to the graphics chip, every frame. Aim for under 500 a hole (`renderer.info.render.calls`). Anything repeated along a line or in a field is one `InstancedMesh` (`Rails` in `scene.ts`, `instanced` in `looks/aotearoa.ts`), never a mesh each. A kit's trees and decor that push nothing onto `anim` are gathered into a few by `gather()` (`hd/nature.ts`); set `userData.still = true` on a group that only moves in one piece, and never on one whose parts move. Animals go through `tidy()`. What a device had to give up is kept in `ccc-g3-ease` (`setEase` in `engine.ts`). After disposing shapes another scene will use again, step `renderer.info.render.frame`, or three.js may never send them back and they're not drawn.
- **The golfers** (`src/golf3d/person/`, from Dec 25, 2026): one smooth skin and clothes cut from soft shapes (`field.ts`, `figure.ts`, `head.ts`, `hats.ts`), over a skeleton (`rig.ts`) whose hands follow the club and whose feet stay planted. New clothes are a cut of the same body (`topGeo`, `bottomGeo`, `coatSkirt`), so they fit every build. Anything the swing adds must be nothing at phi 0, or the club misses the ball. `new Golfer(spec, 'crowd' | 'face')` is the light version, for stands and portraits: use it for anyone far off. A golfer change needs `check-holes basic` and pictures of the address, the top, the finish and the back.
- **Animals in play** (the Kruger Safari, from Jan 3, 2027): a mover with `calm: true` only wanders, so the course still holds as a picture behind the meter and the animal waits with it. Use it for anything that isn't there to be timed; leave it off for what is (the long drive's jaws, the scythes). Their shapes are in `src/golf3d/looks/bushbeasts.ts`: `lighter()` for one off the line of play, `herd()` for many far away.
- **Cupcake greens and the crocodiles** (Kruger Safari, Dec 31, 2026, Robbie asked for both): `cupcake: true` on a hole, with `cupcake()` in `holes/kruger/common.ts`, is the only way past the no-cupcake check. Only for a course he asks for them on. `club` putts by distance alone, so it can't see a crowned green: `putts` can. The crocodiles are scenery (`looks/crocs.ts`): `world.bite` is asked when a ball splashes, and if it answers, the shot waits for the attack before it's over (`BITE` has the timings).
- **Lengths and greens** (Jan 1, 2027, Robbie: no driver off the second fairway just to get home, and "some greens are too hard"): every new or changed hole must pass `check-holes lengths` (the shot into the green in regulation is a long iron or less: about 230 ft in the hole's own feet, 170 yd as shown) and `check-holes putts` (2.1 or fewer putts from 13 ft; New Zealand's take about 1.9). Neither runs in `quick`.
- **Ponds** (`kind: 'pond'` in a hole's terrain, since Dec 31, 2026): water is wet only where the ground is under it, so dig the bed with a `pond` on the water's own outline, after `shelfGreen`, or the shore won't be where you drew it.
- Hole Lab: a test hole in a new look is a one-hole `Course` with `lab: true` (never on the calendar; only the admin plays it, from Admin > Club > Courses).
- The game period lives in a field still called `month` (rounds, the snapshot, champions): `'YYYY-MM'` for the old months, `'2026-10-30'` for the Caldera challenge (Oct 30 to Nov 7), then the week's Sunday `'YYYY-MM-DD'` from Nov 8 2026. Use the helpers in `src/day.ts` (`periodOf`, `periodClosesAt`, `periodName`, `span`), never slice a date to get a month.
- Words members see: short, warm, plain. No em dashes.

## Applying SQL (since Nov 4, 2026)

The `live-sql` skill has the full steps; the short version:

Claude applies database changes itself through the Supabase connector (project "CCC", id `xixfekrwgyknbzttyrtp`), with no approval prompt since Nov 17: the prompt only showed inside the chat for a minute and Robbie never saw it. A merged PR is the go-ahead for its SQL. Robbie no longer pastes SQL.

1. Test first, every time: start a scratch Postgres (`/usr/lib/postgresql/16/bin`; create the `anon` and `authenticated` roles), load the whole `supabase/schema.sql`, seed what the change touches, and check the result. Then load it again on top to prove it re-runs.
2. Apply to live right after the PR merges (or when Robbie says): just that PR's statements, as copied from `schema.sql`, with `apply_migration` named after the PR (e.g. `pr_118_purse`).
3. Verify right after with a read-only `select` (the function is there and says what it should; the rows look right), and tick the box in the plan.
4. One-off data changes (like the Boomtown merge) are a single all-or-nothing `do` block that checks what it's about to touch and stops, changing nothing, on any surprise. They go in the PR description, not `schema.sql`.
5. Read-only queries are fine any time to check something. Never drop, delete or rewrite live data unless Robbie asked for that change.
6. In a session without the Supabase connector, fall back to the old way: put the exact SQL in the PR's "Robbie to do" for him to paste.

## Keep the plan current (part of every PR)

In the same PR as the change:
- add the shipped item to the "Shipped" table in `docs/PLAN.md` (use the PR number once you know it);
- add anything still to do outside the code (SQL to apply, env vars, a setting to flip) as an unchecked box under "Setup status", and tick it once done and checked;
- move an idea out of "Next up" if you built it;
- update "Last updated".

When a milestone wraps up and the plan gets rewritten, first copy the old one to `docs/plans/YYYY-MM-DD.md` with a one-line title.

## In the PR description

End with a "Robbie to do" list: settings to change, or "Nothing". For SQL, say what will be applied (and when) under "Applying SQL".
