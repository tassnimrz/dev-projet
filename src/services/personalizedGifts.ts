export type PersonalizedGiftType =
  | 'surprise-me'
  | 'mug'
  | 't-shirt'
  | 'bracelet'
  | 'necklace'
  | 'custom-text';

export interface PersonalizedGiftInput {
  relationship: 'partner' | 'friend' | 'parent' | 'sibling' | 'colleague' | 'other';
  occasion: string;
  description: string;
  personalizationText: string;
  giftType: PersonalizedGiftType;
}

export interface PersonalizedGiftIdea {
  title: string;
  giftType: Exclude<PersonalizedGiftType, 'surprise-me'>;
  description: string;
  personalizationText: string;
  imagePrompt: string;
}

interface IdeasResponse {
  ideas: PersonalizedGiftIdea[];
}

interface ImageResponse {
  imageDataUrl: string;
}

export class PersonalizedGiftError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'PersonalizedGiftError';
  }
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new PersonalizedGiftError(
      'Could not reach the personalized gifts service. Make sure the API server is running.',
      'NETWORK_ERROR',
    );
  }

  let data: Record<string, unknown>;
  try {
    data = await response.json() as Record<string, unknown>;
  } catch {
    throw new PersonalizedGiftError('The personalized gifts service returned an invalid response.', 'INVALID_RESPONSE');
  }

  if (!response.ok) {
    throw new PersonalizedGiftError(
      typeof data.error === 'string' ? data.error : 'The request could not be completed.',
      typeof data.code === 'string' ? data.code : 'REQUEST_FAILED',
    );
  }

  return data as T;
}

export async function generatePersonalizedIdeas(input: PersonalizedGiftInput): Promise<PersonalizedGiftIdea[]> {
  const response = await postJson<IdeasResponse>('/api/personalized/ideas', input);
  return response.ideas;
}

export async function generateGiftPreview(
  idea: Pick<PersonalizedGiftIdea, 'imagePrompt' | 'personalizationText'>,
): Promise<string> {
  const response = await postJson<ImageResponse>('/api/personalized/image', idea);
  return response.imageDataUrl;
}
