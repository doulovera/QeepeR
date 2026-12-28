const assert = require('node:assert/strict')
const test = require('node:test')
const { sourceLoader } = require('./fixtures.cjs')

const { parseQrListSearch } = sourceLoader()('@/components/qr-list/search')
const none = { q: undefined, status: undefined, sort: undefined, view: undefined }

test('the list URL keeps valid toolbar state', () => {
  const search = { q: 'docs', status: 'active', sort: 'az', view: 'grid' }
  assert.deepEqual(parseQrListSearch(search), search)
  assert.equal(parseQrListSearch({ q: 123 }).q, '123')
  assert.equal(parseQrListSearch({ q: true }).q, 'true')
})

test('the list URL drops defaults and unknown values', () => {
  assert.deepEqual(parseQrListSearch({}), none)
  assert.deepEqual(
    parseQrListSearch({ q: '', status: 'all', sort: '', view: 'list' }),
    none,
  )
  assert.deepEqual(
    parseQrListSearch({ q: { a: 1 }, status: 'x', sort: ['az'], view: 1 }),
    none,
  )
})
