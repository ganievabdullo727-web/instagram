import { create } from 'zustand'

// Овоз барои ҳамаи Reels якто аст: як бор кушодед, дигараш ҳам бо овоз мехонад.
interface SoundStore {
  muted: boolean
  setMuted: (muted: boolean) => void
}

export const useSoundZustand = create<SoundStore>((set) => ({
  muted: true,
  setMuted: (muted) => set({ muted }),
}))
