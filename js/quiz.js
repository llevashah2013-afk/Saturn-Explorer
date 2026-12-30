// quiz.js — логика викторины: выбор вопросов, перемешивание, состояние, результат, обзор ошибок.
// Чистые функции экспортируются отдельно, чтобы их можно было тестировать без DOM.

export function shuffleArray(list, rng = Math.random) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function selectQuestions(questions, { level = 'any', count = 10, rng = Math.random } = {}) {
  if (!Array.isArray(questions)) return [];
  const pool = level === 'any' ? [...questions] : questions.filter((q) => q && q.level === level);
  if (!pool.length) return [];
  return shuffleArray(pool, rng).slice(0, Math.max(1, Math.min(count, pool.length)));
}

// Перемешивает варианты ответа, сохраняя корректный индекс.
export function withShuffledAnswers(question, rng = Math.random) {
  if (!question || !Array.isArray(question.answers)) return question;
  const order = shuffleArray(question.answers.map((_, i) => i), rng);
  return { ...question, answers: order.map((i) => question.answers[i]), correct: order.indexOf(question.correct) };
}

function safeStorage() {
  try {
    const probe = '__saturn_probe__';
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

export function initQuiz(questions, { storage = safeStorage() } = {}) {
  if (!Array.isArray(questions) || !questions.length) return { destroy: () => {} };
  const card = document.querySelector('#quizCard');
  if (!card) return { destroy: () => {} };
  card.textContent = '';
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', 'Космическая викторина');

  let view = null;
  let round = null;

  const screens = {
    start: buildStart(),
    game: buildGame(),
    result: buildResult()
  };
  Object.values(screens).forEach((screen) => {
    screen.hidden = true;
    card.appendChild(screen);
  });
  show('start');

  function el(tag, { className = '', text = '', attrs = {} } = {}) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  }

  function buildStart() {
    const screen = el('div', { className: 'quiz-screen quiz-start' });
    const title = el('h3', { text: 'Выбери уровень сложности' });
    const hint = el('p', { className: 'quiz-hint', text: '10 случайных вопросов из банка. Уровень меняет сложность тем.' });
    const levels = el('div', { className: 'quiz-levels', role: 'radiogroup', attrs: { 'aria-label': 'Уровень сложности' } });
    const options = [
      ['easy', 'Лёгкий'],
      ['medium', 'Средний'],
      ['hard', 'Сложный'],
      ['any', 'Микс (все уровни)']
    ];
    options.forEach(([value, label], i) => {
      const button = el('button', { className: 'quiz-level', text: label, attrs: { type: 'button', role: 'radio', 'aria-checked': i === 1 ? 'true' : 'false' } });
      if (i === 1) button.classList.add('selected');
      button.addEventListener('click', () => {
        levels.querySelectorAll('.quiz-level').forEach((node) => {
          node.classList.remove('selected');
          node.setAttribute('aria-checked', 'false');
        });
        button.classList.add('selected');
        button.setAttribute('aria-checked', 'true');
        screen.dataset.level = value;
        const bestEl = screen.querySelector('.quiz-best');
        if (bestEl) {
          const saved = storage ? storage.getItem(`saturn-explorer-best-${value}`) : null;
          bestEl.textContent = saved ? `Лучший результат: ${saved}` : '';
        }
      });
      levels.appendChild(button);
    });
    const best = el('p', { className: 'quiz-best', attrs: { 'aria-live': 'polite' } });
    const start = el('button', { className: 'button button-primary', text: 'Начать викторину →', attrs: { type: 'button' } });
    start.addEventListener('click', () => begin(screen.dataset.level || 'medium'));
    screen.append(title, hint, levels, best, start);
    return screen;
  }

  function buildGame() {
    const screen = el('div', { className: 'quiz-screen quiz-game' });
    const top = el('div', { className: 'quiz-top' });
    const progress = el('span', { id: 'quizProgress', text: '' });
    const scoreText = el('span', { id: 'quizScore', text: '0 правильных' });
    top.append(progress, scoreText);
    const track = el('div', { className: 'progress-track', attrs: { 'aria-hidden': 'true' } });
    const bar = el('div', { id: 'progressBar' });
    track.appendChild(bar);
    const questionText = el('h3', { id: 'questionText' });
    const answersBox = el('div', { className: 'answers', id: 'answers' });
    const feedback = el('p', { className: 'quiz-feedback', id: 'quizFeedback', attrs: { 'aria-live': 'polite' } });
    const next = el('button', { className: 'button button-primary quiz-next', id: 'nextQuestion', text: 'Следующий вопрос →', attrs: { type: 'button' } });
    next.disabled = true;
    screen.append(top, track, questionText, answersBox, feedback, next);
    next.addEventListener('click', advance);
    return screen;
  }

  function buildResult() {
    const screen = el('div', { className: 'quiz-screen quiz-result' });
    const title = el('h3', { text: '' });
    const detail = el('p', { className: 'quiz-hint', text: '' });
    const review = el('div', { className: 'quiz-review' });
    const again = el('button', { className: 'button button-primary', text: 'Пройти заново ↻', attrs: { type: 'button' } });
    const changeLevel = el('button', { className: 'button button-ghost', text: 'Сменить уровень', attrs: { type: 'button' } });
    again.addEventListener('click', () => begin(round && round.level ? round.level : 'medium'));
    changeLevel.addEventListener('click', () => show('start'));
    screen.append(title, detail, review, again, changeLevel);
    return screen;
  }

  function show(name) {
    view = name;
    Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
  }

  function begin(level) {
    round = {
      level,
      questions: selectQuestions(questions, { level, count: 10 }).map((q) => withShuffledAnswers(q)),
      index: 0,
      score: 0,
      answered: false,
      mistakes: []
    };
    if (!round.questions.length) {
      feedbackMessage('Вопросы не найдены. Проверь data.json.');
      return;
    }
    show('game');
    render();
  }

  function feedbackMessage(text) {
    const target = screens.game.querySelector('#quizFeedback');
    if (target) target.textContent = text;
  }

  function render() {
    const { questions, index, score } = round;
    const q = questions[index];
    round.answered = false;
    const progress = screens.game.querySelector('#quizProgress');
    const scoreText = screens.game.querySelector('#quizScore');
    const bar = screens.game.querySelector('#progressBar');
    const questionText = screens.game.querySelector('#questionText');
    const feedback = screens.game.querySelector('#quizFeedback');
    const next = screens.game.querySelector('#nextQuestion');
    const answersBox = screens.game.querySelector('#answers');
    progress.textContent = `ВОПРОС ${index + 1} ИЗ ${questions.length}`;
    scoreText.textContent = `${score} правильных`;
    bar.style.width = `${(index / questions.length) * 100}%`;
    questionText.textContent = q.question;
    feedback.textContent = '';
    next.disabled = true;
    next.textContent = index === questions.length - 1 ? 'Показать результат →' : 'Следующий вопрос →';
    answersBox.textContent = '';
    q.answers.forEach((answer, answerIndex) => {
      const button = el('button', { className: 'answer', text: answer, attrs: { type: 'button' } });
      button.addEventListener('click', () => choose(answerIndex, q));
      answersBox.appendChild(button);
    });
  }

  function choose(choice, q) {
    if (round.answered) return;
    round.answered = true;
    const answersBox = screens.game.querySelector('#answers');
    const feedback = screens.game.querySelector('#quizFeedback');
    const next = screens.game.querySelector('#nextQuestion');
    answersBox.querySelectorAll('button').forEach((button, i) => {
      button.disabled = true;
      if (i === q.correct) button.classList.add('correct');
      else if (i === choice) button.classList.add('wrong');
    });
    if (choice === q.correct) {
      round.score += 1;
      feedback.textContent = `Верно! ${q.explanation}`;
    } else {
      round.mistakes.push({ question: q.question, yourAnswer: q.answers[choice], correctAnswer: q.answers[q.correct], explanation: q.explanation });
      feedback.textContent = `Не совсем. ${q.explanation}`;
    }
    screens.game.querySelector('#quizScore').textContent = `${round.score} правильных`;
    next.disabled = false;
  }

  function advance() {
    if (!round || !round.answered) return;
    round.index += 1;
    if (round.index >= round.questions.length) {
      finish();
      return;
    }
    render();
  }

  function finish() {
    const total = round.questions.length;
    const percent = Math.round((round.score / total) * 100);
    const title = screens.result.querySelector('h3');
    const detail = screens.result.querySelector('.quiz-hint');
    const review = screens.result.querySelector('.quiz-review');
    title.textContent = `Твой результат: ${round.score} из ${total} (${percent} %)`;
    detail.textContent = percent === 100
      ? 'Идеальный результат! Ты отлично изучил Сатурн.'
      : percent >= 70
        ? 'Отличная работа! Загляни в обзор ошибок, чтобы закрепить знания.'
        : 'Хорошее начало! Перечитай материалы и попробуй снова.';
    review.textContent = '';
    if (round.mistakes.length) {
      review.appendChild(el('h4', { text: 'Разбор ошибок' }));
      round.mistakes.forEach((mistake) => {
        const item = el('article', { className: 'review-item' });
        item.appendChild(el('b', { text: mistake.question }));
        item.appendChild(el('p', { text: `Твой ответ: ${mistake.yourAnswer}. Правильно: ${mistake.correctAnswer}.` }));
        item.appendChild(el('p', { className: 'review-note', text: mistake.explanation }));
        review.appendChild(item);
      });
    } else {
      review.appendChild(el('p', { className: 'quiz-hint', text: 'Ошибок нет — безупречно!' }));
    }
    saveBest(percent);
    show('result');
  }

  function saveBest(percent) {
    if (!storage) return;
    const key = `saturn-explorer-best-${round.level}`;
    const record = `${round.score} из ${round.questions.length} (${percent} %)`;
    try {
      const previous = storage.getItem(key);
      const previousPercent = previous ? Number((previous.match(/\((\d+) %\)/) || [])[1] || -1) : -1;
      if (percent > previousPercent) storage.setItem(key, record);
    } catch (error) {
      // Хранилище недоступно — результат просто не сохраняется.
    }
  }

  return { destroy: () => { card.textContent = ''; }, get state() { return view; } };
}
