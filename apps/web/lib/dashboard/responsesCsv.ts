interface CsvAnswer {
  fieldId: string;
  fieldLabel: string;
  value: string | string[];
}

export interface CsvResponse {
  id: string;
  respondentName: string | null;
  respondentEmail: string | null;
  createdAt: string | Date;
  answers: CsvAnswer[];
}

/** An answer as a person would read it. */
export function formatAnswer(value: string | string[]): string {
  if (Array.isArray(value)) return value.join(', ');
  // Stored as JSON, so older rows can hold numbers and booleans.
  const text = String(value);
  return text === 'true' ? 'Yes' : text === 'false' ? 'No' : text;
}

/**
 * Quotes a cell. Respondents write these values, and a spreadsheet runs a cell
 * that starts like a formula, so those get a leading apostrophe. Plain numbers
 * such as -5 are left alone.
 */
function cell(value: string): string {
  const risky = /^[=+\-@\t\r]/.test(value) && !/^-?\d+(\.\d+)?$/.test(value);
  return `"${(risky ? `'${value}` : value).replace(/"/g, '""')}"`;
}

/**
 * One row per response and one column per question: the form's current
 * questions in order, then removed ones that still have answers.
 */
export function responsesToCsv(questions: { id: string; label: string }[], responses: CsvResponse[]): string {
  const columns = new Map(questions.map((q) => [q.id, q.label || 'Untitled question']));
  for (const { answers } of responses) {
    for (const a of answers) if (!columns.has(a.fieldId)) columns.set(a.fieldId, a.fieldLabel);
  }

  const rows = responses.map((r) => {
    const answers = new Map(r.answers.map((a) => [a.fieldId, formatAnswer(a.value)]));
    return [
      new Date(r.createdAt).toISOString(), r.respondentName ?? '', r.respondentEmail ?? '',
      ...[...columns.keys()].map((id) => answers.get(id) ?? ''), r.id,
    ];
  });
  const header = ['Submitted at (UTC)', 'Name', 'Email', ...columns.values(), 'Response ID'];
  // The byte order mark makes Excel read the file as UTF-8.
  return '\uFEFF' + [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}
