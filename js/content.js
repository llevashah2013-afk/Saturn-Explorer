// content.js — рендеринг образовательных секций из data.json (только textContent, без innerHTML).
import { el } from './data-service.js';

export function renderFacts(grid, facts) {
  grid.textContent = '';
  facts.forEach((fact, i) => {
    const card = el('article', { className: 'fact-card glass' });
    card.appendChild(el('strong', { text: String(i + 1).padStart(2, '0') }));
    card.appendChild(el('p', { text: fact }));
    grid.appendChild(card);
  });
}

export function renderTable(tbody, planet) {
  if (!tbody || !planet) return;
  tbody.textContent = '';
  const rows = [
    ['Порядок от Солнца', `${planet.orderFromSun}-я планета`],
    ['Масса', `${planet.massKg} кг (${planet.massEarthRatios})`],
    ['Экваториальный диаметр', `${planet.equatorialDiameterKm.toLocaleString('ru-RU')} км`],
    ['Полярный диаметр', `${planet.polarDiameterKm.toLocaleString('ru-RU')} км`],
    ['Средняя плотность', `${planet.densityGCm3} г/см³`],
    ['Среднее расстояние от Солнца', `${(planet.distanceFromSunKm / 1e9).toFixed(2).replace('.', ',')} млрд км (${planet.distanceFromSunAU} а.е.)`],
    ['Длительность года', `около ${planet.yearEarthYears} земного года`],
    ['Длительность суток', `около ${planet.dayHours} часа (${planet.dayNote})`],
    ['Атмосфера', `${planet.atmosphere.hydrogen} водорода, ${planet.atmosphere.helium} гелия, ${planet.atmosphere.methane} метана`],
    ['Наклон оси вращения', `${planet.axialTiltDeg}°`],
    ['Средняя температура верхних облаков', `около ${planet.cloudTemperatureC} °C`],
    ['Подтверждённые спутники', `${planet.moonsConfirmed} (${planet.moonsAsOf})`]
  ];
  rows.forEach(([name, value]) => {
    const row = el('tr');
    row.appendChild(el('td', { text: name }));
    row.appendChild(el('td', { text: value }));
    tbody.appendChild(row);
  });
}

export function renderComparison(tbody, comparison) {
  if (!tbody) return;
  tbody.textContent = '';
  const header = el('tr');
  ['Характеристика', 'Сатурн', 'Земля', 'Соотношение'].forEach((text) => {
    const th = el('th', { text });
    th.setAttribute('scope', 'col');
    header.appendChild(th);
  });
  tbody.appendChild(header);
  comparison.forEach((item) => {
    const row = el('tr');
    row.appendChild(el('td', { text: item.param }));
    row.appendChild(el('td', { text: item.saturn }));
    row.appendChild(el('td', { text: item.earth }));
    row.appendChild(el('td', { text: item.ratio }));
    tbody.appendChild(row);
  });
}

export function renderMoons(container, moons) {
  if (!container || !Array.isArray(moons)) return;
  container.textContent = '';
  const visualStyles = ['titan-visual', 'enceladus-visual', 'mimas-visual'];
  moons.forEach((moon, i) => {
    const card = el('article', { className: 'moon-card glass' });
    const visual = el('div', { className: `moon-visual ${visualStyles[i % 3]}`, attrs: { role: 'img', 'aria-label': `Стилизованное изображение спутника ${moon.name}` } });
    const content = el('div', { className: 'moon-content' });
    content.appendChild(el('span', { className: 'moon-tag', text: moon.tag }));
    content.appendChild(el('h3', { text: moon.name }));
    content.appendChild(el('p', { text: moon.desc }));
    content.appendChild(el('p', { className: 'moon-fact', text: moon.fact }));
    const stats = el('p', { className: 'moon-stats' });
    stats.textContent = `Диаметр: ${moon.diameterKm.toLocaleString('ru-RU')} км · Орбита: ${moon.orbitKm.toLocaleString('ru-RU')} км · Оборот: ${moon.orbitPeriod}`;
    content.appendChild(stats);
    const source = el('p', { className: 'moon-source' });
    source.appendChild(el('a', { text: `Источник: ${moon.source}`, attrs: { href: 'https://science.nasa.gov/saturn/moons/', target: '_blank', rel: 'noopener noreferrer' } }));
    content.appendChild(source);
    card.append(visual, content);
    container.appendChild(card);
  });
}

export function renderInterior(list, interior) {
  if (!list || !Array.isArray(interior)) return;
  list.textContent = '';
  interior.forEach((layer) => {
    const item = el('li');
    const head = el('b');
    head.textContent = `${layer.layer} · ${layer.status}`;
    item.appendChild(head);
    item.appendChild(el('span', { text: layer.note }));
    list.appendChild(item);
  });
}

export function renderMissions(container, missions) {
  if (!container || !Array.isArray(missions)) return;
  container.textContent = '';
  missions.forEach((mission) => {
    const item = el('div');
    const head = el('b');
    head.textContent = `${mission.mission} · ${mission.years}`;
    item.appendChild(head);
    item.appendChild(el('span', { text: `${mission.status}. ${mission.result}` }));
    container.appendChild(item);
  });
}

// Интерактивная схема колец: горизонтальная полоса с сегментами по порядку колец.
export function renderRingsScheme(container, rings, summary) {
  if (!container || !Array.isArray(rings)) return;
  container.textContent = '';
  if (summary) {
    container.appendChild(el('p', { className: 'rings-summary', text: summary }));
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 800 90');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Схема основных колец Сатурна и щели Кассини');
  const gaps = new Set(['Щель Кассини']);
  const widths = { D: 84, C: 120, B: 156, 'Щель Кассини': 44, A: 156, F: 40 };
  let x = 24;
  rings.forEach((ring) => {
    const width = widths[ring.name] || 100;
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', '14');
    rect.setAttribute('width', String(width));
    rect.setAttribute('height', '34');
    rect.setAttribute('rx', '6');
    rect.setAttribute('class', gaps.has(ring.name) ? 'ring-gap' : 'ring-seg');
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', String(x + width / 2));
    text.setAttribute('y', '36');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('class', 'ring-label');
    text.textContent = ring.name;
    svg.append(rect, text);
    x += width + 10;
  });
  const buttons = el('div', { className: 'rings-legend', attrs: { role: 'group', 'aria-label': 'Кольца Сатурна' } });
  rings.forEach((ring) => {
    const button = el('button', { className: 'ring-chip', text: ring.name, attrs: { type: 'button' } });
    button.addEventListener('click', () => {
      container.querySelectorAll('.ring-details').forEach((node) => node.remove());
      const details = el('p', { className: 'ring-details' });
      details.appendChild(el('b', { text: `${ring.name} · ${ring.rangeKm} км от центра планеты` }));
      details.appendChild(el('span', { text: ` ${ring.kind}. ${ring.note}` }));
      container.appendChild(details);
    });
    buttons.appendChild(button);
  });
  container.append(svg, buttons);
}

export function renderContent(data) {
  renderFacts(document.querySelector('#factsGrid'), data.facts);
  renderTable(document.querySelector('#planetData'), data.planet);
  renderComparison(document.querySelector('#comparisonData'), data.comparison);
  renderMoons(document.querySelector('#moonGrid'), data.moons);
  renderInterior(document.querySelector('#interiorList'), data.interior);
  renderMissions(document.querySelector('#missionsTimeline'), data.missions);
  renderRingsScheme(document.querySelector('#ringsScheme'), data.rings, data.ringsSummary);
}

export function showDataError(message) {
  const feedback = document.querySelector('#quizFeedback');
  if (feedback) feedback.textContent = message;
  const table = document.querySelector('#planetData');
  if (table) table.textContent = '';
  const stat = document.querySelector('#dataStatus');
  if (stat) {
    stat.textContent = message;
    stat.hidden = false;
  }
}
