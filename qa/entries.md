# QA: entries

Start the app with a fresh copy of the synthetic dataset as `CLAUDE.md` says, and open
`http://127.0.0.1:<port>/` in a browser, first at desktop width and then at tablet width (768 px).

## Register an entry (#1)

1. On the start screen, find the entry form. Expected: a plate field with the focus, and a button
   to register the entry; every text is in Spanish and addresses the user as "tú".
2. Type `1234 abc` and register it with the Enter key. Expected: a confirmation showing plate
   `1234ABC` and the current time in Madrid time (HH:MM); the plate field is empty and keeps the
   focus.
3. Type `9876-xyz` and register it with the button. Expected: confirmation for `9876XYZ`, replacing
   the previous one.
4. Type `1234ABC` again and register it. Expected: a message saying that `1234ABC` is already
   inside; no confirmation; the text stays in the field.
5. Register with the field empty. Expected: a message saying the plate is not valid; nothing is
   registered.
6. Type `12#4ABC` and register it. Expected: the same message; the text stays in the field to be
   corrected.
7. Reload the page and type `1234ABC` again. Expected: still "already inside": the entry was saved.
