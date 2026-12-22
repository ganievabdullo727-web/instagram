import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, copyFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
test('AW — четыре решения человека и целостность документов', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'aw-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const cli = fileURLToPath(new URL('aw.mjs', import.meta.url))
  copyFileSync(
    new URL('../workflow.config.json', import.meta.url),
    join(cwd, 'workflow.config.json'),
  )
  mkdirSync(join(cwd, 'tz'))
  mkdirSync(join(cwd, 'changes'))
  const write = (path, text) => writeFileSync(join(cwd, path), text + '\n')
  function run(command, expected = 0) {
    const result = spawnSync(process.execPath, [cli, ...command.split(' ')], {
      cwd,
      encoding: 'utf8',
    })
    assert.equal(result.status, expected, command + ' ' + result.stderr)
  }
  write('tz/discovery.md', 'ответы')
  write('tz/TZ.md', 'R-001 ответ')
  write('tz/features.md', '001-demo R-001')
  write('tz/review.md', 'OK')
  run('spec 001-demo', 1)
  run('approve 1', 1)
  run('approve 1 --confirmed')
  run('spec 001-demo')
  const doc = (file, text) => write('changes/001-demo/' + file + '.md', text)
  doc('spec', '001-AC1 R-001 ЕСЛИ ... ТО ...\nMust NOT ...')
  doc('review', 'OK')
  run('plan 001', 1)
  run('approve 2 001 --confirmed')
  doc('plan', '- [ ] T1 001-AC2 тест: ответ')
  run('analyze 001', 1)
  doc('plan', '- [ ] T1 001-AC1 тест: ответ')
  run('analyze 001')
  run('verify 001', 1)
  run('approve 3 001 --confirmed')
  doc('plan', '- [x] T1 001-AC1 тест: ответ')
  run('verify 001')
  doc('evidence', '001-AC1 PASS лог')
  run('approve 4 001 --confirmed', 1)
  doc(
    'evidence',
    '001-AC1 PASS лог\nКритерии PASS да\nБезопасность PASS да\nСтандарты PASS да\nТесты PASS да',
  )
  run('stop 001', 1)
  run('approve 4 001 --confirmed')
  run('stop 001')
  doc('spec', '001-AC1 R-001 изменено\nMust NOT ...')
  run('stop 001', 1)
  write('tz/TZ.md', 'R-001 другая редакция')
  run('plan 001', 1)
})
