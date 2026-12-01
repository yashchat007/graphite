import assert from 'node:assert'
import { encodeParsedBody, filterClerkQuerySearch } from '../server/clerk-proxy-handler.ts'

const urlEncoded = encodeParsedBody(
  { identifier: 'test@example.com' },
  'application/x-www-form-urlencoded',
)
assert.ok(urlEncoded)
const urlBody = Buffer.from(urlEncoded).toString('utf8')
assert.strictEqual(urlBody, 'identifier=test%40example.com')
assert.notStrictEqual(urlBody, '{"identifier":"test@example.com"}')

const jsonEncoded = encodeParsedBody({ identifier: 'test@example.com' }, 'application/json')
assert.strictEqual(Buffer.from(jsonEncoded).toString('utf8'), '{"identifier":"test@example.com"}')

assert.strictEqual(filterClerkQuerySearch('?path=v1%2Fclient&clerkMount=__clerk'), '')
assert.strictEqual(
  filterClerkQuerySearch('?_clerk_js_version=6.48.1&path=x&clerkMount=__clerk'),
  '?_clerk_js_version=6.48.1',
)

console.log('clerk-proxy form encoding tests passed')