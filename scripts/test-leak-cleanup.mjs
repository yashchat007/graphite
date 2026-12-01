import assert from 'node:assert/strict'
import {
  extractUserIdFromStateKey,
  resolveKeepUserIdFromMatches,
  userMatchesKeepHandle,
  userStateKeysToClear,
} from '../server/keep-user.ts'
import { userStateKey } from '../server/redis.ts'

const keepId = 'user_yash_keep'
const otherId = 'user_magenta'
const keepKey = userStateKey(keepId)
const otherKey = userStateKey(otherId)
const thirdKey = userStateKey('user_random')

assert.ok(userMatchesKeepHandle({ username: 'yashchat007', primaryEmail: null }))
assert.ok(userMatchesKeepHandle({ username: null, primaryEmail: 'yashchat007@gmail.com' }))
assert.ok(!userMatchesKeepHandle({ username: 'magenta', primaryEmail: 'other@gmail.com' }))

assert.equal(resolveKeepUserIdFromMatches([]), null)
assert.equal(resolveKeepUserIdFromMatches([keepId]), keepId)
assert.equal(resolveKeepUserIdFromMatches([keepId, keepId]), keepId)
assert.equal(resolveKeepUserIdFromMatches([keepId, otherId]), null)

const toClear = userStateKeysToClear([keepKey, otherKey, thirdKey], keepId)
assert.ok(!toClear.includes(keepKey), 'keep user key must never be deleted')
assert.deepEqual(toClear.sort(), [otherKey, thirdKey].sort())

function mayRunCleanup({ requesterMatches, alreadyDone, matchingInRedis, requestUserId }) {
  if (alreadyDone || !requesterMatches) return false
  if (matchingInRedis.length > 1) return false
  if (matchingInRedis.length === 1 && matchingInRedis[0] !== requestUserId) return false
  return true
}

assert.equal(
  mayRunCleanup({
    requesterMatches: false,
    alreadyDone: false,
    matchingInRedis: [],
    requestUserId: otherId,
  }),
  false,
  'non-keep user must not trigger',
)
assert.equal(
  mayRunCleanup({
    requesterMatches: true,
    alreadyDone: true,
    matchingInRedis: [keepId],
    requestUserId: keepId,
  }),
  false,
  'second run is no-op when meta done',
)
assert.equal(
  mayRunCleanup({
    requesterMatches: true,
    alreadyDone: false,
    matchingInRedis: [keepId, otherId],
    requestUserId: keepId,
  }),
  false,
  'ambiguous keep handles in redis',
)
assert.equal(
  mayRunCleanup({
    requesterMatches: true,
    alreadyDone: false,
    matchingInRedis: [],
    requestUserId: keepId,
  }),
  true,
  'keep user can trigger when redis has only other keys',
)

assert.equal(extractUserIdFromStateKey(keepKey), keepId)
assert.equal(extractUserIdFromStateKey('graphite:meta:x'), null)

console.log('test-leak-cleanup.mjs: ok')