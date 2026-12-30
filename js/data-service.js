// data-service.js — загрузка, валидация данных и безопасные DOM-хелперы.
const DATA_URL = './data.json';

export function validateSiteData(data) {
  const errors = [];
  if (!data || typeof data !== 'object' || Array.isArray(data)) return ['Данные отсутствуют или повреждены'];

  if (!data.planet || typeof data.planet !== 'object') {
    errors.push('planet: блок отсутствует');
  } else if (typeof data.planet.name !== 'string') {
    errors.push('planet.name: ожидалась строка');
  }

  if (Array.isArray(data.facts)) {
    if (data.facts.some((f) => typeof f !== 'string' || !f)) errors.push('facts: не все элементы — строки');
  } else {
    errors.push('facts: ожидался массив');
  }

  if (Array.isArray(data.quiz)) {
    const ids = new Set();
    data.quiz.forEach((q, i) => {
      const id = q && q.id ? q.id : `#${i}`;
      if (typeof q.question !== 'string' || q.question.length < 5) errors.push(`${id}: некорректный вопрос`);
      if (!Array.isArray(q.answers) || q.answers.length < 2) errors.push(`${id}: недостаточно вариантов`);
      else if (q.answers.some((a) => typeof a !== 'string' || !a)) errors.push(`${id}: варианты должны быть строками`);
      if (!Number.isInteger(q.correct) || q.correct < 0 || (Array.isArray(q.answers) && q.correct >= q.answers.length)) errors.push(`${id}: некорректный индекс correct`);
      if (typeof q.explanation !== 'string' || !q.explanation) errors.push(`${id}: нет пояснения`);
      if (q.id) {
        if (ids.has(q.id)) errors.push(`${id}: дубликат идентификатора`);
        ids.add(q.id);
      }
    });
  } else {
    errors.push('quiz: ожидался массив');
  }

  return errors;
}

export async function loadSiteData({ dataUrl = DATA_URL, timeoutMs = 8000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(dataUrl, { signal: controller.signal, cache: 'force-cache' });
    if (!response.ok) throw new Error(`Не удалось загрузить data.json (HTTP ${response.status})`);
    const data = await response.json();
    const errors = validateSiteData(data);
    return { data, errors, ok: errors.length === 0 };
  } finally {
    clearTimeout(timer);
  }
}

// Безопасное создание DOM-элементов: только textContent, никогда innerHTML.
export function el(tag, { className = '', text = '', attrs = {} } = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}
