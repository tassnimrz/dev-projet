import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractIdeaResponse,
  validateIdeaInput,
  validateIdeaResponse,
} from './personalized.js';

const validInput = {
  relationship: 'partner',
  occasion: 'birthday',
  description: 'She loves handmade jewelry and quiet mornings.',
  giftType: 'bracelet',
  personalizationText: 'Maya + Sami',
};

function createIdea(index, overrides = {}) {
  return {
    title: `Custom bracelet ${index}`,
    giftType: 'bracelet',
    description: 'A personalized bracelet with a delicate charm and a meaningful detail.',
    personalizationText: 'Maya + Sami',
    imagePrompt: `Photorealistic product photo of bracelet ${index}, with "Maya + Sami", on a clean pastel background.`,
    ...overrides,
  };
}

function createResponse(ideas) {
  return JSON.stringify({ ideas });
}

test('validates and trims the personalized gift request', () => {
  const input = validateIdeaInput({ ...validInput, description: ` ${validInput.description} ` });
  assert.equal(input.description, validInput.description);
  assert.equal(input.personalizationText, validInput.personalizationText);
});

test('extracts generated content from the Cloudflare chat-completion response', () => {
  assert.equal(
    extractIdeaResponse({ choices: [{ message: { content: '{"ideas":[]}' } }] }),
    '{"ideas":[]}',
  );
  assert.equal(extractIdeaResponse({ choices: [{ message: { content: null } }] }), null);
});

test('rejects unsupported selections and oversized user input', () => {
  assert.equal(validateIdeaInput({ ...validInput, relationship: 'stranger' }), null);
  assert.equal(validateIdeaInput({ ...validInput, description: 'x'.repeat(1001) }), null);
  assert.equal(validateIdeaInput({ ...validInput, personalizationText: 'x'.repeat(121) }), null);
});

test('accepts exactly three valid ideas with the requested gift type and text', () => {
  const result = validateIdeaResponse(
    createResponse([createIdea(1), createIdea(2), createIdea(3)]),
    validInput.giftType,
    validInput.personalizationText,
  );
  assert.equal(result.ideas.length, 3);
  assert.equal(result.ideas[0].giftType, 'bracelet');
});

test('rejects invalid JSON, wrong idea counts, and changed personalization', () => {
  assert.ok(validateIdeaResponse('not json', 'bracelet').error);
  assert.ok(validateIdeaResponse(createResponse([createIdea(1)]), 'bracelet').error);
  assert.ok(
    validateIdeaResponse(
      createResponse([createIdea(1, { personalizationText: 'Maya' }), createIdea(2), createIdea(3)]),
      'bracelet',
      validInput.personalizationText,
    ).error,
  );
});

test('rejects ideas with a mismatched type or a non-compliant image prompt', () => {
  const wrongType = validateIdeaResponse(
    createResponse([createIdea(1, { giftType: 'mug' }), createIdea(2), createIdea(3)]),
    'bracelet',
  );
  assert.ok(wrongType.error);

  const invalidPrompt = validateIdeaResponse(
    createResponse([
      createIdea(1, { imagePrompt: 'A sketch of jewelry indoors.' }),
      createIdea(2),
      createIdea(3),
    ]),
    'bracelet',
  );
  assert.ok(invalidPrompt.error);
});
