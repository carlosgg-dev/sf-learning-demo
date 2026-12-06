# 2 · Charge a vehicle exit: interface

Every text below is the exact Spanish text the user reads. `<matrícula>` is the normalized plate the
server returns, such as `1234ABC`. `<importe>` is an amount in cents shown in euros as the system
says: two decimals with a decimal comma, a dot between thousands, a non-breaking space and `€`, such
as `5,00 €`, `30,00 €` or `2.400,00 €`. `<entrada>` is the entry as `DD/MM/AAAA HH:MM` in 24 h, such
as `05/12/2026 09:10`, taken from the local time that `enteredAt` carries.

## Navigation

With this issue the app has two screens, so both gain the `Navigation bar` of the system at the top,
across the whole width, with the links `Entrada` (the entry screen, `/`) and `Salida` (the exit
screen, `/salida`), in that order. The link of the screen shown is the current one. The rest of the
entry screen does not change: its column starts `--space-2xl` under the bar.

## Screen: exit

At `/salida`. Hierarchy, top to bottom, in one column as wide as `--size-form-max` at most, aligned
left, with `--space-2xl` around it on desktop and tablet, as on the entry screen:

1. Title `Salida de vehículos`, the screen's one `h1`, in title type.
2. The message area of the system (`Message`), empty until a charge or a failure. It sits between
   the title and the form, `--space-xl` from each.
3. The look-up form:
   - `Text field` labelled `Matrícula`, with no placeholder, the whole column wide, set up as on the
     entry screen: no autocomplete, no spell check, a tablet keyboard starting in capitals, and the
     value shown exactly as typed.
   - `Secondary button` `Buscar`, `--space-md` under the field, as wide as its text. Enter in the
     field presses it as well.
4. The `Charge panel`, `--space-xl` under the form, only while a fee is shown. Inside, top to
   bottom: `Matrícula` with `<matrícula>` in bold; `Entrada` with `<entrada>`; `Total a cobrar` with
   `<importe>` in amount type; the `Checkbox` `Ticket perdido`; and the `Main button`
   `Cobrar salida`.

`Cobrar salida` is the one main action of the screen; `Buscar` is outlined because it is a step
before it. Enter in the plate field always looks up; it never charges.

## States

- **Initial:** message area empty, field empty with the focus, no panel.
- **Looking up:** `Buscar` shows `Buscando…` and cannot be pressed again; Enter does nothing. The
  field keeps its text; the message area and any panel stay as they were.
- **Fee found:** the panel shows the fee of the answer, with `Ticket perdido` not marked. The field
  keeps its text and shows no error. The message area is emptied. The focus moves to
  `Cobrar salida`, so the staff can charge with Enter or Space after telling the driver. A stay of up
  to 30 minutes shows `0,00 €` and is charged the same way.
- **Lost ticket marked or unmarked:** the fee is looked up again for the same plate with the new
  value. Meanwhile the amount shows `Cargando…`, and neither the checkbox nor `Cobrar salida` can be
  used. The answer replaces the amount (`30,00 €` when marked) and the focus stays on the checkbox.
- **Charging:** `Cobrar salida` shows `Cobrando…` and cannot be pressed again; the checkbox and
  `Buscar` cannot be used either. The panel keeps its content.
- **Charged:** a success `Message` with `Salida cobrada. <matrícula>, <importe>.`, where
  `Salida cobrada.` is bold. It replaces any earlier message. The panel goes away, the field is
  emptied, has no error and has the focus, also when the button was pressed with the pointer. The
  message stays until the answer to the next look-up arrives.
- **Fee changed** (the charge answers `fee_changed`): nothing was charged. An error `Message` with
  `No se ha cobrado: el importe ha cambiado.` in bold, followed by
  `Ahora son <importe>. Díselo al conductor y vuelve a cobrar.` The panel shows the new fee of the
  answer, keeps the checkbox as it was, and the focus returns to `Cobrar salida`.
- **Not inside** (`not_inside`, from the look-up or the charge): the field takes its error state with
  `<matrícula> no está dentro.` under it. The field keeps its text and has the focus. The panel goes
  away and the message area is emptied.
- **Plate not valid** (`invalid_plate`, such as for an empty field or `12#4ABC`): the field takes its
  error state with `La matrícula no es válida. Usa de 2 a 10 letras o números.` under it, keeps what
  was typed and has the focus. The panel goes away and the message area is emptied.
- **Failure of the look-up** (no answer, or an error the scenarios do not name): an error `Message`
  with `No se ha podido buscar la matrícula.` in bold, followed by `Inténtalo de nuevo.` The field
  keeps its text, has the focus and shows no field error. Any panel goes away.
- **Failure of the charge or of the recalculation:** an error `Message` with
  `No se ha podido cobrar la salida.` in bold, followed by `Inténtalo de nuevo.` Nothing is shown as
  charged. The panel stays with the fee it showed before and the checkbox as it was before the
  change, and the focus is on `Cobrar salida`.

A field error goes away when the answer to the next look-up arrives, replaced by the state that
answer brings; it is not cleared while typing. Changing the text of the field after a fee is found
removes the panel at once: the fee belongs to the plate looked up, and `Cobrar salida` must never
charge a plate other than the one the field shows.

## Accessibility

- The message area is a live region: the charge is announced politely (`status`) and a failure or a
  changed fee at once (`alert`).
- The field error is tied to the input as its description, and the input is marked invalid while it
  shows.
- The panel is a region named `Cobro de <matrícula>`. Its amount is a polite live region, so the new
  amount is read after the checkbox changes it.
- `Ticket perdido` is a real checkbox with its label; the bar link of the screen shown is marked as
  the current page.
