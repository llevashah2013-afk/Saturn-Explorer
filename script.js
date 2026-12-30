import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const menuToggle = document.querySelector('#menuToggle');
const mainNav = document.querySelector('#mainNav');
menuToggle?.addEventListener('click', () => mainNav.classList.toggle('open'));
mainNav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => mainNav.classList.remove('open')));

async function loadSiteData() {
  try {
    const response = await fetch('./data.json');
    if (!response.ok) throw new Error('Не удалось загрузить data.json');
    const data = await response.json();
    if (Array.isArray(data.facts)) {
      const grid = document.querySelector('#factsGrid');
      grid.innerHTML = data.facts.map((fact, i) => `<article class="fact-card glass"><strong>${String(i + 1).padStart(2, '0')}</strong><p>${fact}</p></article>`).join('');
    }
    if (data.planet) {
      const rows = [
        ['Порядок от Солнца', data.planet.orderFromSun],
        ['Экваториальный диаметр', data.planet.diameter],
        ['Среднее расстояние от Солнца', data.planet.distanceFromSun],
        ['Длительность года', data.planet.year],
        ['Длительность суток', data.planet.day],
        ['Основные компоненты атмосферы', data.planet.atmosphere],
        ['Средняя температура верхних облаков', data.planet.cloudTemperature]
      ];
      document.querySelector('#planetData').innerHTML = '<tr><th>Характеристика</th><th>Значение</th></tr>' + rows.map(row => `<tr><td>${row[0]}</td><td>${row[1]}</td></tr>`).join('');
    }
    if (Array.isArray(data.quiz)) initQuiz(data.quiz);
  } catch (error) {
    console.error(error);
    document.querySelector('#quizFeedback').textContent = 'Не удалось загрузить вопросы. Проверь, что сайт открыт через веб-сервер или GitHub Pages.';
  }
}

function initQuiz(questions) {
  let index = 0;
  let score = 0;
  let answered = false;
  const questionText = document.querySelector('#questionText');
  const answersBox = document.querySelector('#answers');
  const feedback = document.querySelector('#quizFeedback');
  const next = document.querySelector('#nextQuestion');
  const progress = document.querySelector('#quizProgress');
  const scoreText = document.querySelector('#quizScore');
  const bar = document.querySelector('#progressBar');

  function render() {
    answered = false;
    const q = questions[index];
    progress.textContent = `ВОПРОС ${index + 1} ИЗ ${questions.length}`;
    scoreText.textContent = `${score} правильных`;
    bar.style.width = `${(index / questions.length) * 100}%`;
    questionText.textContent = q.question;
    feedback.textContent = '';
    next.disabled = true;
    next.textContent = index === questions.length - 1 ? 'Показать результат →' : 'Следующий вопрос →';
    answersBox.innerHTML = '';
    q.answers.forEach((answer, answerIndex) => {
      const button = document.createElement('button');
      button.className = 'answer';
      button.textContent = answer;
      button.addEventListener('click', () => choose(answerIndex, q));
      answersBox.appendChild(button);
    });
  }

  function choose(choice, q) {
    if (answered) return;
    answered = true;
    const buttons = [...answersBox.querySelectorAll('button')];
    buttons.forEach((button, i) => {
      button.disabled = true;
      if (i === q.correct) button.classList.add('correct');
      else if (i === choice) button.classList.add('wrong');
    });
    if (choice === q.correct) {
      score++;
      feedback.textContent = 'Верно! ' + q.explanation;
    } else {
      feedback.textContent = 'Не совсем. ' + q.explanation;
    }
    scoreText.textContent = `${score} правильных`;
    next.disabled = false;
  }

  next.addEventListener('click', () => {
    if (!answered) return;
    index++;
    if (index >= questions.length) {
      bar.style.width = '100%';
      progress.textContent = 'ВИКТОРИНА ЗАВЕРШЕНА';
      questionText.textContent = `Твой результат: ${score} из ${questions.length}`;
      answersBox.innerHTML = '';
      feedback.textContent = score === questions.length ? 'Идеальный результат. Ты отлично изучил Сатурн!' : 'Хорошая попытка! Перечитай материалы и попробуй ещё раз.';
      next.textContent = 'Пройти заново ↻';
      next.disabled = false;
      next.onclick = () => { index = 0; score = 0; next.onclick = null; render(); };
      return;
    }
    render();
  });
  render();
}

function createSaturn() {
  const host = document.querySelector('#saturn3d');
  const loading = document.querySelector('#modelLoading');
  if (!host) return;
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 0.1, 100);
    camera.position.set(0, 2.2, 8.5);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 4.5;
    controls.maxDistance = 14;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;

    scene.add(new THREE.AmbientLight(0xb9c7e8, 1.65));
    const key = new THREE.DirectionalLight(0xffdfb0, 3.2);
    key.position.set(-4, 5, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x7186c4, 1.4);
    fill.position.set(5, -2, -5);
    scene.add(fill);

    const planetGroup = new THREE.Group();
    scene.add(planetGroup);
    const textureCanvas = document.createElement('canvas');
    textureCanvas.width = 1024;
    textureCanvas.height = 512;
    const ctx = textureCanvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#9d8267');
    gradient.addColorStop(.18, '#e1c59a');
    gradient.addColorStop(.33, '#b28c67');
    gradient.addColorStop(.49, '#e7d2ac');
    gradient.addColorStop(.62, '#a78363');
    gradient.addColorStop(.78, '#d7bd93');
    gradient.addColorStop(1, '#92745e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 95; i++) {
      const y = Math.random() * 512;
      const h = 1 + Math.random() * 8;
      ctx.fillStyle = i % 2 ? 'rgba(255,239,205,.12)' : 'rgba(55,43,39,.10)';
      ctx.fillRect(0, y, 1024, h);
    }
    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 96, 96),
      new THREE.MeshStandardMaterial({ map: texture, roughness: .88 })
    );
    planet.rotation.z = THREE.MathUtils.degToRad(26.7);
    planetGroup.add(planet);

    const ringCanvas = document.createElement('canvas');
    ringCanvas.width = 1024;
    ringCanvas.height = 64;
    const rctx = ringCanvas.getContext('2d');
    const ringGradient = rctx.createLinearGradient(0, 0, 1024, 0);
    ringGradient.addColorStop(0, 'rgba(170,139,103,0)');
    ringGradient.addColorStop(.12, 'rgba(198,166,126,.45)');
    ringGradient.addColorStop(.25, 'rgba(237,218,180,.92)');
    ringGradient.addColorStop(.38, 'rgba(112,91,76,.35)');
    ringGradient.addColorStop(.52, 'rgba(225,201,158,.95)');
    ringGradient.addColorStop(.68, 'rgba(146,116,88,.55)');
    ringGradient.addColorStop(.83, 'rgba(225,202,166,.82)');
    ringGradient.addColorStop(1, 'rgba(160,129,96,0)');
    rctx.fillStyle = ringGradient;
    rctx.fillRect(0, 0, 1024, 64);
    const ringTexture = new THREE.CanvasTexture(ringCanvas);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.05, 3.05, 160),
      new THREE.MeshBasicMaterial({ map: ringTexture, side: THREE.DoubleSide, transparent: true, opacity: .94 })
    );
    ring.rotation.x = Math.PI / 2.45;
    ring.rotation.z = -.16;
    planetGroup.add(ring);

    const backRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 3.08, 160),
      new THREE.MeshBasicMaterial({ color: 0xb99a72, side: THREE.DoubleSide, transparent: true, opacity: .2 })
    );
    backRing.rotation.copy(ring.rotation);
    planetGroup.add(backRing);

    const reset = document.querySelector('#resetView');
    reset?.addEventListener('click', () => {
      camera.position.set(0, 2.2, 8.5);
      controls.target.set(0, 0, 0);
      controls.update();
    });

    const resizeObserver = new ResizeObserver(() => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resizeObserver.observe(host);
    loading?.remove();
    function animate() {
      requestAnimationFrame(animate);
      planet.rotation.y += 0.0014;
      controls.update();
      renderer.render(scene, camera);
    }
    animate();
  } catch (error) {
    console.error('3D model error:', error);
    if (loading) loading.textContent = '3D-модель не загрузилась. Проверь поддержку WebGL и подключение к интернету.';
  }
}

loadSiteData();
createSaturn();