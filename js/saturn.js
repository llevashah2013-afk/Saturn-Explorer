// saturn.js — интерактивная 3D-модель Сатурна (Three.js): режимы, подписи, качество, паузы, fallback.
const DEFAULT_VIEW = [0, 2.2, 8.5];
const MOON_COLORS = [0xd9a95e, 0xbfd0dd, 0xc9c2b4, 0xa9b3c4, 0x9fb0be, 0xb4bcc6, 0xcfa96f, 0x8f8f9c];
const MOON_NAMES = ['Титан', 'Энцелад', 'Мимас', 'Рея', 'Диона', 'Тефия', 'Япет', 'Гиперион'];

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch (error) {
    return false;
  }
}

function makeLabelSprite(text, THREE) {
  const canvas = document.createElement('canvas');
  const scale = 2;
  const context = canvas.getContext('2d');
  context.font = '600 20px Manrope, Arial, sans-serif';
  const width = Math.max(10, context.measureText(text).width);
  canvas.width = Math.ceil(width * scale) + 16;
  canvas.height = 32 * scale;
  context.scale(scale, scale);
  context.fillStyle = 'rgba(10,14,32,0.68)';
  context.fillRect(0, 0, canvas.width / scale, 32);
  context.fillStyle = '#f2ecd9';
  context.fillText(text, 8, 22);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  const height = 0.26;
  sprite.scale.set(height * (canvas.width / canvas.height), height, 1);
  return sprite;
}

// Процедурная текстура планеты: широтные полосы.
function planetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#8f7a63');
  gradient.addColorStop(0.16, '#e3c79c');
  gradient.addColorStop(0.31, '#b28c67');
  gradient.addColorStop(0.47, '#ecd8b0');
  gradient.addColorStop(0.6, '#a78363');
  gradient.addColorStop(0.76, '#d8be94');
  gradient.addColorStop(1, '#8a6f5a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 160; i += 1) {
    ctx.fillStyle = i % 2 ? 'rgba(255,239,205,0.10)' : 'rgba(55,43,39,0.08)';
    ctx.fillRect(Math.random() * 1024, Math.random() * 512, 120 + Math.random() * 500, 1 + Math.random() * 9);
  }
  const cap = ctx.createLinearGradient(0, 0, 0, 60);
  cap.addColorStop(0, 'rgba(60,50,55,0.35)');
  cap.addColorStop(1, 'rgba(60,50,55,0)');
  ctx.fillStyle = cap;
  ctx.fillRect(0, 0, 1024, 60);
  const cap2 = ctx.createLinearGradient(0, 512, 0, 452);
  cap2.addColorStop(0, 'rgba(60,50,55,0.35)');
  cap2.addColorStop(1, 'rgba(60,50,55,0)');
  ctx.fillStyle = cap2;
  ctx.fillRect(0, 452, 1024, 60);
  return canvas;
}

// Концентрическая текстура колец: радиальный градиент соответствует планарной UV-развёртке RingGeometry,
// поэтому полосы колец ложатся концентрично, а не по дуге.
function ringTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const cx = 512;
  const inner = 512 * (2.05 / 3.05);
  const gradient = ctx.createRadialGradient(cx, cx, inner, cx, cx, 512);
  [
    [0.0, 'rgba(170,139,103,0)'],
    [0.06, 'rgba(198,166,126,0.35)'],
    [0.14, 'rgba(237,218,180,0.9)'],
    [0.2, 'rgba(190,158,120,0.5)'],
    [0.3, 'rgba(240,222,184,0.95)'],
    [0.44, 'rgba(225,201,158,0.9)'],
    [0.52, 'rgba(146,116,88,0.45)'],
    [0.58, 'rgba(233,209,164,0.92)'],
    [0.64, 'rgba(120,96,74,0.06)'],
    [0.7, 'rgba(120,96,74,0.04)'],
    [0.72, 'rgba(231,209,170,0.88)'],
    [0.86, 'rgba(199,169,131,0.7)'],
    [0.95, 'rgba(210,180,140,0.5)'],
    [0.985, 'rgba(225,200,160,0.55)'],
    [1.0, 'rgba(160,129,96,0)']
  ].forEach(([offset, color]) => gradient.addColorStop(offset, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 220; i += 1) {
    ctx.strokeStyle = i % 2 ? 'rgba(255,240,210,0.05)' : 'rgba(40,30,26,0.05)';
    ctx.lineWidth = 0.5 + Math.random() * 1.5;
    ctx.beginPath();
    ctx.arc(cx, cx, inner + Math.random() * (512 - inner), 0, Math.PI * 2);
    ctx.stroke();
  }
  return canvas;
}

export async function initSaturn({ host } = {}) {
  if (!host) return { destroy: () => {} };
  const loading = host.querySelector('#modelLoading');
  const cleanupFns = [];
  const setCanvasError = (message) => {
    if (loading) {
      loading.textContent = message;
      loading.classList.add('model-error');
    }
  };

  if (!supportsWebGL()) {
    setCanvasError('WebGL недоступен в этом браузере — работает статичная схема. Схематичная модель, не в масштабе.');
    return { destroy: () => {} };
  }

  let THREE;
  let OrbitControls;
  try {
    THREE = await import('three');
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
  } catch (error) {
    setCanvasError('Не удалось загрузить библиотеку 3D (проверь подключение к интернету). Остальные разделы сайта работают.');
    return { destroy: () => {} };
  }

  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(...DEFAULT_VIEW);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (error) {
      setCanvasError('WebGL-контекст создать не удалось — работает статичная схема. Схематичная модель, не в масштабе.');
      return { destroy: () => {} };
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Интерактивная 3D-модель Сатурна. Управляй перетаскиванием и колесом мыши.');

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 4;
    controls.maxDistance = 16;
    controls.enablePan = false;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const spinEnabled = !reducedMotion.matches;
    controls.autoRotate = spinEnabled;
    controls.autoRotateSpeed = 0.6;

    scene.add(new THREE.AmbientLight(0x99a5c8, 0.5));
    const key = new THREE.DirectionalLight(0xfff1d6, 2.6);
    key.position.set(-4, 5, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x5b6ea8, 0.7);
    fill.position.set(5, -3, -4);
    scene.add(fill);

    // Планета и кольца в одной группе с наклоном оси 26,73° — наклон согласован.
    const saturnGroup = new THREE.Group();
    saturnGroup.rotation.z = THREE.MathUtils.degToRad(-26.73);
    scene.add(saturnGroup);

    let quality = 'high';
    let segmentCount = 96;
    let planet = null;
    let ringMesh = null;
    let innerLayers = [];
    let moonsGroup = null;
    const moonAngles = [];

    function buildPlanet() {
      if (planet) {
        saturnGroup.remove(planet);
        planet.geometry.dispose();
        if (planet.material.map) planet.material.map.dispose();
        planet.material.dispose();
      }
      const texture = new THREE.CanvasTexture(planetTexture());
      texture.colorSpace = THREE.SRGBColorSpace;
      planet = new THREE.Mesh(
        new THREE.SphereGeometry(1.62, segmentCount, segmentCount),
        new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85 })
      );
      planet.scale.y = 0.9; // Сплюснутость Сатурна.
      saturnGroup.add(planet);
    }

    function buildRings() {
      if (ringMesh) {
        saturnGroup.remove(ringMesh);
        ringMesh.geometry.dispose();
        if (ringMesh.material.map) ringMesh.material.map.dispose();
        ringMesh.material.dispose();
      }
      const texture = new THREE.CanvasTexture(ringTexture());
      texture.colorSpace = THREE.SRGBColorSpace;
      ringMesh = new THREE.Mesh(
        new THREE.RingGeometry(2.05, 3.05, 256),
        new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, transparent: true, opacity: 0.96, depthWrite: false })
      );
      ringMesh.rotation.x = -Math.PI / 2; // Кольца в экваториальной плоскости группы.
      saturnGroup.add(ringMesh);
    }

    function buildInterior() {
      innerLayers.forEach((layer) => saturnGroup.remove(layer));
      innerLayers = [];
      const layers = [
        { radius: 1.45, color: 0xe8d2a4, opacity: 0.9 },
        { radius: 0.95, color: 0xd8a05e, opacity: 0.95 },
        { radius: 0.5, color: 0x8f5f4a, opacity: 1 }
      ];
      layers.forEach(({ radius, color, opacity }) => {
        const layer = new THREE.Mesh(
          new THREE.SphereGeometry(radius, 48, 48),
          new THREE.MeshStandardMaterial({ color, roughness: 0.7, transparent: opacity < 1, opacity })
        );
        layer.scale.y = 0.9;
        layer.visible = false;
        saturnGroup.add(layer);
        innerLayers.push(layer);
      });
    }

    function buildMoons() {
      moonsGroup = new THREE.Group();
      MOON_NAMES.forEach((name, i) => {
        const radius = 2.5 + i * 0.45;
        const moon = new THREE.Mesh(
          new THREE.SphereGeometry(0.09 + (i % 4) * 0.035, 24, 24),
          new THREE.MeshStandardMaterial({ color: MOON_COLORS[i], roughness: 0.8 })
        );
        moonsGroup.add(moon);
        moonAngles.push({ mesh: moon, radius, angle: (i / MOON_NAMES.length) * Math.PI * 2, speed: 0.08 + i * 0.012 });
      });
      moonsGroup.visible = false;
      saturnGroup.add(moonsGroup);
    }

    // Панель управления.
    const panel = document.createElement('div');
    panel.className = 'model-panel';
    const toolbar = document.createElement('div');
    toolbar.className = 'model-controls';
    panel.appendChild(toolbar);
    const interiorLegend = document.createElement('p');
    interiorLegend.className = 'model-legend';
    interiorLegend.textContent = 'Разрез схематичный, не в масштабе. Изнутри наружу: область, обогащённая тяжёлыми элементами (гипотеза по данным Cassini), металлический водород, молекулярный водород.';
    interiorLegend.hidden = true;
    panel.appendChild(interiorLegend);
    host.insertBefore(panel, host.firstElementChild);

    function applyQuality() {
      renderer.setPixelRatio(quality === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : 1);
      resize();
    }

    const MODE_LABELS = ['Планета', 'Кольца', 'Внутри', 'Спутники'];
    const modeButtons = MODE_LABELS.map((label) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'model-mode';
      button.textContent = label;
      button.addEventListener('click', () => setMode(MODE_LABELS.indexOf(label)));
      toolbar.appendChild(button);
      return button;
    });
    const autoRotateButton = document.createElement('button');
    autoRotateButton.type = 'button';
    autoRotateButton.className = 'model-mode';
    autoRotateButton.textContent = spinEnabled ? 'Вращение: вкл' : 'Вращение: выкл';
    autoRotateButton.setAttribute('aria-pressed', String(spinEnabled));
    autoRotateButton.addEventListener('click', () => {
      controls.autoRotate = !controls.autoRotate;
      autoRotateButton.textContent = `Вращение: ${controls.autoRotate ? 'вкл' : 'выкл'}`;
      autoRotateButton.setAttribute('aria-pressed', String(controls.autoRotate));
    });
    const qualityButton = document.createElement('button');
    qualityButton.type = 'button';
    qualityButton.className = 'model-mode';
    qualityButton.textContent = 'Качество: высокое';
    qualityButton.addEventListener('click', () => {
      quality = quality === 'high' ? 'low' : 'high';
      segmentCount = quality === 'high' ? 96 : 48;
      buildPlanet();
      buildInterior();
      applyQuality();
      qualityButton.textContent = `Качество: ${quality === 'high' ? 'высокое' : 'низкое'}`;
    });
    toolbar.append(autoRotateButton, qualityButton);

    const ringLabels = [
      ['B', 2.45], ['Щель Кассини', 2.98], ['A', 3.28]
    ].map(([text, radius]) => {
      const sprite = makeLabelSprite(text, THREE);
      sprite.position.set(radius * 0.72, 0.34, radius * 0.7);
      sprite.visible = false;
      return sprite;
    });
    const moonLabels = MOON_NAMES.map((name) => {
      const sprite = makeLabelSprite(name, THREE);
      sprite.visible = false;
      return sprite;
    });

    function setMode(index) {
      modeButtons.forEach((button, i) => {
        button.classList.toggle('active', i === index);
        button.setAttribute('aria-pressed', String(i === index));
      });
      const solid = index !== 2;
      if (planet) planet.visible = solid;
      if (ringMesh) ringMesh.visible = index !== 2;
      innerLayers.forEach((layer) => { layer.visible = index === 2; });
      interiorLegend.hidden = index !== 2;
      if (moonsGroup) moonsGroup.visible = index === 3;
      ringLabels.forEach((sprite) => { sprite.visible = index === 1; });
      moonLabels.forEach((sprite) => { sprite.visible = false; });
      const views = [
        DEFAULT_VIEW,
        [0, 6.2, 5.6],
        [0, 2.6, 6.4],
        [0, 3.4, 9.2]
      ];
      camera.userData.targetPosition = new THREE.Vector3(...views[index]);
    }

    const resizeObserver = new ResizeObserver(resize);
    function resize() {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
    resizeObserver.observe(host);
    resize();

    // Пауза отрисовки: только когда модель в кадре и вкладка видима.
    let inView = true;
    let pageVisible = !document.hidden;
    const viewObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        inView = entry.isIntersecting;
        syncRaf();
      });
    }, { threshold: 0.05 });
    viewObserver.observe(host);
    const onVisibility = () => {
      pageVisible = !document.hidden;
      syncRaf();
    };
    document.addEventListener('visibilitychange', onVisibility);
    cleanupFns.push(() => document.removeEventListener('visibilitychange', onVisibility));

    let rafId = null;
    let running = false;
    const tmpVector = new THREE.Vector3();
    const labelOffset = new THREE.Vector3(0, 0.24, 0);
    function tick() {
      rafId = requestAnimationFrame(tick);
      if (camera.userData.targetPosition) {
        camera.position.lerp(camera.userData.targetPosition, 0.08);
        tmpVector.set(0, 0, 0);
        controls.target.lerp(tmpVector, 0.08);
        if (camera.position.distanceTo(camera.userData.targetPosition) < 0.02) camera.userData.targetPosition = null;
      }
      if (planet && planet.visible && spinEnabled) planet.rotation.y += 0.0014;
      if (moonsGroup && moonsGroup.visible) {
        moonAngles.forEach((item) => {
          item.angle += item.speed * 0.01;
          item.mesh.position.set(Math.cos(item.angle) * item.radius, 0, Math.sin(item.angle) * item.radius);
        });
        moonLabels.forEach((sprite, i) => {
          const item = moonAngles[i];
          if (item) sprite.position.copy(item.mesh.position).add(labelOffset);
        });
      }
      controls.update();
      renderer.render(scene, camera);
    }
    function syncRaf() {
      const shouldRun = inView && pageVisible;
      if (shouldRun && !running) {
        running = true;
        rafId = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
      }
    }

    renderer.domElement.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      setCanvasError('Графический контекст потерян. Перезагрузи страницу, чтобы вернуть 3D-модель.');
    });

    // Сброс вида.
    const reset = document.querySelector('#resetView');
    const onReset = () => {
      camera.position.set(...DEFAULT_VIEW);
      controls.target.set(0, 0, 0);
      controls.update();
    };
    if (reset) {
      reset.addEventListener('click', onReset);
      cleanupFns.push(() => reset.removeEventListener('click', onReset));
    }

    buildPlanet();
    buildRings();
    buildInterior();
    buildMoons();
    saturnGroup.add(...ringLabels);
    moonLabels.forEach((sprite) => scene.add(sprite));
    setMode(0);
    applyQuality();
    syncRaf();
    if (loading) loading.remove();

    return {
      destroy() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        cleanupFns.forEach((fn) => fn());
        resizeObserver.disconnect();
        viewObserver.disconnect();
        scene.traverse((object) => {
          if (object.geometry) object.geometry.dispose();
          if (object.material) {
            if (object.material.map) object.material.map.dispose();
            object.material.dispose();
          }
        });
        controls.dispose();
        renderer.dispose();
        renderer.domElement.remove();
        if (panel) panel.remove();
      }
    };
  } catch (error) {
    console.error('3D model error:', error);
    setCanvasError('3D-модель не загрузилась. Проверь поддержку WebGL и подключение к интернету.');
    return { destroy: () => {} };
  }
}
