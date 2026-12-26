import { z } from 'zod'
import { readCursor } from './cursor.js'

// Санҷишҳои умумӣ барои ҳамаи router.
export const cursorQuery = z.object({
  cursor: z
    .string()
    .refine((text) => readCursor(text) !== null)
    .optional(),
})
export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{1,30}$/)
  .refine((name) => name !== '.' && name !== '..')
export const password = z.string().min(8).max(200)

// Майдони аввали хатодор, форма онро нишон медиҳад.
export function getField(error: z.ZodError) {
  return error.issues[0]?.path[0]?.toString()
}
