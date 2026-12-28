import {AppSupportedLanguages} from '../../../shared/model/lang';

const TRANSLATION_URL = 'https://api.reverso.net/translate/v1/translation';

const languageCodes: Record<AppSupportedLanguages, string> = {
  arabic: 'ara',
  german: 'ger',
  spanish: 'spa',
  french: 'fra',
  hebrew: 'heb',
  italian: 'ita',
  japanese: 'jpn',
  dutch: 'dut',
  polish: 'pol',
  portuguese: 'por',
  romanian: 'rum',
  russian: 'rus',
  turkish: 'tur',
  chinese: 'chi',
  english: 'eng',
  ukrainian: 'ukr',
};

export type ReversoResponse = {
  translations: string[];
  context?: {
    examples: Array<{source: string; target: string}>;
  };
};

type ContextResult = {
  translation?: unknown;
  sourceExamples?: unknown;
  targetExamples?: unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const stripMarkup = (text: string) => text.replace(/<[^>]*>/g, '');

const parseResponse = (data: unknown): ReversoResponse => {
  if (!isRecord(data) || !Array.isArray(data.translation)) {
    throw new Error('Invalid response from Reverso');
  }

  const results: ContextResult[] =
    isRecord(data.contextResults) && Array.isArray(data.contextResults.results)
      ? data.contextResults.results.filter(isRecord)
      : [];
  const translations = [
    ...data.translation,
    ...results.map(result => result.translation),
  ].filter((value): value is string => typeof value === 'string' && !!value);

  const firstResult = results[0];
  if (
    !firstResult ||
    !Array.isArray(firstResult.sourceExamples) ||
    !Array.isArray(firstResult.targetExamples)
  ) {
    return {translations};
  }

  const targets = firstResult.targetExamples;
  const examples = firstResult.sourceExamples.flatMap((source, index) => {
    const target = targets[index];
    return typeof source === 'string' && typeof target === 'string'
      ? [{source: stripMarkup(source), target: stripMarkup(target)}]
      : [];
  });

  return {translations, context: {examples}};
};

export const getReversoTranslation = async (
  word: string,
  sourceLanguage: AppSupportedLanguages,
  targetLanguage: AppSupportedLanguages,
): Promise<ReversoResponse> => {
  const response = await fetch(TRANSLATION_URL, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      format: 'text',
      from: languageCodes[sourceLanguage],
      input: word,
      options: {
        contextResults: true,
        languageDetection: true,
        origin: 'reversomobile',
        sentenceSplitter: false,
      },
      to: languageCodes[targetLanguage],
    }),
  });

  if (!response.ok) {
    throw new Error(`Reverso request failed (HTTP ${response.status})`);
  }

  return parseResponse(await response.json());
};
