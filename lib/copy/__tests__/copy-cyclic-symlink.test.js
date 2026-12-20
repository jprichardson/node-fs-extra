'use strict'

const os = require('os')
const fs = require('../..')
const path = require('path')
const assert = require('assert')

/* global afterEach, beforeEach, describe, it */

describe('copy / cyclic symlink', () => {
  const TEST_DIR = path.join(os.tmpdir(), 'fs-extra', 'copy-cyclic-symlink')
  const src = path.join(TEST_DIR, 'src')
  const out = path.join(TEST_DIR, 'out')

  beforeEach(async () => {
    await fs.emptyDir(TEST_DIR)
    await fs.mkdir(src)
    await fs.writeFile(path.join(src, 'file.txt'), 'contents')
    // a symlink back to the directory being copied
    fs.symlinkSync(src, path.join(src, 'uplink'), 'dir')
  })

  afterEach(async () => {
    await fs.remove(TEST_DIR)
  })

  it('errors instead of recursing when dereference=true', async () => {
    await assert.rejects(
      fs.copy(src, out, { dereference: true }),
      /Cannot copy cyclic symbolic link/
    )
    // the cyclic link is not copied into itself
    assert.strictEqual(fs.existsSync(path.join(out, 'uplink')), false)
  })

  it('copySync errors instead of recursing when dereference=true', () => {
    assert.throws(
      () => fs.copySync(src, out, { dereference: true }),
      /Cannot copy cyclic symbolic link/
    )
    assert.strictEqual(fs.existsSync(path.join(out, 'uplink')), false)
  })

  it('still copies the link itself when dereference=false', async () => {
    await fs.copy(src, out)
    assert.strictEqual(fs.readlinkSync(path.join(out, 'uplink')), src)
  })

  it('still copies a shared directory linked from two siblings', async () => {
    const shared = path.join(TEST_DIR, 'shared')
    await fs.mkdir(shared)
    await fs.writeFile(path.join(shared, 'file.txt'), 'shared contents')
    await fs.remove(path.join(src, 'uplink'))
    fs.symlinkSync(shared, path.join(src, 'a'), 'dir')
    fs.symlinkSync(shared, path.join(src, 'b'), 'dir')

    await fs.copy(src, out, { dereference: true })

    assert.strictEqual(
      fs.readFileSync(path.join(out, 'a', 'file.txt'), 'utf8'),
      'shared contents'
    )
    assert.strictEqual(
      fs.readFileSync(path.join(out, 'b', 'file.txt'), 'utf8'),
      'shared contents'
    )
  })
})
