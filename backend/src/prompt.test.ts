import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPrompt } from './prompt'
import { GenerateRequestSchema } from './schemas'

const existingRequest = {
  storyTitle: 'Create a project',
  acceptanceCriteria: 'A project is created successfully.'
}

test('summary is optional while existing required fields remain required', () => {
  assert.equal(GenerateRequestSchema.safeParse(existingRequest).success, true)
  assert.equal(
    GenerateRequestSchema.safeParse({ ...existingRequest, summary: 'A short overview.' }).success,
    true
  )
  assert.equal(GenerateRequestSchema.safeParse({ storyTitle: existingRequest.storyTitle }).success, false)
})

test('buildPrompt includes a non-empty summary section', () => {
  const prompt = buildPrompt({ ...existingRequest, summary: 'Create a project from the dashboard.' })

  assert.match(prompt, /Summary:\nCreate a project from the dashboard\./)
})

test('buildPrompt omits a missing or blank summary section', () => {
  for (const summary of [undefined, '']) {
    const prompt = buildPrompt({ ...existingRequest, summary })

    assert.doesNotMatch(prompt, /Summary:/)
    assert.match(prompt, /Acceptance Criteria:\nA project is created successfully\./)
  }
})
