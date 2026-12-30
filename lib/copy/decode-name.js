'use strict'

module.exports = function decodeName (bytes, dir) {
  const name = bytes.toString()
  // A literal U+FFFD is valid. Only reject names that lost bytes on decoding.
  if (name.includes('\ufffd') && !Buffer.from(name).equals(bytes)) {
    throw new Error(`Cannot copy an entry with an invalid UTF-8 name in '${dir}'`)
  }
  return name
}
