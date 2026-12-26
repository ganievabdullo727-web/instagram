import {
  House,
  Search,
  Compass,
  SquarePlay,
  MessageCircle,
  Bell,
  SquarePlus,
  UserRound,
  Settings,
  Archive,
  Bookmark,
} from 'lucide-react'

export const navItems = [
  { id: 'home', href: '/', label: 'Главная', icon: House, bottom: 1 },
  { id: 'search', href: '/search', label: 'Поиск', icon: Search, top: 1 },
  { id: 'explore', href: '/explore', label: 'Интересное', icon: Compass, bottom: 2 },
  { id: 'reels', href: '/reels', label: 'Reels', icon: SquarePlay, bottom: 4 },
  { id: 'direct', href: '/direct', label: 'Сообщения', icon: MessageCircle, top: 3 },
  { id: 'notifications', href: '/notifications', label: 'Уведомления', icon: Bell, top: 2 },
  { id: 'create', href: '/create', label: 'Создать', icon: SquarePlus, bottom: 3 },
  { id: 'profile', href: '/profile/demo', label: 'Профиль', icon: UserRound, bottom: 5 },
]

export const accountItems = [
  { id: 'settings', href: '/settings', label: 'Настройки', icon: Settings },
  { id: 'archive', href: '/archive', label: 'Архив', icon: Archive },
  { id: 'saved', href: '/saved', label: 'Сохранённое', icon: Bookmark },
]
