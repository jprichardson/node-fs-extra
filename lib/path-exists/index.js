'use strict'
const u = require('universalify').fromPromise
const fs = require('../fs')

function pathExists (path, options) {
  const check = options?.followSymlinks === false ? fs.lstat : fs.access
  return check(path).then(() => true).catch(() => false)
}

function pathExistsSync (path, options) {
  if (options?.followSymlinks !== false) return fs.existsSync(path)
  try {
    fs.lstatSync(path)
    return true
  } catch {
    return false
  }
}

module.exports = {
  pathExists: u(pathExists),
  pathExistsSync
}
