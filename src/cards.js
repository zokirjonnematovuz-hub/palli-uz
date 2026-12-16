// «So‘z kartochkalari»: barcha so‘zlar osondan qiyinga (초급 → 중급 → 고급, daraja ichida kitob tartibida)
import { WORDS } from './quiz.js';

const DIFF_RANK = { 초급: 0, 중급: 1, 고급: 2 };
export const CARD_ORDER = [...WORDS].sort((a, b) => (DIFF_RANK[a.diff] ?? 3) - (DIFF_RANK[b.diff] ?? 3) || a.id - b.id);
export const CARD_BY_ID = new Map(CARD_ORDER.map((w) => [w.id, w]));
export const cardOut = (w) => ({ id: w.id, ko: w.ko, uz: w.uz, kind: w.kind, diff: w.diff });
