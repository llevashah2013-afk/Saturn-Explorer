// Тесты чистых функций викторины (Node.js test runner, без зависимостей).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectQuestions, shuffleArray, withShuffledAnswers } from '../js/quiz.js';

const mkRng = (seed) => {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
};

const questions = [
  { id: 'a1', level: 'easy', question: 'q1', answers: ['a', 'b', 'c'], correct: 0, explanation: 'e' },
  { id: 'a2', level: 'easy', question: 'q2', answers: ['a', 'b'], correct: 1, explanation: 'e' },
  { id: 'a3', level: 'medium', question: 'q3', answers: ['a', 'b', 'c'], correct: 2, explanation: 'e' },
  { id: 'a4', level: 'medium', question: 'q4', answers: ['a', 'b'], correct: 0, explanation: 'e' },
  { id: 'a5', level: 'hard', question: 'q5', answers: ['a', 'b'], correct: 1, explanation: 'e' }
];

test('selectQuestions выбирает ровно N вопросов', () => {
  const selected = selectQuestions(questions, { level: 'easy', count: 2, rng: mkRng(42) });
  assert.equal(selected.length, 2);
  assert.ok(selected.every((q) => q.level === 'easy'));
});

test('selectQuestions не допускает дубликатов', () => {
  const selected = selectQuestions(questions, { level: 'any', count: 5, rng: mkRng(42) });
  assert.equal(new Set(selected.map((q) => q.id)).size, selected.length);
});

test('selectQuestions клампит count к размеру пула', () => {
  const selected = selectQuestions(questions, { level: 'hard', count: 10, rng: mkRng(42) });
  assert.equal(selected.length, 1);
});

test('selectQuestions детерминирован при одинаковом seed', () => {
  const one = selectQuestions(questions, { count: 5, rng: mkRng(7) });
  const two = selectQuestions(questions, { count: 5, rng: mkRng(7) });
  assert.deepEqual(one.map((q) => q.id), two.map((q) => q.id));
});

test('withShuffledAnswers сохраняет корректный текст ответа', () => {
  const q = { answers: ['правильный', 'неверный', 'третий'], correct: 0 };
  for (let i = 0; i < 20; i += 1) {
    const shuffled = withShuffledAnswers(q, mkRng(42));
    assert.equal(shuffled.answers[shuffled.correct], 'правильный');
    assert.equal(shuffled.answers.length, 3);
  }
});

test('shuffleArray не мутирует исходный массив', () => {
  const original = [1, 2, 3, 4, 5];
  const copy = [...original];
  shuffleArray(original, mkRng(42));
  assert.deepEqual(original, copy);
});
