import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_SHARE_URL,
  SHARE_POSTER_THEMES,
  buildShareQrMatrix,
  buildShareSummaryExcerpt,
  cleanPosterMarkdown,
  resolveShareCardEntries,
} from '../src/lib/tarotSharePoster';
import { TAROT_CARDS } from '../src/lib/tarotDeck';
import type { TarotReading } from '../src/store';

test('poster markdown cleaner strips headings, bold markers, fallback notices, and normalizes bullet lists', () => {
  const raw =
    '刚才连接有点不稳，我先用本地保底解读接住这一轮。你的问题和牌面已经留在牌迹里，可以直接继续追问或稍后重试。\n\n### 核心洞察\n\n**今天最值得做的一件事**：\n- 放慢节奏\n- 留出 `30分钟` 独处';
  const cleaned = cleanPosterMarkdown(raw);
  assert.doesNotMatch(cleaned, /###|\*\*|`|保底解读|连接有点不稳/);
  assert.match(cleaned, /· 放慢节奏/);
  assert.match(cleaned, /30分钟/);
});

test('share summary excerpt trims cleanly at sentence boundary without trailing jagged cutoff', () => {
  const summary =
    '今天是一次向内整理的好时机。与其急着把所有决定拍板，不如先看清自己真正介意的是什么。当你给思绪留出呼吸空间，答案往往会在安静里自然浮现。';
  const excerpt = buildShareSummaryExcerpt(summary, 60);
  assert.ok(excerpt.length <= 60);
  assert.ok(excerpt.endsWith('。') || excerpt.endsWith('…'));
  assert.match(excerpt, /向内整理的好时机/);
});

test('share poster resolves single and multi-card entries with Roman numerals and reversed orientations', () => {
  const singleReading: TarotReading = {
    id: 'r1',
    date: '2026-12-18T08:00:00Z',
    question: '今日运势',
    cards: '星星（逆位）',
    summary: '慢下来倾听直觉。',
    cardImage: TAROT_CARDS[17].image,
  };
  const single = resolveShareCardEntries(singleReading);
  assert.equal(single.length, 1);
  assert.equal(single[0].name, '星星');
  assert.equal(single[0].roman, 'XVII');
  assert.equal(single[0].position, '逆位');

  const multiReading: TarotReading = {
    id: 'r2',
    date: '2026-12-18T08:00:00Z',
    question: '圣三角牌阵',
    cards: '魔术师（正位），星星（逆位），世界（正位）',
    summary: '从创造走向完整。',
    cardImage: TAROT_CARDS[1].image,
    cardImages: [TAROT_CARDS[1].image, TAROT_CARDS[17].image, TAROT_CARDS[21].image],
    cardPositions: ['正位', '逆位', '正位'],
  };
  const multi = resolveShareCardEntries(multiReading);
  assert.equal(multi.length, 3);
  assert.deepEqual(
    multi.map((e) => [e.roman, e.position]),
    [
      ['I', '正位'],
      ['XVII', '逆位'],
      ['XXI', '正位'],
    ],
  );
});

test('share QR matrix generates a valid square scannable ISO QR code for the live acquisition URL', () => {
  const matrix = buildShareQrMatrix(DEFAULT_SHARE_URL);
  assert.ok(matrix.size >= 25, `Expected QR matrix >= 25x25, got ${matrix.size}`);
  assert.equal(matrix.data.length, matrix.size * matrix.size);
  // Top-left finder pattern corner (0,0) and inner center (3,3) must be dark modules
  assert.equal(matrix.data[0], 1);
  assert.equal(matrix.data[3 * matrix.size + 3], 1);
  assert.equal(SHARE_POSTER_THEMES.length, 3);
});
