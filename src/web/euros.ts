const THOUSANDS = /\B(?=(\d{3})+$)/g;

/** An amount in euro cents as the interface shows it, such as "2.400,00 €". */
export function formatEuros(cents: number): string {
  const euros = Math.trunc(cents / 100)
    .toString()
    .replace(THOUSANDS, '.');
  const rest = (cents % 100).toString().padStart(2, '0');
  return `${euros},${rest} €`;
}
