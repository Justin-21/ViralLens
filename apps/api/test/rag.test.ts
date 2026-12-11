import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ObjectId } from 'mongodb'
import { readFile } from 'node:fs/promises'
import { extractDocument } from '../src/services/document-ingestion.js'
import { answerFromDocuments } from '../src/services/rag.js'
import type { StoredDocument } from '../src/db.js'

const document: StoredDocument = {
  _id: new ObjectId(),
  userId: new ObjectId(),
  name: 'Guide.pdf',
  mimeType: 'application/pdf',
  size: 1,
  storageKey: 'test',
  pageCount: 13,
  chunkCount: 3,
  createdAt: new Date(),
}
function passage(content: string, pageNumber: number) {
  return {
    _id: new ObjectId(),
    userId: document.userId,
    documentId: document._id,
    document,
    content,
    pageNumber,
  }
}
const singleton = passage(
  '1. Singleton Mental model: one president per country; everyone asks the same person. Purpose: one instance of a class plus a global access point.',
  4,
)
const strategy = passage(
  '7. Strategy Purpose: define a family of algorithms, encapsulate each, make them interchangeable.',
  7,
)
const distractor = passage(
  'Additional problems: Hotel Management, Room, Reservation, Guest, Invoice. Strategy (pricing).',
  12,
)
const rows = [distractor, singleton, strategy]
const provider = { mode: 'openrouter' as const, key: 'mock', model: 'mock' }
const offline = { provider: null }
const completion = (content: string, finish_reason = 'stop') =>
  new Response(
    JSON.stringify({ choices: [{ message: { content }, finish_reason }] }),
  )
const semantic = async () => [strategy, distractor]
test('local supported definition cites the actual page', async () => {
  const result = await answerFromDocuments('What is Singleton?', rows, offline)
  assert.equal(result.sources[0]?.page, 4)
  assert.match(result.answer, /one instance/)
})
test('corpus typo correction, including scalibility when actually supported', async () => {
  const result = await answerFromDocuments(
    'what is scalibility?',
    [
      ...rows,
      passage('Scalability is the ability to handle increasing load.', 2),
    ],
    offline,
  )
  assert.equal(result.sources[0]?.page, 2)
  assert.match(result.answer, /increasing load/)
  const missing = await answerFromDocuments(
    'what is scalibility?',
    rows,
    offline,
  )
  assert.equal(missing.fallbackReason, 'no_relevant_passages')
})
test('paraphrase uses semantic candidate and validates exact evidence', async () => {
  const result = await answerFromDocuments(
    'Which pattern lets me swap algorithms at runtime?',
    rows,
    {
      provider,
      semantic,
      fetch: async (_url, init) => {
        const input = JSON.parse(String(init?.body)).messages[1].content
        const index = /\[(\d+)\] 7\. Strategy/.exec(input)?.[1]
        assert.ok(index)
        return completion(
          `Strategy Purpose: define a family of algorithms, encapsulate each, make them interchangeable. [${index}]`,
        )
      },
    },
  )
  assert.equal(result.sources[0]?.page, 7)
  assert.equal(result.mode, 'openrouter')
})
test('unsupported query rejects weak candidates with no sources', async () => {
  const result = await answerFromDocuments(
    'What is the price of a hotel room?',
    rows,
    { provider, semantic, fetch: async () => completion('NO_SUPPORT') },
  )
  assert.equal(result.fallbackReason, 'no_relevant_passages')
  assert.deepEqual(result.sources, [])
})
test('empty length response retries, then returns verified local evidence', async () => {
  let calls = 0
  const result = await answerFromDocuments('What is Singleton?', rows, {
    provider,
    semantic,
    fetch: async () => {
      calls++
      return completion('', 'length')
    },
  })
  assert.equal(calls, 2)
  assert.equal(result.fallbackReason, 'model_unavailable')
  assert.equal(result.sources[0]?.page, 4)
})
test('truncated nonempty answer never accepted; no weak fallback', async () => {
  const result = await answerFromDocuments(
    'What is the price of a hotel room?',
    rows,
    {
      provider,
      semantic,
      fetch: async () => completion('Hotel Management [1]', 'length'),
    },
  )
  assert.equal(result.fallbackReason, 'model_unavailable')
  assert.deepEqual(result.sources, [])
})
test('fabricated quote with valid source number is rejected', async () => {
  const result = await answerFromDocuments('What is Singleton?', rows, {
    provider,
    semantic,
    fetch: async () => completion('Singleton is a database [1]'),
  })
  assert.equal(result.fallbackReason, 'citations_unverified')
  assert.equal(result.sources[0]?.page, 4)
})
test(
  'actual guide: supported definition and absent scalability',
  { skip: !process.env.RAG_TEST_PDF },
  async () => {
    const extracted = await extractDocument({
      originalname: 'guide.pdf',
      buffer: await readFile(process.env.RAG_TEST_PDF!),
    } as Express.Multer.File)
    const actual = extracted.chunks.map((c) =>
      passage(c.content, c.pageNumber!),
    )
    assert.equal(extracted.pageCount, 13)
    assert.equal(
      (await answerFromDocuments('What is Singleton?', actual, offline))
        .sources[0]?.page,
      4,
    )
    assert.equal(
      (await answerFromDocuments('What is Singelton?', actual, offline))
        .sources[0]?.page,
      4,
    )
    const paraphrase = await answerFromDocuments(
      'Which pattern lets me swap algorithms at runtime?',
      actual,
      offline,
    )
    assert.match(paraphrase.answer, /Strategy/)
    assert.equal(paraphrase.sources[0]?.page, 3)
    const result = await answerFromDocuments(
      'what is scalibility?',
      actual,
      offline,
    )
    assert.equal(result.fallbackReason, 'no_relevant_passages')
    assert.deepEqual(result.sources, [])
  },
)

test('adjacent transposition and local temporal answer', async () => {
  assert.equal(
    (await answerFromDocuments('What is Singelton?', rows, offline)).sources[0]
      ?.page,
    4,
  )
  const result = await answerFromDocuments(
    'When do backups run?',
    [passage('Backups run every night at 02:00 UTC.', 1)],
    offline,
  )
  assert.match(result.answer, /02:00 UTC/)
  assert.equal(result.sources.length, 1)
})
test('related keywords alone do not produce a local answer', async () => {
  const result = await answerFromDocuments(
    'How much does a hotel room cost?',
    rows,
    offline,
  )
  assert.equal(result.sources.length, 0)
  assert.equal(result.fallbackReason, 'model_not_configured')
})
test('sample document demo works locally without provider credentials', async () => {
  const buffer = await readFile(
    new URL('../../../examples/fictional-workplace-guide.txt', import.meta.url),
  )
  const demo = await extractDocument({
    originalname: 'fictional-workplace-guide.txt',
    buffer,
  } as Express.Multer.File)
  const actual = demo.chunks.map((c) => passage(c.content, 1))
  for (const [question, expected] of [
    [
      'How much notice do I need for five working days off?',
      /ten business days/,
    ],
    ['How many hours of unused paid time off can I carry over?', /40 hours/],
    ['When do excess unused hours expire?', /December 31/],
    ['What is the approval requirement?', /confirm the request in writing/],
  ] as const) {
    const result = await answerFromDocuments(question, actual, offline)
    assert.match(result.answer, expected, question)
    assert.equal(result.sources.length, 1)
  }
  assert.equal(
    (await answerFromDocuments('What is the CEO salary?', actual, offline))
      .sources.length,
    0,
  )
})
test('local cosine ranking ignores incompatible embedding models and invalid vectors', async () => {
  const { rankStoredVectors } = await import('../src/services/rag.js')
  const candidates = [
    { ...singleton, embedding: [1, 0], embeddingModel: 'test' },
    { ...strategy, embedding: [0, 1], embeddingModel: 'test' },
    { ...distractor, embedding: [1, 0], embeddingModel: 'wrong' },
  ]
  assert.deepEqual(
    rankStoredVectors([0, 1], candidates, 'test').map((p) => p._id),
    [strategy._id, singleton._id],
  )
})
test('provider refuses first context and retries expanded retrieval', async () => {
  const many = Array.from({ length: 9 }, (_, i) =>
    passage(
      `Parking system documentation part ${i}. Parking access and reservation rules.`,
      i + 1,
    ),
  )
  let calls = 0
  const result = await answerFromDocuments('What is parking system?', many, {
    provider,
    semantic: async () => [],
    fetch: async () => {
      calls++
      return completion('NO_SUPPORT')
    },
  })
  assert.equal(calls, 2)
  assert.equal(result.sources.length, 0)
})

test('unrelated verbatim hotel row is not a price answer', async () => {
  const result = await answerFromDocuments(
    'What is the price of a hotel room?',
    rows,
    {
      provider,
      semantic,
      fetch: async (_url, init) => {
        const input = JSON.parse(String(init?.body)).messages[1].content
        const index = /\[(\d+)\] Additional problems/.exec(input)?.[1]
        return completion(
          `Hotel Management, Room, Reservation, Guest, Invoice. [${index}]`,
        )
      },
    },
  )
  assert.equal(result.sources.length, 0)
  assert.equal(result.fallbackReason, 'citations_unverified')
})
test('public demo and example are identical', async () => {
  const original = await readFile(
    new URL('../../../examples/fictional-workplace-guide.txt', import.meta.url),
    'utf8',
  )
  const publicCopy = await readFile(
    new URL('../../web/public/fictional-workplace-guide.txt', import.meta.url),
    'utf8',
  )
  assert.equal(original, publicCopy)
})

test('free chat configuration disables embedding requests even with a configured key', async () => {
  const { embedTexts, embeddingsEnabled } = await import('../src/services/embeddings.js')
  const previousFlag = process.env.EMBEDDINGS_ENABLED
  const previousKey = process.env.OPENROUTER_API_KEY
  process.env.EMBEDDINGS_ENABLED = 'false'
  process.env.OPENROUTER_API_KEY = 'mock'
  try {
    assert.equal(embeddingsEnabled(), false)
    assert.equal(await embedTexts(['private test passage']), null)
    assert.equal(await embedTexts(['test question'], 'query'), null)
  } finally {
    if (previousFlag === undefined) delete process.env.EMBEDDINGS_ENABLED
    else process.env.EMBEDDINGS_ENABLED = previousFlag
    if (previousKey === undefined) delete process.env.OPENROUTER_API_KEY
    else process.env.OPENROUTER_API_KEY = previousKey
  }
})

test('offline explicit locations, durations, targets and amounts remain grounded', async () => {
  const corpus = [
    passage('Northstar is a fictional software company. The headquarters is in Pune. The satellite office is in Bengaluru.', 1),
    passage('A standard web session expires after 8 hours. An administrative session expires after 30 minutes of inactivity.', 6),
    passage('The P1 first-response target is 30 minutes. The P2 target is 4 business hours.', 8),
    passage('New full-time employees receive a one-time home office equipment allowance of INR 12,000. Eligible employees may claim up to INR 750 per month for home internet.', 10),
  ]
  for (const [q, page, expected] of [
    ['Where is the company headquarters?', 1, /Pune/],
    ['When does a standard session expire?', 6, /8 hours/],
    ['What is the P1 response time?', 8, /30 minutes/],
    ['What is the equipment allowance?', 10, /INR 12,000/],
  ] as const) {
    const result = await answerFromDocuments(q, corpus, offline)
    assert.equal(result.sources[0]?.page, page, q)
    assert.match(result.answer, expected, q)
  }
  const unsupported = await answerFromDocuments('What is the equipment allowance for interns?', corpus, offline)
  assert.equal(unsupported.sources.length, 0)
})

test('annual leave allowance survives provider refusal, with multiple selected documents', async () => {
  const handbook = { ...document, _id: new ObjectId(), name: 'Northstar Handbook.pdf', pageCount: 10 }
  const leave = { ...passage('Northstar. Annual leave The annual paid leave allowance is 24 working days per calendar year. Employees receive 12 sick leave days separately. Employees may carry over up to 6 unused annual leave days into the following calendar year.', 2), document: handbook, documentId: handbook._id }
  const q = 'How many annual leave days are allowed?'
  const result = await answerFromDocuments(q, [...rows, leave], { provider, semantic: async () => [], fetch: async () => completion('NO_SUPPORT') })
  assert.equal(result.sources[0]?.documentId, handbook._id.toHexString())
  assert.equal(result.sources[0]?.page, 2)
  assert.match(result.answer, /24 working days/)
  const missing = await answerFromDocuments(q, [passage('Employees may carry over up to 6 unused annual leave days into the following calendar year.', 1)], offline)
  assert.equal(missing.sources.length, 0)
})

test('actual Northstar PDF: full pages and factual coverage', { skip: !process.env.RAG_TEST_HANDBOOK }, async () => {
  const extracted = await extractDocument({ originalname: 'handbook.pdf', buffer: await readFile(process.env.RAG_TEST_HANDBOOK!) } as Express.Multer.File)
  assert.equal(extracted.pageCount, 10)
  assert.deepEqual([...new Set(extracted.chunks.map(c => c.pageNumber))], [1,2,3,4,5,6,7,8,9,10])
  const actual = extracted.chunks.map(c => passage(c.content, c.pageNumber!))
  for (const [q, page, expected] of [
    ['Where is the company headquarters?', 1, /Pune/],
    ['How many annual leave days are allowed?', 2, /24 working days/],
    ['What is the hotel reimbursement limit?', 3, /INR 4,500/],
    ['How much does the Team plan cost?', 4, /INR 1,499/],
    ['What is scalibility?', 5, /increasing workload/],
    ['When does a standard session expire?', 6, /8 hours/],
    ['When do production database backups run?', 7, /02:00 UTC/],
    ['What is the P1 response time?', 8, /30 minutes/],
    ['When is Project Beacon public beta?', 9, /January 20, 2027/],
    ['What is the equipment allowance?', 10, /INR 12,000/],
  ] as const) {
    const r = await answerFromDocuments(q, actual, offline)
    assert.equal(r.sources[0]?.page, page, q)
    assert.match(r.answer, expected, q)
  }
  assert.equal((await answerFromDocuments('What is the CEO salary?', actual, offline)).sources.length, 0)
})
