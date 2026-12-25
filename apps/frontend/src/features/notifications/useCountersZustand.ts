// 012 · Уведомления · Dev 3 · Daler
// Счётчики видны в меню и на страницах. Образец: docs/code-rules.md, «Общие счётчики».
import { create } from 'zustand'

interface CountersZustand {
  notifications: number
  chats: number
  setNotifications: (count: number) => void
  setChats: (count: number) => void
}

export const useCountersZustand = create<CountersZustand>((set) => ({
  notifications: 0,
  chats: 0,
  setNotifications: (count) => set({ notifications: count }),
  setChats: (count) => set({ chats: count }),
}))
