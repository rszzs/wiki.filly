// Powered live by src/data/dictionary.json via src/services/wikiDataAdapter.ts

import { wikiDataBundle } from '../services/wikiDataAdapter';

export type {
  FeyliDictionaryCategory,
  FeyliDictionaryCategoryId,
  FeyliDictionaryEntry,
  FeyliDictionaryMetadata,
  FeyliProverb
} from '../types/wiki';

export const FEYLI_DICTIONARY_METADATA = wikiDataBundle.dictionaryMetadata;
export const FEYLI_DICTIONARY_CATEGORIES = wikiDataBundle.dictionaryCategories;
export const FEYLI_DICTIONARY_ENTRIES = wikiDataBundle.dictionaryEntries;
export const FEYLI_DICTIONARY_PROVERBS = wikiDataBundle.dictionaryProverbs;
export const FEYLI_PROVERBS = wikiDataBundle.dictionaryProverbs;
