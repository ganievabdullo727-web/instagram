// 010 · Одамони намоишӣ · Dev 2 · Murod
// Ҳама одамон бофта мебошанд. Сурат ва видеоҳоро худамон кашидем: apps/backend/prisma/demo.
// scene — номи файлҳо: <scene>.mp4 ва <scene>-1.jpg, -2.jpg, -3.jpg.

export type DemoPerson = {
  username: string
  fullName: string
  bio: string
  scene: string
  photoText: string
  videoText: string
}

export const demoPeople: DemoPerson[] = [
  {
    username: 'nilufar.sea',
    fullName: 'Нилуфар',
    bio: 'Море, закаты и тёплый песок',
    scene: 'ocean',
    photoText: 'Вечер у воды. Три кадра за десять минут #море #закат',
    videoText: 'Слушаем волны вместо новостей #море #релакс',
  },
  {
    username: 'komron.north',
    fullName: 'Комрон',
    bio: 'Охочусь за северным сиянием',
    scene: 'aurora',
    photoText: 'Небо меняло цвет каждую минуту #сияние #ночь',
    videoText: 'Ради этого стоило не спать #сияние #путешествия',
  },
  {
    username: 'zarina.city',
    fullName: 'Зарина',
    bio: 'Город после заката',
    scene: 'city',
    photoText: 'Огни, вода и ни одной пробки #город #ночь',
    videoText: 'Ночной город живёт своей жизнью #город',
  },
  {
    username: 'daler.dunes',
    fullName: 'Далер',
    bio: 'Пустыня, песок и тишина',
    scene: 'dunes',
    photoText: 'Песок каждый день рисует новый узор #пустыня #закат',
    videoText: 'Ветер работает лучше любого художника #пустыня',
  },
  {
    username: 'madina.winter',
    fullName: 'Мадина',
    bio: 'Зима круглый год',
    scene: 'snow',
    photoText: 'Первый снег в лесу #зима #лес',
    videoText: 'Снегопад без звука города #зима #релакс',
  },
  {
    username: 'parviz.sky',
    fullName: 'Парвиз',
    bio: 'Смотрю на мир выше облаков',
    scene: 'clouds',
    photoText: 'Окно у крыла — лучшее место #небо #полёт',
    videoText: 'Облака на рассвете #небо #утро',
  },
  {
    username: 'sitora.hills',
    fullName: 'Ситора',
    bio: 'Горы, туман и ранние подъёмы',
    scene: 'mist',
    photoText: 'Горы просыпаются слоями #горы #утро',
    videoText: 'Туман уходит за пять минут #горы #путешествия',
  },
  {
    username: 'firuz.rain',
    fullName: 'Фируз',
    bio: 'Люблю дождь за окном',
    scene: 'rain',
    photoText: 'Капли на стекле и огни вдалеке #дождь #город',
    videoText: 'Дождь, чай и никуда не спешить #дождь #релакс',
  },
  {
    username: 'mehrona.dive',
    fullName: 'Мехрона',
    bio: 'Подводный мир и рыбы',
    scene: 'sea',
    photoText: 'На глубине свет совсем другой #море #дайвинг',
    videoText: 'Они совсем не боятся #дайвинг #природа',
  },
  {
    username: 'sherzod.road',
    fullName: 'Шерзод',
    bio: 'Дорога, музыка и закат',
    scene: 'road',
    photoText: 'Прямо и до самого солнца #дорога #закат',
    videoText: 'Включай любимый трек и поехали #дорога #путешествия',
  },
  {
    username: 'gulnora.light',
    fullName: 'Гульнора',
    bio: 'Праздники и огни',
    scene: 'fireworks',
    photoText: 'Небо сегодня праздничное #салют #праздник',
    videoText: 'Лучший вид с крыши #салют #город',
  },
  {
    username: 'olim.camp',
    fullName: 'Олим',
    bio: 'Походы, костёр и звёзды',
    scene: 'campfire',
    photoText: 'Чай на костре вкуснее #поход #лес',
    videoText: 'Можно смотреть бесконечно #поход #релакс',
  },
]

export const demoComments = [
  'Очень красиво!',
  'Где это снято?',
  'Хочу туда прямо сейчас',
  'Лучший кадр недели',
  'Сохранил себе',
]
