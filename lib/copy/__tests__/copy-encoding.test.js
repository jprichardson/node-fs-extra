'use strict'

const assert = require('assert')
const os = require('os')
const path = require('path')
const fs = require('../../')

/* global describe, it, beforeEach, afterEach */

describe('copying directory entries with a replacement character', () => {
  let dir, src, dest, literal, invalid

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-extra-encoding-'))
    src = path.join(dir, 'src')
    dest = path.join(dir, 'dest')
    literal = path.join(src, 'nested', '\ufffd')
    fs.outputFileSync(literal, 'literal')
    invalid = Buffer.concat([Buffer.from(path.dirname(literal) + '/'), Buffer.from([0xff])])
  })

  afterEach(() => fs.removeSync(dir))

  for (const copy of ['copy', 'copySync']) {
    it(`${copy} accepts a real U+FFFD and passes strings to the filter`, async () => {
      const seen = []
      await fs[copy](src, dest, {
        filter (from, to) {
          seen.push([from, to])
          return true
        }
      })
      const target = path.join(dest, 'nested', '\ufffd')
      assert.deepStrictEqual(seen[2], [literal, target])
      assert.strictEqual(fs.readFileSync(target, 'utf8'), 'literal')
    })
  }

  // Linux permits two distinct names that both decode to U+FFFD.
  if (process.platform !== 'linux') return

  for (const method of ['copy', 'copySync', 'move', 'moveSync']) {
    const move = method.startsWith('move')
    if (move && !process.env.CROSS_DEVICE_PATH) continue

    it(`${method} rejects a lossy name and keeps both source files`, async () => {
      fs.writeFileSync(invalid, 'legacy')
      const other = move && fs.mkdtempSync(path.join(process.env.CROSS_DEVICE_PATH, 'encoding-'))
      try {
        const target = move ? path.join(other, 'dest') : dest
        const run = () => fs[method](src, target, { overwrite: true })
        if (method.endsWith('Sync')) assert.throws(run, /invalid UTF-8/)
        else await assert.rejects(run, /invalid UTF-8/)
        assert.strictEqual(fs.readFileSync(invalid, 'utf8'), 'legacy')
        assert.strictEqual(fs.readFileSync(literal, 'utf8'), 'literal')
      } finally {
        if (other) fs.removeSync(other)
      }
    })
  }
})
