# 3 · See the vehicles inside: interface

Every text below is the exact Spanish text the user reads. `<matrícula>` is the normalized plate the
server returns, such as `4321BCD`. `<entrada>` is the entry as `DD/MM/AAAA HH:MM` in 24 h, such as
`05/12/2026 08:40`, taken from the local time that `enteredAt` carries, as on the exit screen. `<n>`
is the number of vehicles inside, in digits. `<filtro>` is the text of the filter exactly as typed.

## Navigation

The `Navigation bar` gains a third link, `Dentro`, to this screen (`/dentro`), after `Entrada` and
`Salida`, in that order. On this screen `Dentro` is the current link. The entry and exit screens do
not change otherwise.

## Screen: vehicles inside

At `/dentro`. Hierarchy, top to bottom, in one column as wide as `--size-form-max` at most, aligned
left, with `--space-2xl` around it on desktop and tablet, as on the entry and exit screens. Parts of
the screen are `--space-xl` apart.

1. Title `Vehículos dentro`, the screen's one `h1`, in title type.
2. The message area of the system (`Message`), empty unless the list could not be read.
3. The count, a paragraph in heading type, bold, in text colour, with tabular figures:
   `Hay <n> vehículos dentro.`, and `Hay 1 vehículo dentro.` for one. It is always the total
   inside, whatever the filter shows.
4. The filter: `Text field` labelled `Buscar matrícula`, with no placeholder, the whole column
   wide, set up as the plate field of the other screens: no autocomplete, no spell check, a tablet
   keyboard starting in capitals, and the value shown exactly as typed. It has no button: the list
   follows what is typed at each keystroke, and Enter does nothing.
5. The `Table` of vehicles inside, the whole column wide, with two columns: `Matrícula`, with
   `<matrícula>` in bold, and `Entrada`, with `<entrada>`. One row per vehicle, in the order the
   server returns, the latest entry first. The table is not sortable and its rows do nothing when
   tapped. A long list makes the page scroll; the bar and the title scroll with it.

The screen has no main button: it only reads.

## States

- **Loading** (from opening the screen until the answer arrives): `Cargando…` in the loading
  pattern of the system where the count would start. No count, filter or table yet.
- **Vehicles inside:** the count, the empty filter and the table with every vehicle.
- **Filtered:** while the filter has text, the table keeps only the rows whose plate contains the
  text normalized as decision 3 says, in the same order. The count does not change. Emptying the
  filter shows every row again.
- **No match:** when the filter leaves no row, the table is replaced by the `Empty` pattern with
  `Ningún vehículo dentro coincide con «<filtro>».` The count and the filter stay, and the filter
  keeps the focus while typing.
- **No vehicle inside** (the answer is an empty list): the `Empty` pattern with
  `No hay vehículos dentro.` takes the place of the count, the filter and the table, none of which
  shows.
- **Failure** (the server does not answer or answers with an error): an error `Message` with
  `No se ha podido cargar la lista.` in bold, followed by `Recarga la página para intentarlo de
  nuevo.` No count, filter or table shows, so no count can be taken for a real one.

## Accessibility

- The message area is a live region; the failure is announced at once (`alert`).
- The table is a real table named `Vehículos dentro`, with `Matrícula` and `Entrada` as column
  header cells.
- The `No match` text is a polite live region (`status`), so a screen reader hears that the filter
  left nothing; it is announced again when `<filtro>` changes while no row matches.
- No control takes the focus when the screen opens: the staff first read the count and the list.
- The bar link `Dentro` is marked as the current page on this screen.
