import assert from 'node:assert/strict'
import test from 'node:test'
import express from 'express'
import { AddressInfo } from 'node:net'
import { createGenerateRouter } from './generate'

const generatedCases = {
  cases: [{
    id: 'TC-001',
    title: 'Create a project',
    steps: ['Submit valid project details.'],
    expectedResult: 'The project is created.',
    category: 'Positive'
  }],
  promptTokens: 2,
  completionTokens: 3
}

async function withTestServer(
  testBody: (url: string, prompts: string[]) => Promise<void>
): Promise<void> {
  const prompts: string[] = []
  const app = express()
  app.use(express.json())
  app.use('/api/generate-tests', createGenerateRouter(() => ({
    generateTests: async (_systemPrompt, userPrompt) => {
      prompts.push(userPrompt)
      return {
        content: JSON.stringify(generatedCases),
        model: 'test-model',
        promptTokens: generatedCases.promptTokens,
        completionTokens: generatedCases.completionTokens
      }
    }
  })))

  const server = app.listen(0)
  await new Promise<void>(resolve => server.once('listening', resolve))
  const address = server.address() as AddressInfo

  try {
    await testBody(`http://127.0.0.1:${address.port}/api/generate-tests`, prompts)
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve())
    })
  }
}

test('POST /api/generate-tests accepts summary and includes it in the generated prompt', async () => {
  await withTestServer(async (url, prompts) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storyTitle: 'Create a project',
        summary: 'Create a project from the dashboard.',
        acceptanceCriteria: 'A project is created successfully.'
      })
    })

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      ...generatedCases,
      model: 'test-model'
    })
    assert.match(prompts[0], /Summary:\nCreate a project from the dashboard\./)
  })
})

test('POST /api/generate-tests still accepts requests without summary', async () => {
  await withTestServer(async (url, prompts) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storyTitle: 'Create a project',
        acceptanceCriteria: 'A project is created successfully.'
      })
    })

    assert.equal(response.status, 200)
    assert.equal(prompts.length, 1)
    assert.doesNotMatch(prompts[0], /Summary:/)
    assert.match(prompts[0], /Acceptance Criteria:\nA project is created successfully\./)
  })
})
