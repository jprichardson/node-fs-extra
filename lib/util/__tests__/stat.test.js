'use strict'

const fs = require('../..')
const os = require('os')
const path = require('path')
const assert = require('assert')
const proxyquire = require('proxyquire')
const stat = require('../stat.js')

/* global beforeEach, afterEach, describe, it */

describe('util/stat', () => {
  let TEST_DIR

  beforeEach(done => {
    TEST_DIR = path.join(os.tmpdir(), 'fs-extra', 'util-stat')
    fs.emptyDir(TEST_DIR, done)
  })

  afterEach(done => fs.remove(TEST_DIR, done))

  describe('should use stats with bigint type', () => {
    it('stat.checkPaths()', () => {
      const src = path.join(TEST_DIR, 'src')
      const dest = path.join(TEST_DIR, 'dest')
      fs.ensureFileSync(src)
      fs.ensureFileSync(dest)
      stat.checkPaths(src, dest, 'copy', {}, (err, stats) => {
        assert.ifError(err)
        assert.strictEqual(typeof stats.srcStat.ino, 'bigint')
      })
    })

    it('stat.checkPathsSync()', () => {
      const src = path.join(TEST_DIR, 'src')
      const dest = path.join(TEST_DIR, 'dest')
      fs.ensureFileSync(src)
      fs.ensureFileSync(dest)
      const { srcStat } = stat.checkPathsSync(src, dest, 'copy', {})
      assert.strictEqual(typeof srcStat.ino, 'bigint')
    })
  })

  describe('should stop at src or root path and not throw max call stack size error', () => {
    it('stat.checkParentPaths()', () => {
      const src = path.join(TEST_DIR, 'src')
      let dest = path.join(TEST_DIR, 'dest')
      fs.ensureFileSync(src)
      fs.ensureFileSync(dest)
      dest = path.basename(dest)
      const srcStat = fs.statSync(src)
      stat.checkParentPaths(src, srcStat, dest, 'copy', err => {
        assert.ifError(err)
      })
    })

    it('stat.checkParentPathsSync()', () => {
      const src = path.join(TEST_DIR, 'src')
      let dest = path.join(TEST_DIR, 'dest')
      fs.ensureFileSync(src)
      fs.ensureFileSync(dest)
      dest = path.basename(dest)
      const srcStat = fs.statSync(src)
      stat.checkParentPathsSync(src, srcStat, dest, 'copy')
    })
  })

  describe('should get correct identical result when stat.ino or stat.dev is 0n', () => {
    it('stat.areIdentical', () => {
      assert.ok(stat.areIdentical({ ino: 0n, dev: 0n }, { ino: 0n, dev: 0n }))
      assert.ok(stat.areIdentical({ ino: 1n, dev: 0n }, { ino: 1n, dev: 0n }))
      assert.ok(stat.areIdentical({ ino: 0n, dev: 1n }, { ino: 0n, dev: 1n }))
      assert.ok(stat.areIdentical({ ino: 1n, dev: 1n }, { ino: 1n, dev: 1n }))
      assert.ok(!stat.areIdentical({ ino: 2n, dev: 0n }, { ino: 1n, dev: 0n }))
      assert.ok(!stat.areIdentical({ ino: 0n, dev: 2n }, { ino: 0n, dev: 1n }))
      assert.ok(!stat.areIdentical({ ino: 2n, dev: 1n }, { ino: 1n, dev: 2n }))
    })

    // Some filesystems (e.g. Citrix Client Drive Mapping) report ino 0n for
    // every file, so (dev, ino) alone cannot tell files apart. In that case
    // the remaining stat fields are compared as a heuristic instead.
    // See https://github.com/jprichardson/node-fs-extra/issues/1086
    it('stat.areIdentical falls back to stat fields when ino is 0n', () => {
      const base = {
        dev: 2762097300n,
        ino: 0n,
        mode: 33206n,
        nlink: 1n,
        size: 29633n,
        atimeMs: 1240428288000n,
        mtimeMs: 1782844400000n,
        ctimeMs: 1782844400000n,
        birthtimeMs: 1240428288000n
      }
      // Same file: every field matches, so it is still detected as identical.
      assert.ok(stat.areIdentical(base, { ...base }))
      // Different files: any differing field means they are not identical.
      assert.ok(!stat.areIdentical(base, { ...base, size: 123n }))
      assert.ok(!stat.areIdentical(base, { ...base, mtimeMs: 1782844400001n }))
      assert.ok(!stat.areIdentical(base, { ...base, mode: 33188n }))
      assert.ok(!stat.areIdentical(base, { ...base, atimeMs: 1240428288001n }))
      assert.ok(!stat.areIdentical(base, { ...base, nlink: 2n }))
    })

    it('stat.areIdentical falls back to stat fields when dev is 0n', () => {
      const base = {
        dev: 0n,
        ino: 42n,
        mode: 33206n,
        nlink: 1n,
        size: 100n,
        atimeMs: 1000n,
        mtimeMs: 2000n,
        ctimeMs: 3000n,
        birthtimeMs: 4000n
      }
      assert.ok(stat.areIdentical(base, { ...base }))
      assert.ok(!stat.areIdentical(base, { ...base, size: 101n }))
    })

    it('stat.areIdentical keeps the definitive answer for real inodes', () => {
      // A nonzero (dev, ino) pair identifies the file on its own; the other
      // fields are not consulted even if they differ.
      const src = { dev: 1n, ino: 2n, size: 100n, mtimeMs: 1000n }
      const dest = { dev: 1n, ino: 2n, size: 200n, mtimeMs: 2000n }
      assert.ok(stat.areIdentical(src, dest))
    })
  })

  describe('when the filesystem reports 0n for every inode', () => {
    const zeroInode = st => Object.assign(st, { ino: 0n })
    const statZero = proxyquire('../stat.js', {
      '../fs': {
        lstat: (file, opts) => fs.lstat(file, opts).then(zeroInode),
        lstatSync: (file, opts) => zeroInode(fs.lstatSync(file, opts))
      }
    })

    it('stat.checkPaths() does not treat different files as the same', async () => {
      const src = path.join(TEST_DIR, 'src')
      const dest = path.join(TEST_DIR, 'dest')
      fs.ensureFileSync(src)
      fs.ensureFileSync(dest)
      fs.writeFileSync(src, 'a'.repeat(10))
      fs.writeFileSync(dest, 'b'.repeat(20))
      const { destStat } = await statZero.checkPaths(src, dest, 'move', {})
      assert.strictEqual(destStat.ino, 0n)
    })

    it('stat.checkPathsSync() does not treat different files as the same', () => {
      const src = path.join(TEST_DIR, 'src')
      const dest = path.join(TEST_DIR, 'dest')
      fs.ensureFileSync(src)
      fs.ensureFileSync(dest)
      fs.writeFileSync(src, 'a'.repeat(10))
      fs.writeFileSync(dest, 'b'.repeat(20))
      const { destStat } = statZero.checkPathsSync(src, dest, 'move', {})
      assert.strictEqual(destStat.ino, 0n)
    })

    it('stat.checkPaths() still treats the same file as identical', async () => {
      const src = path.join(TEST_DIR, 'src')
      fs.ensureFileSync(src)
      await assert.rejects(
        statZero.checkPaths(src, src, 'move', {}),
        /Source and destination must not be the same/
      )
    })

    it('stat.checkPathsSync() still treats the same file as identical', () => {
      const src = path.join(TEST_DIR, 'src')
      fs.ensureFileSync(src)
      assert.throws(
        () => statZero.checkPathsSync(src, src, 'move', {}),
        /Source and destination must not be the same/
      )
    })
  })
})
