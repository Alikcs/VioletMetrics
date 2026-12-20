// Демонстрационные данные из задания. Показатели без разбивки по месяцам
// относятся к наблюдаемому периоду целиком.
export const data = {
  year: 2026,
  months: [
    { name: 'Июнь', compare: 'июню', warm: 92, hot: 9 },
    { name: 'Июль', compare: 'июлю', warm: 127, hot: 14 },
    { name: 'Август', compare: 'августу', warm: 176, hot: 18 },
  ],
  workDaysPerWeek: 7,
  peaks: {
    liveContacts: 420,
    maxContacts: 690,
    maxHot: 86,
    eveningShare: 64,
    eveningFrom: '18:30',
    eveningTo: '22:30',
    durationDays: 2,
  },
  team: {
    headcount: 12,
    averagePerShift: 9.2,
    dailyCallAttempts: 96,
    dailyMessages: 118,
    phoneMinutes: 128,
    activityHours: 6.2,
    medianFirstContactMinutes: 8 * 60 + 40,
    response15Minutes: 6,
    response3WorkingHours: 34,
    automatedFirstReply: 65,
  },
  funnel: {
    stageLabels: [
      'Поступили обращения',
      'Начали диалог',
      'Оформили заказ или внесли деньги',
      'Полностью оплатили за 14 дней',
    ],
    warm: {
      label: 'Тёплые контакты',
      genitive: 'тёплых контактов',
      counts: [100, 64, 18, 7],
    },
    hot: {
      label: 'Горячие заявки',
      genitive: 'горячих заявок',
      counts: [100, 82, 61, 43],
    },
  },
  staffing: {
    requiredDailyHours: 48,
    usefulHoursPerManager: 7,
    baseShiftsPerWeek: 5,
    alternateShiftsPerWeek: 6,
    reserve: 0.2, // Авторское допущение для планирования.
    sliderMin: 1,
    sliderMax: 20,
  },
};
