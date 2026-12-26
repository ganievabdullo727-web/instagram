// Аз матн #хештег ва @номҳоро мегирем.

export function getTags(text: string) {
  const found = [...text.toLowerCase().matchAll(/#([\p{L}\p{N}_]{1,50})/gu)]
  return [...new Set(found.map((el) => el[1]))].slice(0, 30)
}

// Нуқтаи охири ҷумла ба ном дохил намешавад.
export function getNames(text: string) {
  const found = [...text.toLowerCase().matchAll(/@([a-z0-9._]*[a-z0-9_])/g)]
  return [...new Set(found.map((el) => el[1]))].slice(0, 20)
}
