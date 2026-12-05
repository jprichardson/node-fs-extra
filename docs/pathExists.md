# pathExists(file[, options][, callback])

Test whether or not the given path exists by checking with the file system. Like [`fs.exists`](https://nodejs.org/api/fs.html#fs_fs_exists_path_callback), but with a normal callback signature (err, exists). Uses `fs.access` by default. Set `followSymlinks` to `false` to check the final path entry using `fs.lstat`, even if that entry is a dangling symbolic link.

- `file` `<String>`
- `options.followSymlinks` `<boolean>`: defaults to `true`.
- `callback` `<Function>`
  - `err` `<Error>`
  - `exists` `<boolean>`

## Example:

```js
const fs = require('fs-extra')

const file = '/tmp/this/path/does/not/exist/file.txt'

// With a callback:
fs.pathExists(file, (err, exists) => {
  console.log(err) // => null
  console.log(exists) // => false
})

// Promise usage:
fs.pathExists(file)
  .then(exists => console.log(exists)) // => false

// With async/await:
async function example (f) {
  const exists = await fs.pathExists(f)

  console.log(exists) // => false
}

example(file)
```

The synchronous form, `pathExistsSync(file[, options])`, supports the same option using `fs.lstatSync`. Without it, the synchronous form continues to use `fs.existsSync`.
