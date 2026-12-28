import {AppSupportedLanguages} from '../../../../shared/model/lang';
import {convertReversoResponse} from '../../lib/convertTranslationResponse';
import {getReversoTranslation} from '../reverso';

const mockFetch = jest.mocked(globalThis.fetch);

const respondWith = (body: unknown) => {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => body,
  } as Response);
};

describe('getReversoTranslation', () => {
  it('sends the translation request and converts translations and paired examples', async () => {
    respondWith({
      translation: ['bonjour', 'salut'],
      contextResults: {
        results: [
          {
            translation: 'salut',
            sourceExamples: ['<em>Hello</em>, friend!', 'Hello again.'],
            targetExamples: ['<em>Bonjour</em>, ami !', 'Salut encore.'],
          },
          {translation: 'coucou'},
        ],
      },
    });

    const result = await getReversoTranslation(
      'hello',
      AppSupportedLanguages.ENGLISH,
      AppSupportedLanguages.FRENCH,
    );

    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.reverso.net/translate/v1/translation',
      {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          format: 'text',
          from: 'eng',
          input: 'hello',
          options: {
            contextResults: true,
            languageDetection: true,
            origin: 'reversomobile',
            sentenceSplitter: false,
          },
          to: 'fra',
        }),
      },
    );
    expect(convertReversoResponse(result, 'target')).toEqual({
      translation: 'bonjour, salut, coucou',
      examples: 'Bonjour, ami ! Salut encore.',
    });
    expect(convertReversoResponse(result, 'source').examples).toBe(
      'Hello, friend! Hello again.',
    );
  });

  it('handles missing context and empty results', async () => {
    respondWith({translation: ['hello'], contextResults: {results: []}});
    await expect(
      getReversoTranslation(
        'привіт',
        AppSupportedLanguages.UKRAINIAN,
        AppSupportedLanguages.ENGLISH,
      ),
    ).resolves.toEqual({translations: ['hello']});
    expect(
      JSON.parse(mockFetch.mock.calls[0][1]!.body as string),
    ).toMatchObject({
      from: 'ukr',
      to: 'eng',
    });
  });

  it('ignores malformed and unpaired examples', async () => {
    respondWith({
      translation: ['hello', null],
      contextResults: {
        results: [
          {
            sourceExamples: ['one', 'two', null],
            targetExamples: ['un', null, 'trois'],
          },
        ],
      },
    });
    await expect(
      getReversoTranslation(
        'one',
        AppSupportedLanguages.ENGLISH,
        AppSupportedLanguages.FRENCH,
      ),
    ).resolves.toEqual({
      translations: ['hello'],
      context: {examples: [{source: 'one', target: 'un'}]},
    });
  });

  it('rejects unsuccessful HTTP responses without parsing the body', async () => {
    const json = jest.fn();
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json,
    } as unknown as Response);
    await expect(
      getReversoTranslation(
        'hello',
        AppSupportedLanguages.ENGLISH,
        AppSupportedLanguages.FRENCH,
      ),
    ).rejects.toThrow('Reverso request failed (HTTP 403)');
    expect(json).not.toHaveBeenCalled();
  });

  it('rejects malformed responses and propagates network errors', async () => {
    respondWith({unexpected: true});
    await expect(
      getReversoTranslation(
        'hello',
        AppSupportedLanguages.ENGLISH,
        AppSupportedLanguages.FRENCH,
      ),
    ).rejects.toThrow('Invalid response from Reverso');
    mockFetch.mockRejectedValueOnce(new Error('Network unavailable'));
    await expect(
      getReversoTranslation(
        'hello',
        AppSupportedLanguages.ENGLISH,
        AppSupportedLanguages.FRENCH,
      ),
    ).rejects.toThrow('Network unavailable');
  });
});
