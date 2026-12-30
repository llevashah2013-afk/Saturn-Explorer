// Проверка data.json: структура, уникальность id, баланс уровней и корректность индексов ответов.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateSiteData } from '../js/data-service.js';

const raw = await readFile(new URL('../data.json', import.meta.url), 'utf-8');
const data = JSON.parse(raw);

test('data.json валиден по базовым правилам', () => {
  assert.deepEqual(validateSiteData(data), []);
});

test('в викторине ровно 30 вопросов по 10 на каждый уровень', () => {
  assert.equal(data.quiz.length, 30);
  const byLevel = { easy: 0, medium: 0, hard: 0 };
  data.quiz.forEach((q) => { byLevel[q.level] += 1; });
  assert.deepEqual(byLevel, { easy: 10, medium: 10, hard: 10 });
});

test('все id викторины уникальны', () => {
  const ids = data.quiz.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('правильный ответ существует во всех вопросах', () => {
  data.quiz.forEach((q) => {
    assert.ok(q.correct >= 0 && q.correct < q.answers.length, `bad index in ${q.id}`);
    assert.ok(q.answers.includes(q.answers[q.correct]));
  });
});

test('перечислено 8 спутников и 6 миссий', () => {
  assert.equal(data.moons.length, 8);
  assert.equal(data.missions.length, 6);
});
