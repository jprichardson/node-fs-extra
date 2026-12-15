'use strict'

module.exports = function shouldOverwrite (opts) {
  if ('overwrite' in opts) return !!opts.overwrite
  return 'clobber' in opts ? !!opts.clobber : true
}
