import assert from 'node:assert'
import { analyzeRequest, buildBrief } from '../src/engine.ts'

const vague = analyzeRequest('Hi, I need a modern website for my bakery soon. It should look premium and have online ordering and a contact form. Budget is flexible. Please make it user-friendly and attractive, like Amazon but simple.')
assert.ok(vague.confirmed.some(c => c.label === 'Website'))
assert.ok(vague.unclear.length >= 4, 'vague words flagged')
assert.ok(vague.missing.some(m => m.label === 'Deadline'))
assert.ok(vague.readiness < 50)
assert.ok(vague.confirmed.every(c => c.evidence), 'evidence quoted')

const clear = analyzeRequest('We need a 5 page website with a contact form for our customers. Budget is ₹40,000. We will provide the content and photos. Our brand colours and logo are ready. Please deliver by 10 March. I will approve the final version. Two revisions included. It is done when the site can go live on our domain hosting.')
assert.strictEqual(clear.missing.length, 0)
assert.strictEqual(clear.readiness, 100)

const brief = buildBrief('Need a logo ASAP', analyzeRequest('Need a logo ASAP'))
assert.ok(brief.includes('## Missing — do not guess'))
assert.ok(brief.includes('Logo'))
console.log('All engine tests passed')
