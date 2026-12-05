'use strict'
/* eslint-env mocha */

const fs = require('../..')
const path = require('path')
const os = require('os')
const assert = require('assert')

describe('pathExists()', () => {
  let TEST_DIR

  beforeEach(done => {
    TEST_DIR = path.join(os.tmpdir(), 'fs-extra', 'path-exists')
    fs.emptyDir(TEST_DIR, done)
  })

  afterEach(done => fs.remove(TEST_DIR, done))

  it('should return false if file does not exist', () => {
    return fs.pathExists(path.join(TEST_DIR, 'somefile'))
      .then(exists => assert(!exists))
  })

  it('should return true if file does exist', () => {
    const file = path.join(TEST_DIR, 'exists')
    fs.ensureFileSync(file)
    return fs.pathExists(file)
      .then(exists => assert(exists))
  })

  it('should pass an empty error parameter to the callback', done => {
    const file = path.join(TEST_DIR, 'exists')
    fs.ensureFileSync(file)
    fs.pathExists(file, (err, exists) => {
      assert.ifError(err)
      assert(exists)
      done()
    })
  })

  it('can check a link itself without following a missing target', async () => {
    const target = path.join(TEST_DIR, 'target')
    const link = path.join(TEST_DIR, 'dangling')
    fs.mkdirSync(target)
    fs.symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir')
    fs.rmdirSync(target)
    const options = { followSymlinks: false }

    assert.strictEqual(await fs.pathExists(link, options), true)
    assert.strictEqual(fs.pathExistsSync(link, options), true)
    assert.strictEqual(await fs.pathExists(target, options), false)
    assert.strictEqual(fs.pathExistsSync(target, options), false)
    assert.strictEqual(await fs.pathExists(link), await fs.pathExists(link, { followSymlinks: true }))
    assert.strictEqual(fs.pathExistsSync(link), fs.pathExistsSync(link, { followSymlinks: true }))
    // On POSIX the legacy access and existsSync checks follow the target.
    if (process.platform !== 'win32') {
      assert.strictEqual(await fs.pathExists(link), false)
      assert.strictEqual(fs.pathExistsSync(link), false)
    }
  })

  it('supports a callback alongside options', done => {
    fs.pathExists(TEST_DIR, { followSymlinks: false }, (err, exists) => {
      assert.ifError(err)
      assert.strictEqual(exists, true)
      done()
    })
  })
})
