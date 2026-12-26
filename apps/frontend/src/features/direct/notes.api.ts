// Заметкаҳо болои рӯйхати чатҳо: дархостҳо аз браузер.
import type { ErrorCode, Note, NoteInput, NoteList } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function getNotes() {
  try {
    const { data } = await api.get<NoteList>('/direct/notes')
    return data
  } catch {
    return null
  }
}

// Строка — код ошибки, объект — готовая запись.
export async function saveNote(input: NoteInput): Promise<Note | ErrorCode> {
  try {
    const { data } = await api.put<Note>('/direct/notes', input)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deleteNote(): Promise<ErrorCode | undefined> {
  try {
    await api.delete('/direct/notes')
  } catch (error) {
    return getErrorCode(error)
  }
}
