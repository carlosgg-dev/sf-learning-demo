export interface LocalDateTime {
  /** DD/MM/AAAA */
  readonly date: string;
  /** HH:MM, 24 h */
  readonly time: string;
}

const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2}):\d{2}[+-]\d{2}:\d{2}$/;

/** Reads an instant the server gives in the local time of the car park, with its offset. */
export function readLocalDateTime(text: string): LocalDateTime {
  if (!LOCAL_DATE_TIME.test(text)) {
    throw new RangeError(`Not a local date-time with offset: ${text}`);
  }
  return {
    date: text.replace(LOCAL_DATE_TIME, '$3/$2/$1'),
    time: text.replace(LOCAL_DATE_TIME, '$4'),
  };
}
