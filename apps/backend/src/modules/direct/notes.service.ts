import type { NoteInput, NoteTrack } from '@instagram/shared'
import { getNames } from '../../lib/text.js'
import { prisma } from '../../lib/prisma.js'
import { sendToUser } from '../notifications/notifications.events.js'
import { deleteNote, getNotes, saveNote } from '../preview/preview.service.js'

// Заметкаҳо дар модули preview меистанд. Direct ба онҳо мусиқӣ, @ном ва сигнал илова мекунад.
export const noteTracks = ['morning', 'neon', 'rain', 'drive', 'dream', 'party'] as const

type NoteRow = Awaited<ReturnType<typeof saveNote>>

// Мусиқӣ дар охири матн аст: аломати ♫ ва рақам. Дар база сутуни алоҳида надорад.
function toNote({ text, ...note }: NoteRow) {
  const found = text.match(/^(.*?) ?♫(\d)$/s)
  const track: NoteTrack | null = found ? (noteTracks[Number(found[2])] ?? null) : null
  return { ...note, text: track && found ? found[1] : text, track }
}

// GET /api/direct/notes
export async function getMyNotes(userId: string) {
  const { own, items } = await getNotes(userId)
  return { own: own && toNote(own), items: items.map((el) => toNote(el)) }
}

// Заметкаро кӣ мебинад: онҳое, ки ба ҳамдигар обунаанд, мисли getNotes.
async function sendNoteEvent(userId: string) {
  const friends = await prisma.user.findMany({
    where: {
      followers: { some: { status: 'ACCEPTED', followerId: userId } },
      following: { some: { status: 'ACCEPTED', ownerId: userId } },
    },
    select: { id: true, username: true },
  })
  for (const el of friends) sendToUser(el.id, 'note', { userId })
  return friends
}

// PUT /api/direct/notes
// Заметкаи нав ҷои кӯҳнаро мегирад ва 24 соат меистад. Дӯсти @номбаршуда сигнал мегирад.
export async function saveMyNote(userId: string, { text, track }: NoteInput) {
  const mark = track ? '♫' + noteTracks.indexOf(track) : ''
  const note = await saveNote(userId, (text + ' ' + mark).trim())
  const friends = await sendNoteEvent(userId)
  const names = getNames(text)
  for (const el of friends) {
    if (names.includes(el.username)) {
      sendToUser(el.id, 'mention', { username: note.user.username })
    }
  }
  return toNote(note)
}

// DELETE /api/direct/notes
export async function deleteMyNote(userId: string) {
  await deleteNote(userId)
  await sendNoteEvent(userId)
}
