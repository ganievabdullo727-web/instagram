import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

function requireThat(ok, message) {
  if (!ok) throw new Error(message)
}
function read(path) {
  requireThat(existsSync(path), 'Требуется файл ' + path)
  const content = readFileSync(path, 'utf8').trim()
  requireThat(content, 'Пустой файл ' + path)
  return content
}
const config = JSON.parse(read('workflow.config.json'))
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const ids = (text, pattern) => new Set(text.match(pattern) || [])
function covers(expected, actual, context) {
  for (const id of expected) requireThat(actual.has(id), context + ' — отсутствует ' + id)
}
const requirements = (text) => ids(text, /\bR-\d{3,}\b/g)
const criteria = (text) => ids(text, /\b\d{3}-AC[1-9]\d*\b/g)
const tasks = (text) => ids(text, /\bT[1-9]\d*\b/g)
function rows(text, pattern) {
  return text.split('\n').filter((line) => pattern.test(line))
}
function product() {
  const tz = read('tz/TZ.md')
  const features = read('tz/features.md')
  const req = requirements(tz)
  requireThat(req.size && !/\[ПРЕДПОЛОЖЕНИЕ\]/i.test(tz), 'Проверь требования ТЗ')
  covers(req, requirements(features), 'features.md')
  covers(requirements(features), req, 'TZ.md')
  return features
}
function verifyChain(level, folder, approve = false, analyze = false) {
  const features = product()
  const base = 'changes/' + folder + '/'
  const files = ['tz/discovery.md', 'tz/TZ.md', 'tz/features.md', 'tz/review.md']
  let ac, plan
  for (let gate = 1; gate <= level; gate++) {
    if (gate === 2) {
      const feature = features.split('\n').find((line) => line.trim().startsWith(folder + ' '))
      requireThat(feature, 'Нет функции ' + folder + ' в tz/features.md')
      const spec = read(base + 'spec.md')
      const lines = rows(spec, /^\d{3}-AC[1-9]\d* /)
      ac = criteria(spec)
      requireThat(
        ac.size && lines.length === ac.size && /Must NOT/i.test(spec),
        'Проверь критерии и Must NOT',
      )
      const linked = new Set()
      for (const line of lines) {
        const key = line.split(' ')[0]
        requireThat(
          key.startsWith(folder.slice(0, 3) + '-AC') && !linked.has(key) && requirements(line).size,
          'Проверь ' + line,
        )
        linked.add(key)
        covers(requirements(line), requirements(feature), feature)
      }
      covers(ac, linked, 'spec.md')
      covers(requirements(feature), requirements(lines.join('\n')), 'spec.md')
      files.push(base + 'spec.md', base + 'review.md')
    }
    if (gate === 3) {
      plan = read(base + 'plan.md')
      const matrix = rows(plan, /^- \[[ xX]\] T[1-9]\d* /)
      for (const row of matrix)
        requireThat(
          criteria(row).size && /тест:\s*\S/i.test(row),
          'Нужны критерий и тест для ' + row,
        )
      covers(ac, criteria(matrix.join('\n')), 'plan.md')
      covers(criteria(plan), ac, 'spec.md')
      covers(tasks(plan), tasks(matrix.join('\n')), 'plan.md')
      files.push(base + 'plan.md')
    }
    if (gate === 4) {
      const evidence = read(base + 'evidence.md')
      requireThat(!/^- \[ \]/m.test(plan), 'Есть незакрытые задачи')
      requireThat(
        !/^(?:\d{3}-AC\d+|Критерии|Безопасность|Стандарты|Тесты) FAIL\b/m.test(evidence),
        'Остались ошибки в отчёте',
      )
      covers(ac, criteria(rows(evidence, /^\d{3}-AC\d+ PASS \S/).join('\n')), 'evidence.md')
      for (const lens of ['Критерии', 'Безопасность', 'Стандарты', 'Тесты'])
        requireThat(evidence.includes(lens + ' PASS '), 'Нет ревью — ' + lens)
      files.push(base + 'evidence.md')
    }
    if (gate === 3 && analyze) return
    const file = (gate === 1 ? 'tz/' : base) + 'gate-' + gate + '.txt'
    const hash = createHash('sha256')
    for (const path of files) {
      const text = read(path).replaceAll('\r\n', '\n')
      hash.update(
        path +
          '\0' +
          (gate === 3 && path === base + 'plan.md'
            ? text.replace(/^- \[[xX]\]/gm, '- [ ]')
            : text) +
          '\0',
      )
    }
    const digest = hash.digest('hex')
    if (approve && gate === level) {
      requireThat(
        process.argv.includes('--confirmed'),
        'Только человек после ревью может указать --confirmed',
      )
      writeFileSync(file, digest + '\n')
    } else
      requireThat(
        existsSync(file) && read(file) === digest,
        'Не утверждены или изменились документы ворот ' + gate,
      )
    files.push(file)
  }
}
function main() {
  const [action, arg, id] = process.argv.slice(2)
  if (action === 'doctor' || action === 'init-project') {
    for (const file of ['AGENTS.md', 'CLAUDE.md', 'package.json', 'docs/workflow.md']) read(file)
    for (const file of [
      'apps/frontend/package.json',
      'apps/backend/package.json',
      'packages/shared/package.json',
      'docker-compose.yml',
      '.github/workflows/check.yml',
      '.husky/pre-commit',
      'apps/backend/prisma/schema.prisma',
      'package-lock.json',
    ])
      read(file)
    const servers = JSON.parse(read('.mcp.json')).mcpServers
    const codex = read('.codex/config.toml')
    for (const name of ['github', 'context7', 'playwright']) {
      const target =
        servers[name]?.url || servers[name]?.args?.find((arg) => arg.startsWith('@playwright/mcp@'))
      requireThat(
        target && codex.includes('[mcp_servers.' + name + ']') && codex.includes(target),
        'Проверь настройки MCP ' + name,
      )
    }
    requireThat(Object.keys(config.commands).length === 10, 'Ожидаются 10 команд AW')
    for (const dir of [
      'tz',
      'specs',
      'changes',
      'docs/adr',
      'apps/frontend',
      'apps/backend',
      'packages/shared',
    ])
      requireThat(existsSync(dir), 'Нет ' + dir)
    for (const command of Object.keys(config.commands)) {
      read('.agents/skills/aw-' + command + '/SKILL.md')
      read('.claude/commands/aw/' + command + '.md')
    }
    console.log('Каркас и инструкции AW найдены.')
    if (action === 'doctor') return
  } else if (action === 'approve' && arg === '1') verifyChain(1, null, true)
  else if (action === 'write-tz') read('tz/discovery.md')
  else if (action === 'review-tz') product()
  else if (action !== 'discover') {
    const levels = {
      spec: 1,
      plan: 2,
      implement: 3,
      verify: 3,
      stop: 4,
      archive: 4,
      check: 3,
      analyze: 3,
    }
    const level = action === 'approve' ? Number(arg) : levels[action]
    requireThat(
      [1, 2, 3, 4].includes(level),
      'Используй doctor, analyze, approve, check или команду из workflow.config.json',
    )
    let name = action === 'approve' ? id : arg
    if (action === 'check') {
      const branch = git('branch', '--show-current')
      requireThat(
        branch.startsWith(config.branchPrefix),
        'Нужна ветка ' + config.branchPrefix + 'NNN-name',
      )
      name = branch.slice(config.branchPrefix.length)
    }
    requireThat(
      /^\d{3}(-[a-z0-9]+)*$/.test(name || ''),
      'Укажи ID функции, например 004 или 004-name',
    )
    const matches = readdirSync('changes').filter((dir) => dir.startsWith(name.slice(0, 3) + '-'))
    if (name.length === 3 && action !== 'check') name = matches[0]
    requireThat(
      name &&
        /^\d{3}(-[a-z0-9]+)+$/.test(name) &&
        matches.length <= 1 &&
        (!matches.length || matches[0] === name),
      'Проверь имя и уникальность функции',
    )
    verifyChain(level, name, action === 'approve', action === 'analyze')
    if (action === 'spec') {
      requireThat(
        product()
          .split('\n')
          .some((line) => line.trim().startsWith(name + ' ')),
        'Сначала зарегистрируй функцию в ТЗ',
      )
      mkdirSync('changes/' + name, { recursive: true })
    }
    if (action === 'implement')
      requireThat(
        git('branch', '--show-current') === config.branchPrefix + name,
        'Переключись на ветку ' + config.branchPrefix + name,
      )
    console.log('Функция ' + name)
  }
  console.log(config.commands[action] || 'Проверка пройдена.')
}
try {
  main()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
