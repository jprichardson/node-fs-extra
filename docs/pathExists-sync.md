# pathExistsSync(file[, options])

Checks whether a path exists. By default, it uses [`fs.existsSync()`](https://nodejs.org/api/fs.html#fs_fs_existssync_path). See [`pathExists()`](pathExists.md) for the asynchronous version.

Pass `{ followSymlinks: false }` to check the directory entry itself with `fs.lstatSync()`. This returns `true` for a symbolic link even if its target no longer exists.

```js
const fs = require('fs-extra')

// Assuming './dangling-link' exists as a link to a missing target:
fs.pathExistsSync('./dangling-link') // => false
fs.pathExistsSync('./dangling-link', { followSymlinks: false }) // => true
```
