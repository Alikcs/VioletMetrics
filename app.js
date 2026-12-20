import { data } from './data.js';
import {
  calculateStaffing,
  funnelConversion,
  monthlyChange,
  staffingPlan,
} from './analytics.js';

const $ = (id) => document.getElementById(id);
const format = (value, digits = 0) =>
  new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(
    value,
  );
const icon = (name) =>
  `<svg class="icon" aria-hidden="true"><use href="./assets/icons.svg#${name}"/></svg>`;
const setText = (id, value) => {
  $(id).textContent = value;
};
const setHTML = (id, value) => {
  $(id).innerHTML = value;
};
const percent = (value, digits = 0) => `${format(value, digits)}%`;

function duration(minutes, withMarkup = false) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  const unit = (text) =>
    withMarkup ? `<span class="value-unit">${text}</span>` : text;
  return `${hours}&nbsp;${unit('ч')} ${remainder}&nbsp;${unit('мин')}`;
}

function setProgress(element, value) {
  const width = Math.max(0, Math.min(100, value));
  element.firstElementChild.style.width = `${width}%`;
  element.setAttribute('aria-valuenow', width.toFixed(1));
  element.setAttribute('aria-valuetext', percent(value, 1));
}

function setupMonthlyChart() {
  const { months, year } = data;
  // График строится на трёх известных средних значениях, без дневной интерполяции.
  const interval = 50;
  const maximum =
    Math.ceil(
      Math.max(...months.flatMap(({ warm, hot }) => [warm, hot])) / interval,
    ) * interval;
  const ticks = Array.from(
    { length: maximum / interval + 1 },
    (_, index) => index * interval,
  );
  setHTML(
    'month-switch',
    months
      .map(
        (month, index) =>
          `<button type="button" data-month="${index}" aria-pressed="false">${month.name} ${year}</button>`,
      )
      .join(''),
  );
  setHTML(
    'monthly-chart',
    `
    <div class="chart-axis" aria-hidden="true">${ticks.map((tick) => `<span style="--position:${(tick / maximum) * 100}">${tick}</span>`).join('')}</div>
    <div class="chart-plot">
      ${ticks.map((tick) => `<i class="chart-line" style="--position:${(tick / maximum) * 100}" aria-hidden="true"></i>`).join('')}
      ${months
        .map(
          (month, index) => `
        <button type="button" class="chart-group" data-month="${index}" aria-pressed="false" aria-label="${month.name} ${year}: ${month.warm} тёплых контактов, ${month.hot} горячих заявок в среднем за день. Выбрать период">
          <span class="chart-bar warm" style="--bar-height:${(month.warm / maximum) * 100}"><span>${month.warm}</span></span>
          <span class="chart-bar hot" style="--bar-height:${(month.hot / maximum) * 100}"><span>${month.hot}</span></span>
          <span class="chart-month">${month.name}</span>
          <span class="chart-tooltip" aria-hidden="true">
            <strong>${month.name} ${year}</strong>
            <span><i class="tooltip-swatch warm"></i>Тёплые <b>${month.warm}</b></span>
            <span><i class="tooltip-swatch hot"></i>Горячие <b>${month.hot}</b></span>
          </span>
        </button>`,
        )
        .join('')}
    </div>`,
  );

  function renderMonth(index) {
    const month = months[index];
    const previous = months[index - 1];
    setText('kpi-warm', format(month.warm));
    setText('kpi-hot', format(month.hot));
    for (const key of ['warm', 'hot']) {
      const change = monthlyChange(month[key], previous?.[key]);
      if (change === null) {
        setHTML(
          `${key}-change`,
          `<span class="tiny-dot purple-dot"></span>Нет данных за май`,
        );
      } else {
        const sign = change >= 0 ? '+' : '−';
        const direction = change >= 0 ? 'arrow-up-right' : 'arrow-down-right';
        setHTML(
          `${key}-change`,
          `<span class="change-pill${change < 0 ? ' negative' : ''}">${icon(direction)}${sign}${percent(Math.abs(change), 1)}</span><span>к ${previous.compare}</span>`,
        );
      }
    }
    document.querySelectorAll('[data-month]').forEach((button) => {
      button.setAttribute(
        'aria-pressed',
        Number(button.dataset.month) === index,
      );
    });
    setText(
      'month-announcement',
      `${month.name} ${year}. Тёплые контакты ${month.warm}, горячие заявки ${month.hot}.`,
    );
  }

  for (const button of document.querySelectorAll('[data-month]')) {
    button.addEventListener('click', (event) => {
      renderMonth(Number(button.dataset.month));
      if (
        button.classList.contains('chart-group') &&
        event.pointerType === 'touch'
      ) {
        document
          .querySelectorAll('[data-tip-open]')
          .forEach((item) => item.removeAttribute('data-tip-open'));
        button.setAttribute('data-tip-open', '');
      }
    });
  }
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('.chart-group')) {
      document
        .querySelectorAll('[data-tip-open]')
        .forEach((item) => item.removeAttribute('data-tip-open'));
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      document
        .querySelectorAll('[data-tip-open]')
        .forEach((item) => item.removeAttribute('data-tip-open'));
    }
  });
  renderMonth(months.length - 1);
}

function renderOperationalMetrics() {
  const { peaks, team, workDaysPerWeek } = data;
  const eveningTime = `${peaks.eveningFrom} до ${peaks.eveningTo}`;
  setText('kpi-evening', percent(peaks.eveningShare));
  setText('kpi-evening-time', `С ${eveningTime}`);
  setHTML('kpi-response', duration(team.medianFirstContactMinutes, true));
  setText('peak-live', format(peaks.liveContacts));
  setText('peak-max', format(peaks.maxContacts));
  setText('peak-hot', format(peaks.maxHot));
  setText('peak-evening', percent(peaks.eveningShare));
  setText(
    'peak-evening-time',
    `Контакты с ${peaks.eveningFrom} до ${peaks.eveningTo}`,
  );
  setProgress($('evening-progress'), peaks.eveningShare);
  setText('work-days', `${workDaysPerWeek} дней в неделю`);
  setText('peak-duration', `Обычно пик — ${peaks.durationDays} дня`);
  setHTML('response-median', duration(team.medianFirstContactMinutes));

  const activityMetrics = [
    { value: team.headcount, label: 'Менеджеров в штате', icon: 'users-round' },
    {
      value: team.averagePerShift,
      label: 'Менеджера в смене в среднем',
      digits: 1,
      icon: 'calendar-days',
    },
    {
      value: team.dailyCallAttempts,
      label: 'Попыток звонка в день',
      icon: 'phone',
    },
    {
      value: team.dailyMessages,
      label: 'Сообщений в день',
      icon: 'message-square',
    },
    {
      value: team.phoneMinutes,
      unit: 'мин',
      label: 'Телефонной активности',
      icon: 'headset',
    },
    {
      value: team.activityHours,
      unit: 'ч',
      label: 'Зафиксированной активности',
      digits: 1,
      icon: 'activity',
    },
  ];
  setHTML(
    'activity-grid',
    activityMetrics
      .map(
        (metric) => `
    <div class="activity-item">
      <span class="metric-icon">${icon(metric.icon)}</span>
      <div><strong>${format(metric.value, metric.digits)}${metric.unit ? ` <small>${metric.unit}</small>` : ''}</strong><p>${metric.label}</p></div>
    </div>`,
      )
      .join(''),
  );

  const responseMetrics = [
    {
      label: 'Ответ за 15 минут',
      value: team.response15Minutes,
      className: 'risk',
    },
    {
      label: 'Ответ за 3 рабочих часа',
      value: team.response3WorkingHours,
      className: 'caution',
    },
    {
      label: 'Входящие сообщения: сначала только автоматика',
      value: team.automatedFirstReply,
      className: 'automation',
    },
  ];
  setHTML(
    'response-bars',
    responseMetrics
      .map(
        ({ label, value, className }) => `
    <div class="response-row ${className}">
      <div class="bar-label"><span>${label}</span><strong>${percent(value)}</strong></div>
      <div class="progress-track" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><span style="width:${value}%"></span></div>
    </div>`,
      )
      .join(''),
  );
}

function setupFunnel() {
  const { funnel } = data;
  const types = ['warm', 'hot'];
  const colors = ['#C6B4F7', '#AD92F1', '#9371ED', '#7950E8'];
  setHTML(
    'funnel-switch',
    types
      .map(
        (type) =>
          `<button type="button" data-funnel="${type}" aria-pressed="false">${funnel[type].label}</button>`,
      )
      .join(''),
  );
  setHTML(
    'funnel-stages',
    funnel.stageLabels
      .map(
        (label, index) => `
    <div class="funnel-stage">
      <div class="funnel-stage-info">
        <div class="funnel-stage-label"><span class="index">${index + 1}</span>${label}</div>
        <div class="funnel-track" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100"><div class="funnel-fill" style="--fill:${colors[index]}"></div></div>
      </div>
      <strong class="funnel-count"></strong>
    </div>`,
      )
      .join(''),
  );

  let selectedType;

  function renderFunnel(type) {
    if (selectedType === type) return;
    const animate =
      selectedType != null &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    selectedType = type;
    const { counts, genitive } = funnel[type];
    const total = counts[0];
    const conversion = funnelConversion(counts);
    document.querySelectorAll('[data-funnel]').forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.funnel === type);
    });
    document.querySelectorAll('.funnel-stage').forEach((stage, index) => {
      const value = counts[index];
      setProgress(stage.querySelector('.funnel-track'), (value / total) * 100);
      stage.querySelector('.funnel-count').textContent = format(value);
    });
    setText('conversion-value', percent(conversion, 1));
    setText(
      'conversion-description',
      `${format(counts.at(-1))} из ${format(total)} ${genitive} полностью оплатили обучение.`,
    );
    if (animate) {
      document
        .querySelectorAll(
          '.funnel-count, #conversion-value, #conversion-description',
        )
        .forEach((value) => {
          value.getAnimations().forEach((animation) => animation.cancel());
          value.animate(
            [
              { opacity: 0.5, transform: 'translateY(3px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 180, easing: 'ease-out' },
          );
        });
    }
  }
  for (const button of document.querySelectorAll('[data-funnel]')) {
    button.addEventListener('click', () => renderFunnel(button.dataset.funnel));
  }
  renderFunnel('warm');
}

function setupStaffing() {
  const { staffing, workDaysPerWeek } = data;
  const {
    requiredDailyHours,
    usefulHoursPerManager,
    baseShiftsPerWeek,
    alternateShiftsPerWeek,
    reserve,
    sliderMin,
    sliderMax,
  } = staffing;
  const plan = staffingPlan();
  const reservePercent = percent(reserve * 100);
  const slider = $('staff-slider');
  slider.min = sliderMin;
  slider.max = sliderMax;
  slider.value = plan.minPerShift;
  setText('range-min', sliderMin);
  setText('range-max', sliderMax);
  setText('staff-required', `Требуется ${format(requiredDailyHours)} ч в день`);
  setHTML(
    'staff-inputs',
    `${icon('info')}<span>На отдел требуется <strong>${requiredDailyHours} ч в день</strong>, один менеджер обеспечивает <strong>${usefulHoursPerManager} ч</strong>. Отдел работает ${workDaysPerWeek} дней в неделю.</span>`,
  );
  setText(
    'staff-plan-basis',
    `Минимальная смена: ${plan.minPerShift} менеджеров (${requiredDailyHours} / ${usefulHoursPerManager} с округлением вверх).`,
  );
  const scenarios = [
    {
      label: `Базовый штат · ${baseShiftsPerWeek}/2`,
      value: plan.baseHeadcount,
      detail: `${baseShiftsPerWeek} смен в неделю`,
      formula: `⌈${plan.minPerShift} × ${workDaysPerWeek} / ${baseShiftsPerWeek}⌉ = ${plan.baseHeadcount}`,
    },
    {
      label: `${alternateShiftsPerWeek} смен в неделю`,
      value: plan.alternateHeadcount,
      detail: 'Альтернативный сценарий',
      formula: `⌈${plan.minPerShift} × ${workDaysPerWeek} / ${alternateShiftsPerWeek}⌉ = ${plan.alternateHeadcount}`,
    },
    {
      label: `С резервом ${reservePercent}`,
      value: plan.recommendedHeadcount,
      detail: `График ${baseShiftsPerWeek}/2`,
      formula: `⌈${plan.baseHeadcount} × ${format(1 + reserve, 2)}⌉ = ${plan.recommendedHeadcount}`,
      recommended: true,
    },
  ];
  setHTML(
    'staff-plan-grid',
    scenarios
      .map(
        (scenario) => `
    <div class="plan-item${scenario.recommended ? ' recommended' : ''}">
      <span>${scenario.label}</span><strong>${scenario.value} <small>сотрудников</small></strong><p>${scenario.detail}</p><p class="formula">${scenario.formula}</p>
    </div>`,
      )
      .join(''),
  );
  setHTML(
    'reserve-note',
    `${icon('info')}<span>Резерв ${reservePercent} — авторское допущение для планирования. Покрытие максимальных пиков требует отдельной проверки на пилоте.</span>`,
  );

  function renderStaffing() {
    const managerCount = Number(slider.value);
    const result = calculateStaffing(managerCount);
    const title =
      managerCount === 1
        ? 'менеджер'
        : managerCount >= 2 && managerCount <= 4
          ? 'менеджера'
          : 'менеджеров';
    setHTML('staff-count', `${managerCount} <small>${title}</small>`);
    slider.style.setProperty(
      '--range-fill',
      `${((managerCount - sliderMin) / (sliderMax - sliderMin)) * 100}%`,
    );
    slider.setAttribute('aria-valuetext', `${managerCount} ${title} в смене`);
    const status = $('staff-status');
    const statusIcon = {
      danger: 'clock-3',
      warning: 'circle-dot',
      success: 'circle-check',
    }[result.state];
    status.className = `status-pill ${result.state}`;
    status.innerHTML = `${icon(statusIcon)}${result.status}`;
    setHTML('staff-hours', `${format(result.teamHours)} <small>ч</small>`);
    setHTML(
      'staff-load',
      `${format(result.loadPerManager, 2)} <small>ч</small>`,
    );
    setText('staff-utilization', percent(result.utilization, 1));
    const progress = $('utilization-progress');
    progress.dataset.state = result.state;
    setProgress(progress, result.utilization);
    const surplus = result.difference >= 0;
    $('staff-difference-tile').dataset.state = surplus ? 'success' : 'danger';
    setText(
      'staff-difference-label',
      surplus ? 'Запас рабочих часов' : 'Дефицит рабочих часов',
    );
    setHTML(
      'staff-difference',
      `${surplus ? '+' : '−'}${format(Math.abs(result.difference))} <small>ч</small>`,
    );
  }
  slider.addEventListener('input', renderStaffing);
  renderStaffing();

  setText('decision-base', plan.baseHeadcount);
  setText('decision-reserve', plan.recommendedHeadcount);
  setText('decision-reserve-label', `С резервом ${reservePercent}`);
  setText(
    'decision-copy',
    `Рекомендуем поэтапно перейти на собственный отдел с базовым штатом из ${plan.baseHeadcount} сотрудников и расширением до ${plan.recommendedHeadcount} с учётом резерва. На пилоте усилите вечерние смены, ускорьте обработку горячих заявок и контролируйте время первого ответа, сохраняя поддержку подрядчика в пиковые периоды. Финансовую целесообразность оцените после пилота по фактическим затратам и результатам.`,
  );
}

function setupNavigation() {
  const sections = [...document.querySelectorAll('main > .section')];
  const links = [...document.querySelectorAll('[data-nav]')];
  const toggle = document.querySelector('.mobile-nav-toggle');
  const mobileNav = $('mobile-nav');
  const topbar = document.querySelector('.topbar');
  let scheduled = false;

  function setMenu(isOpen) {
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute(
      'aria-label',
      isOpen ? 'Закрыть меню разделов' : 'Открыть меню разделов',
    );
    mobileNav.hidden = !isOpen;
  }
  toggle.addEventListener('click', () => setMenu(mobileNav.hidden));
  mobileNav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!topbar.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !mobileNav.hidden) {
      setMenu(false);
      toggle.focus();
    }
  });
  const compactLayout = window.matchMedia('(max-width: 970px)');
  compactLayout.addEventListener('change', () => setMenu(false));

  function updateActiveSection() {
    scheduled = false;
    const threshold = topbar.offsetHeight + 44;
    let active = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= threshold) active = section;
    }
    const atBottom =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 4;
    if (atBottom) active = sections.at(-1);
    for (const link of links) {
      if (link.dataset.nav === active.id)
        link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    const activeLink = links.find((link) => link.dataset.nav === active.id);
    setText('current-section', activeLink.textContent.trim());
  }
  function scheduleUpdate() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateActiveSection);
    }
  }
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  updateActiveSection();
}

// Decorative icons do not need a separate accessible name.
for (const element of document.querySelectorAll('svg.icon'))
  element.setAttribute('aria-hidden', 'true');
setupMonthlyChart();
renderOperationalMetrics();
setupFunnel();
setupStaffing();
setupNavigation();
