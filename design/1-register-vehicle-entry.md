# 1 · Register a vehicle entry: interface

Every text below is the exact Spanish text the user reads. `<matrícula>` is the normalized plate the
server returns, such as `1234ABC`, and `<hora>` the entry time as `HH:MM` in 24 h, taken from the
local time that `enteredAt` carries.

## Screen: entry

The start screen of the app (`/`). Until the screens of exits and of vehicles inside exist, it has no
navigation.

Hierarchy, top to bottom, in one column as wide as `--size-form-max` at most, aligned left, with
`--space-2xl` around the screen on desktop and tablet:

1. Title `Entrada de vehículos`, the screen's one `h1`, in title type.
2. The message area of the system (`Message`): empty until the first registration or failure. It
   sits between the title and the form, `--space-xl` from each.
3. The form:
   - `Text field` labelled `Matrícula`, with no placeholder. It takes the whole column width.
   - `Main button` `Registrar entrada`, under the field, `--space-md` below it, as wide as its text.
     Enter in the field submits the form as well.

The plate field is a plain text input: no autocomplete, no spell check, and on a tablet the keyboard
starts in capitals. It shows the value exactly as typed: it never changes its case or spaces.

## States

- **Initial:** message area empty, field empty with the focus, button normal.
- **Sending:** the button shows `Registrando…` and cannot be pressed again; Enter does nothing. The
  field keeps its text. The message area keeps what it showed.
- **Registered:** a success `Message` with the text `Entrada registrada. <matrícula> a las <hora>.`,
  where `Entrada registrada.` is bold. It replaces any earlier message. The field is emptied, has no
  error and has the focus, also when the button was pressed with the pointer. The message stays
  until the answer to the next registration arrives.
- **Plate not valid** (the server answers `invalid_plate`, such as for an empty field or `12#4ABC`):
  the field takes its error state with `La matrícula no es válida. Usa de 2 a 10 letras o números.`
  under it. The field keeps what was typed and has the focus. The message area is emptied, so no
  confirmation shows.
- **Already inside:** the field takes its error state with `<matrícula> ya está dentro.` under it.
  The field keeps what was typed and has the focus. The message area is emptied.
- **Failure** (the server does not answer or answers with an error the scenarios do not name): an
  error `Message` with `No se ha podido registrar la entrada.` in bold, followed by
  `Inténtalo de nuevo.` The field keeps its text, has the focus and shows no field error.

When the user registers again after a field error, the error goes away when the answer arrives: it is
replaced by the state that answer brings. The field error is not cleared while typing.

## Accessibility

- The message area is a live region: the success is announced politely (`status`) and the failure
  at once (`alert`).
- The field error is tied to the input as its description, and the input is marked invalid while it
  shows.
- After every answer the focus is in the plate field, so the staff can type the next plate or
  correct this one straight away.
