import { data } from './data.js';

export function monthlyChange(current, previous) {
  return previous == null ? null : ((current - previous) / previous) * 100;
}

export function funnelConversion(counts) {
  return (counts.at(-1) / counts[0]) * 100;
}

export function staffingPlan() {
  const {
    requiredDailyHours,
    usefulHoursPerManager,
    baseShiftsPerWeek,
    alternateShiftsPerWeek,
    reserve,
  } = data.staffing;
  const minPerShift = Math.ceil(requiredDailyHours / usefulHoursPerManager);
  const baseHeadcount = Math.ceil(
    (minPerShift * data.workDaysPerWeek) / baseShiftsPerWeek,
  );
  const alternateHeadcount = Math.ceil(
    (minPerShift * data.workDaysPerWeek) / alternateShiftsPerWeek,
  );
  const recommendedHeadcount = Math.ceil(baseHeadcount * (1 + reserve));
  return {
    minPerShift,
    baseHeadcount,
    alternateHeadcount,
    recommendedHeadcount,
  };
}

export function calculateStaffing(managerCount) {
  const { requiredDailyHours, usefulHoursPerManager } = data.staffing;
  const { minPerShift } = staffingPlan();
  const teamHours = managerCount * usefulHoursPerManager;
  const loadPerManager = requiredDailyHours / managerCount;
  const utilization = (requiredDailyHours / teamHours) * 100;
  const difference = teamHours - requiredDailyHours;
  let status = 'Баланс';
  let state = 'warning';
  if (managerCount < minPerShift) {
    status = 'Дефицит';
    state = 'danger';
  } else if (managerCount > minPerShift) {
    status = 'Резерв';
    state = 'success';
  }
  return { teamHours, loadPerManager, utilization, difference, status, state };
}
