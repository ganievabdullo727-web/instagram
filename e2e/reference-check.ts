import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

export function getReferenceErrors(spec: string, states: string[], directory?: string) {
  const rows = spec
    .split('\n')
    .filter((el) => el.startsWith('|'))
    .map((el) =>
      el
        .split('|')
        .slice(1, -1)
        .map((item) => item.trim()),
    )
  const header = rows.find((el) => el[0] === 'Экран и состояние')
  if (header?.[1] !== 'Instagram Web' || header[2] !== 'Instagram для iPhone')
    return ['Нет таблицы образцов']
  let errors: string[] = []
  if (rows.length !== states.length + 2 || !states.length)
    errors = ['Число состояний не совпадает с картой']
  for (const state of states) {
    const matches = rows.filter((el) => el[0] === state)
    if (matches.length !== 1 || matches[0].length !== 3) {
      errors = [...errors, state + ' — нужна одна строка с двумя версиями']
      continue
    }
    const [, web, phone] = matches[0]
    for (const version of ['Web', 'iPhone']) {
      const cell = version === 'Web' ? web : phone
      const [link = '', date = '', size = '', language = '', theme = ''] = cell
        .split('·')
        .map((el) => el.trim())
      const source = link.match(/\]\((\.\.\/\.\.\/docs\/samples\/\d{3}\/[\w-]+\.png)\)/)?.[1]
      const invalidPhone =
        version === 'iPhone' &&
        (source === web.match(/\]\(([^)]+)\)/)?.[1] || source?.includes('-web-'))
      let missing: string[] = []
      const label = state + ' — ' + version + ': '
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date
      )
        missing = [...missing, 'дата']
      if (!/^[1-9]\d*\s*[×x]\s*[1-9]\d*$/.test(size)) missing = [...missing, 'размер']
      if (!/^(ru|en)$/i.test(language)) missing = [...missing, 'язык']
      if (!/^(светлая|тёмная)$/i.test(theme)) missing = [...missing, 'тема']
      if (!source || invalidPhone || (directory && !existsSync(resolve(directory, source)))) {
        missing = [...missing, 'источник']
      }
      if (missing.length) errors = [...errors, label + missing.join(', ')]
    }
  }
  return errors
}

// Из корня проекта: node e2e/reference-check.ts. Проверяет записи, без визуальной приёмки.
if (import.meta.main) {
  const map = readFileSync('docs/samples/README.md', 'utf8')
  const states = [...map.matchAll(/<a name="ref-(\d{3})-\d+"><\/a>([^|]+)/g)]
  if (states.length !== 54) throw new Error('В карте ожидается 54 состояния')
  const folders = readdirSync('changes')
  for (const id of new Set(states.map((el) => el[1]))) {
    const folder = folders.find((el) => el.startsWith(id + '-'))
    if (!folder) throw new Error('Нет спецификации ' + id)
    const directory = 'changes/' + folder
    const spec = readFileSync(directory + '/spec.md', 'utf8')
    const names = states.filter((el) => el[1] === id).map((el) => el[2].trim())
    const errors = getReferenceErrors(spec, names, directory)
    if (errors.length) {
      process.exitCode = 1
      console.error(folder + '\n' + errors.join('\n'))
    }
  }
}
