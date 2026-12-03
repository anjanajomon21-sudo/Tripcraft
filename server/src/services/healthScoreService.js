export function computeTripHealth({ trip, itineraries = [], places = [], expenses = [], routes = [] }) {
  const daysCount = trip.daysCount || itineraries.length || 1;
  const totalEstimatedStopCost = places.reduce((sum, p) => sum + (p.estimatedCost || 0), 0);
  const totalLoggedExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const effectiveSpend = totalLoggedExpenses > 0 ? totalLoggedExpenses : totalEstimatedStopCost;

  // 1. Budget Balance
  const budgetRatio = trip.budget > 0 ? effectiveSpend / trip.budget : 1;
  let budgetBalance = 96;
  if (budgetRatio > 1.2) budgetBalance = 52;
  else if (budgetRatio > 1.0) budgetBalance = 72;
  else if (budgetRatio > 0.88) budgetBalance = 86;

  // 2. Route Efficiency (km per day & backtracking savings)
  const validRoutes = routes.filter((r) => typeof r.totalDistanceKm === 'number');
  const avgDailyKm =
    validRoutes.length > 0
      ? validRoutes.reduce((sum, r) => sum + r.totalDistanceKm, 0) / validRoutes.length
      : 38;
  let routeEfficiency = 94;
  if (avgDailyKm > 120) routeEfficiency = 64;
  else if (avgDailyKm > 85) routeEfficiency = 78;

  // 3. Travel Time (road drive duration per day)
  const avgDriveMin =
    validRoutes.length > 0
      ? validRoutes.reduce((sum, r) => sum + (r.totalDurationMinutes || 0), 0) / validRoutes.length
      : 65;
  let travelTime = 95;
  if (avgDriveMin > 180) travelTime = 58;
  else if (avgDriveMin > 130) travelTime = 76;
  else if (avgDriveMin > 95) travelTime = 88;

  // 4. Activity Distribution (balance of stops across days)
  const countsByDay = Array.from({ length: daysCount }, (_, i) =>
    places.filter((p) => p.dayNumber === i + 1).length
  );
  const avgStops = places.length / daysCount;
  const maxDiff =
    countsByDay.length > 0 ? Math.max(...countsByDay) - Math.min(...countsByDay) : 0;
  let activityDistribution = 95;
  if (avgStops < 2) activityDistribution = 70;
  else if (avgStops > 6) activityDistribution = 68;
  else if (maxDiff >= 3) activityDistribution = 76;
  else if (maxDiff === 2) activityDistribution = 86;

  // 5. Schedule Conflicts (weather rain vs outdoor stops, or daily total time > 10h)
  let conflictCount = 0;
  for (let d = 1; d <= daysCount; d++) {
    const itin = itineraries.find((it) => it.dayNumber === d);
    const dayPlaces = places.filter((p) => p.dayNumber === d);
    const dayRoute = routes.find((r) => r.dayNumber === d);

    const rainy = (itin?.weatherAlert?.precipitationProb || 0) >= 55;
    if (rainy && dayPlaces.some((p) => !p.isIndoorAlternative)) {
      conflictCount += 1;
    }

    const visitMinutes = dayPlaces.reduce((s, p) => s + (p.visitDurationMinutes || 75), 0);
    const totalDayMinutes = visitMinutes + (dayRoute?.totalDurationMinutes || 0);
    if (totalDayMinutes > 600) {
      conflictCount += 1;
    }
  }
  const scheduleConflicts = Math.max(55, 98 - conflictCount * 14);

  const score = Math.round(
    (budgetBalance + routeEfficiency + travelTime + activityDistribution + scheduleConflicts) / 5
  );

  const notes = [];
  if (budgetBalance >= 85) notes.push('Budget balance is comfortably within target.');
  else notes.push('Projected or logged expenses are near/over budget — check affordable swaps.');

  if (routeEfficiency >= 85 && travelTime >= 85) {
    notes.push('Road routes and travel times are well-contained.');
  } else {
    notes.push('High daily travel distance/time detected — run Route Optimizer.');
  }

  if (activityDistribution >= 85) {
    notes.push('Activities are evenly balanced across trip days.');
  } else {
    notes.push('Activity density varies across days — consider rebalancing stops.');
  }

  if (conflictCount > 0) {
    notes.push(`${conflictCount} weather or schedule conflict(s) detected — use Dynamic Replan.`);
  }

  return {
    score,
    breakdown: {
      budgetBalance: Math.round(budgetBalance),
      routeEfficiency: Math.round(routeEfficiency),
      travelTime: Math.round(travelTime),
      activityDistribution: Math.round(activityDistribution),
      scheduleConflicts: Math.round(scheduleConflicts),
    },
    notes,
  };
}
