# Rehearsal: game-style banners (v0.2, 2026-12-05)
Gold: payout-flow (copy kept under 05_시연/게임형배너_샘플/reference-payout-flow). Kept Stage, retained layers, staggered entrances, once playback, compact design, result poster.
Changed from v0.1: three scenes (battle, matchup, pokedex) on one shared frame (BannerTabs/BannerModule). Composition is now corner bleed + satellite: the tool window is the hero (24px gutter top/left of its visible start, bled off right and bottom), the game screen is a satellite card (--ss-shadow-satellite) straddling the window's left edge over its empty left margin; compact stacks the card over the window's title bar (lights hidden under it) with the tool content below. Stage clips overflow.
Beats: battle 0.6/3.4/6.4/8.8s, matchup 0.6/3.0/6.0/8.6s, pokedex 0.6/3.0/5.9/8.5s; 5s end hold each.
Review fixes from film --gate: dialog/tag text swaps crossfade between two mounted layers (no size jump); placeholders crossfade into values (Slot) instead of pop/typing; sprite enters 90px instead of 280px so it never crosses the arena edge; will-change on landing transforms; compact eyebrow 11px; reason as two lines; placeholders (×?, empty stat bars) fill the window from frame one.
Film: run, headless Edge, 1280 and 390, every 500ms x32. Result: rehearsal passed on all six, 0 findings (status inconclusive: sampling gaps over 9ms on this machine). Contact sheets read by eye. Log: 05_시연/게임형배너_샘플/film/gate-2026-12-05.txt.
Also: no box-shadow on non-satellite absolute shapes (clouds, platform, dialog, leaves use borders/pseudo-elements) so only the game card reads as a satellite; battle action label crossfades.
Not checked: file URL execution of the single HTML, OS-level reduced-motion toggle (poster checked with --reduced).
Data: saved local server responses only. No API call during playback.
Status: preview awaiting user feedback, not deployed.
