'use strict'

const os = require('os')
const fs = require('../..')
const path = require('path')
const assert = require('assert')

/* global afterEach, beforeEach, describe, it */

describe('copy() / symlink overwrite options', () => {
  const TEST_DIR = path.join(os.tmpdir(), 'fs-extra', 'copy-symlink-overwrite-options')

  beforeEach(done => {
    fs.emptyDir(TEST_DIR, done)
  })

  afterEach(done => {
    fs.remove(TEST_DIR, done)
  })

  for (const sync of [false, true]) {
    it('respects overwrite and errorOnExist in ' + (sync ? 'copySync' : 'copy'), async () => {
      const src = path.join(TEST_DIR, 'src')
      const dest = path.join(TEST_DIR, 'dest')
      fs.symlinkSync('first', src, 'file')
      fs.symlinkSync('second', dest, 'file')

      const copy = async opts => sync ? fs.copySync(src, dest, opts) : fs.copy(src, dest, opts)
      await copy({ overwrite: false })
      assert.strictEqual(fs.readlinkSync(dest), 'second')
      await assert.rejects(copy({ overwrite: false, errorOnExist: true }), /already exists/)
      assert.strictEqual(fs.readlinkSync(dest), 'second')
    })
  }
})
