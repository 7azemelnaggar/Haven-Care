const test = require('node:test')
const assert = require('node:assert')
const r = require('../utils/rules')

const tomorrow = r.toYMD(new Date(Date.now() + 86400000))
const good = { doctorName: 'Dr. Maya Patel', date: tomorrow, time: r.TIMES[0], name: 'Sara Ali', phone: '01012345678', email: 'Sara@Example.com' }
const check = (change) => r.inputError(r.clean({ ...good, ...change }))

test('valid booking passes', () => assert.equal(check({}), ''))
test('missing fields', () => assert.match(r.inputError(r.clean({})), /Missing/))
test('bad values', () => {
  for (const change of [{ time: '3am' }, { phone: '123' }, { name: 'Sara' }, { email: { $ne: null } }, { date: '2020-01-01' }, { date: '2027-02-30' }])
    assert.notEqual(check(change), '', JSON.stringify(change))
})
test('weekday', () => assert.equal(r.weekday('2026-12-21'), 'Mon'))
