import type { Recipient } from '@/tickets-portal/types/certificates';

/** Splits CSV, or tab-separated text pasted from a spreadsheet, honouring quotes. */
function parseTable(text: string): string[][] {
  const separator = text.split('\n', 1)[0].includes('\t') ? '\t' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"' && cell === '') quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      rows.push([...row, cell]);
      row = [];
      cell = '';
    } else if (char !== '\r') cell += char;
  }
  if (quoted) throw new Error('A quoted value is never closed.');
  rows.push([...row, cell]);
  return rows.filter((cells) => cells.some((value) => value.trim()));
}

const COLUMNS = ['name', 'email', 'detail'];

/** Columns: name, email, detail (session or contribution). A header row is optional. */
export function parseRecipients(text: string): Recipient[] {
  const rows = parseTable(text.replace(/^\uFEFF/, ''));
  const first = rows[0]?.map((value) => value.trim().toLowerCase()) ?? [];
  const header =
    (first.includes('name') || first.includes('email')) && !first.some((value) => value.includes('@'));
  if (header) {
    const unknown = first.filter((value) => value && !COLUMNS.includes(value));
    // Dropping a column would issue certificates without it, and they cannot be edited.
    if (unknown.length || !first.includes('name'))
      throw new Error(`The header must use only these column names: ${COLUMNS.join(', ')}.`);
  }
  const column = (key: string, fallback: number) => (header ? first.indexOf(key) : fallback);
  const [name, email, detail] = [column('name', 0), column('email', 1), column('detail', 2)];
  return rows.slice(header ? 1 : 0).map((cells) => ({
    name: cells[name]?.trim() ?? '',
    email: cells[email]?.trim() ?? '',
    detail: cells[detail]?.trim() ?? '',
  }));
}
