// app.js — инициализация приложения. Каждый блок независим: ошибка одного не останавливает остальные.
import { loadSiteData } from './data-service.js';
import { initNavigation } from './navigation.js';
import { renderContent, showDataError } from './content.js';
import { initQuiz } from './quiz.js';
import { initSaturn } from './saturn.js';

function safeStep(name, fn) {
  try {
    return fn();
  } catch (error) {
    console.error(`[Saturn Explorer: ${name}]`, error);
    return null;
  }
}

async function main() {
  safeStep('navigation', () => initNavigation());

  let data = null;
  let errors = [];
  try {
    const result = await loadSiteData();
    data = result.data;
    errors = result.errors;
  } catch (error) {
    console.error(error);
    showDataError('Не удалось загрузить данные сайта. Проверь, что страница открыта через веб-сервер или GitHub Pages.');
  }
  if (data) {
    if (errors.length) {
      console.error('[Saturn Explorer: data]', errors);
      showDataError('Данные загружены с замечаниями — часть разделов может не отображаться.');
    }
    safeStep('content', () => renderContent(data));
    if (Array.isArray(data.quiz) && data.quiz.length) {
      safeStep('quiz', () => initQuiz(data.quiz));
    } else {
      showDataError('Вопросы викторины недоступны.');
    }
  }

  // Ленивая инициализация 3D-модели: только когда раздел близко к экрану.
  const explore = document.querySelector('#explore');
  const canvas = document.querySelector('#saturn3d');
  if (explore && canvas) {
    if ('IntersectionObserver' in window) {
      let started = false;
      const observer = new IntersectionObserver(async (entries) => {
        if (!started && entries.some((entry) => entry.isIntersecting)) {
          started = true;
          observer.disconnect();
          window.__saturnModel = await safeStep('saturn-3d', () => initSaturn({ host: canvas }));
        }
      }, { rootMargin: '300px 0px' });
      observer.observe(explore);
    } else {
      window.__saturnModel = await safeStep('saturn-3d', () => initSaturn({ host: canvas }));
    }
  }
}

main();
