'use strict'

const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const fse = require('../..')

/* global afterEach, beforeEach, describe, it */

describe('move overwrite option precedence', () => {
  let testDir
  let src
  let dest

  beforeEach(() => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-extra-move-options-'))
    src = path.join(testDir, 'src')
    dest = path.join(testDir, 'dest')
  })

  afterEach(() => fse.removeSync(testDir))

  for (const method of ['move', 'moveSync']) {
    describe(method, () => {
      it('preserves both files when overwrite is false and clobber is true', async () => {
        fs.writeFileSync(src, 'source contents')
        fs.writeFileSync(dest, 'destination contents')

        await assert.rejects(async () => {
          await fse[method](src, dest, { overwrite: false, clobber: true })
        }, /dest already exists/)

        assert.strictEqual(fs.readFileSync(src, 'utf8'), 'source contents')
        assert.strictEqual(fs.readFileSync(dest, 'utf8'), 'destination contents')
      })

      it('preserves both directories when overwrite is false and clobber is true', async () => {
        fse.outputFileSync(path.join(src, 'source.txt'), 'source contents')
        fse.outputFileSync(path.join(dest, 'destination.txt'), 'destination contents')

        await assert.rejects(async () => {
          await fse[method](src, dest, { overwrite: false, clobber: true })
        }, /dest already exists/)

        assert.deepStrictEqual(fs.readdirSync(src), ['source.txt'])
        assert.deepStrictEqual(fs.readdirSync(dest), ['destination.txt'])
        assert.strictEqual(fs.readFileSync(path.join(src, 'source.txt'), 'utf8'), 'source contents')
        assert.strictEqual(fs.readFileSync(path.join(dest, 'destination.txt'), 'utf8'), 'destination contents')
      })

      it('allows overwrite true to take precedence over clobber false', async () => {
        fs.writeFileSync(src, 'source contents')
        fs.writeFileSync(dest, 'destination contents')

        await fse[method](src, dest, { overwrite: true, clobber: false })

        assert.strictEqual(fs.readFileSync(dest, 'utf8'), 'source contents')
        assert.strictEqual(fs.existsSync(src), false)
      })

      it('still accepts clobber when overwrite is omitted', async () => {
        fs.writeFileSync(src, 'source contents')
        fs.writeFileSync(dest, 'destination contents')

        await fse[method](src, dest, { clobber: true })

        assert.strictEqual(fs.readFileSync(dest, 'utf8'), 'source contents')
        assert.strictEqual(fs.existsSync(src), false)
      })
    })
  }

  it('reports the conflict through the move callback without overwriting', done => {
    fs.writeFileSync(src, 'source contents')
    fs.writeFileSync(dest, 'destination contents')

    fse.move(src, dest, { overwrite: false, clobber: true }, err => {
      try {
        assert(err)
        assert.match(err.message, /dest already exists/)
        assert.strictEqual(fs.readFileSync(src, 'utf8'), 'source contents')
        assert.strictEqual(fs.readFileSync(dest, 'utf8'), 'destination contents')
        done()
      } catch (err) {
        done(err)
      }
    })
  })
})
