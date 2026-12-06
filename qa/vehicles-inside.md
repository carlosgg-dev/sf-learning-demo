# QA: vehicles inside

Start the app with a fresh copy of the synthetic dataset as `CLAUDE.md` says, and open
`http://127.0.0.1:<port>/` in a browser, first at desktop width and then at tablet width (768 px).
The synthetic dataset has three vehicles inside, in Madrid time: `7788KLM` since 04/12/2026 at
19:05, `4321BCD` since 05/12/2026 at 08:40 and `2468GHJ` since 05/12/2026 at 09:55. Texts and
dates appear as the interface note `design/3-*.md` writes them.

## See the vehicles inside (#3)

1. Go to the screen of vehicles inside from the app navigation. Expected: the count says 3
   vehicles are inside; the list shows `2468GHJ` (05/12/2026 09:55), `4321BCD` (05/12/2026 08:40)
   and `7788KLM` (04/12/2026 19:05), in that order; every text is in Spanish and addresses the user
   as "tú".
2. Type `21 b` in the filter. Expected: only `4321BCD` stays in the list, while typing; the count
   still says 3.
3. Change the filter to `788-klm`. Expected: only `7788KLM`.
4. Change the filter to `0000ZZZ`. Expected: a message saying no vehicle inside matches it; the
   count still says 3.
5. Empty the filter. Expected: the three vehicles again.
6. Go to the entry screen and register `1234 abc`. Go back to the screen of vehicles inside.
   Expected: 4 vehicles; `1234ABC` first, with today's date and the current Madrid time.
7. Go to the exit screen and charge the exit of `1234ABC`. Go back to the screen of vehicles
   inside. Expected: 3 vehicles, without `1234ABC`.
8. Charge the exits of `2468GHJ`, `4321BCD` and `7788KLM`, then reload the screen of vehicles
   inside. Expected: a message saying no vehicle is inside, and no list.
