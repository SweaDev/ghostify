/** How something the user asked for went. */
export interface NoteText {
  ok: boolean;
  text: string;
}

/** Says how it went, under what was asked (nothing without a note). */
export const Note = ({ note }: { note?: NoteText }) =>
  note ? (
    <p
      role="status"
      className={`rounded-lg p-2 text-sm ${note.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'}`}
    >
      {note.text}
    </p>
  ) : null;
