import { Transform } from 'class-transformer';

export function CleanText() {
  return Transform(({ value }) =>
    typeof value === 'string'
      ? value.replace(/[<>\p{Cc}]/gu, ' ').trim()
      : value,
  );
}
