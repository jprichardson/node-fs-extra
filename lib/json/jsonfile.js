'use strict'

const jsonFile = require('jsonfile')
const u = require('universalify').fromPromise

// `jsonfile`'s async read only honors `throws: false` for parse errors,
// while the sync version returns `null` for fs errors too (e.g. a missing
// file). Wrap it so both behave the same.
async function readJson (file, options) {
  try {
    return await jsonFile.readFile(file, options)
  } catch (err) {
    if (options && typeof options === 'object' && options.throws === false) {
      return null
    }
    throw err
  }
}

module.exports = {
  // jsonfile exports
  readJson: u(readJson),
  readJsonSync: jsonFile.readFileSync,
  writeJson: jsonFile.writeFile,
  writeJsonSync: jsonFile.writeFileSync
}
