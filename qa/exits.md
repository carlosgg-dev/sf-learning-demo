# QA: exits

The fee depends on the time, so the app runs with a fixed clock (decision 2, "Clock of acceptance
and QA"). From the worktree, write the instant in a clock file, then start the app with a fresh copy
of the synthetic dataset as `CLAUDE.md` says, adding the variable to the start command:

```sh
mkdir -p .tmp && printf '2026-12-05T12:00:00+01:00' > .tmp/qa-clock
CLOCK_OVERRIDE_PATH=.tmp/qa-clock PORT=<port> node --env-file=.env src/server/main.ts
```

Open `http://127.0.0.1:<port>/` in a browser, first at desktop width and then at tablet width
(768 px). The synthetic dataset has three vehicles inside, in Madrid time: `7788KLM` since 04/12 at
19:05, `4321BCD` since 05/12 at 08:40 and `2468GHJ` since 05/12 at 09:55. Amounts and dates appear
as the interface note `design/2-*.md` writes them.

## Charge an exit (#2)

1. Go to the exit screen from the app navigation. Expected: a plate field with the focus and a
   button to look up the fee; every text is in Spanish and addresses the user as "tú".
2. Type `4321 bcd` and look it up with the Enter key. Expected: plate `4321BCD`, entered on 05/12
   at 08:40, has to pay €10.00 (4 hours at €2.50).
3. Charge the exit. Expected: a confirmation that `4321BCD` is charged €10.00; the plate field is
   empty and keeps the focus.
4. Look up `4321BCD` again. Expected: a message saying it is not inside; nothing to charge.
5. Look up `7788KLM`. Expected: entered on 04/12 at 19:05, has to pay €29.00 (€9.50 on the 4th and
   €19.50 on the 5th).
6. Mark the ticket as lost. Expected: the amount becomes €30.00. Charge it. Expected: a
   confirmation that `7788KLM` is charged €30.00.
7. Look up `2468GHJ`. Expected: entered on 05/12 at 09:55, has to pay €7.50. Without charging it,
   write `2026-12-05T12:56:00+01:00` in `.tmp/qa-clock`, then charge the exit. Expected: a message
   saying the fee is now €10.00; nothing is charged yet. Charge it again. Expected: a confirmation
   that `2468GHJ` is charged €10.00.
8. Look up `0000ZZZ`. Expected: a message saying it is not inside; the text stays in the field.
9. Look up with the field empty, then `12#4ABC`. Expected: each time, a message saying the plate is
   not valid; the text stays in the field to be corrected.
10. Go to the entry screen and register `4321BCD`. Expected: the entry is registered at 12:56: the
    vehicle left in step 3, so it can enter again.
