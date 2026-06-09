// ============================================================
// Pure finance/date helpers (no DB, easy to test & reuse).
// Interest model (per business decision): FLAT monthly interest.
//   monthlyInterest = principal * (rate% / 100)
// A "cycle" is 30 days. Paying interest pushes due_date +30 days.
// ============================================================

const CYCLE_DAYS = 30;

// Round money to 2 decimals and return a Number.
function money(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

// One month's interest for a given principal + monthly rate %.
function monthlyInterest(principal, ratePercentage) {
  return money(Number(principal) * (Number(ratePercentage) / 100));
}

// Interest for an arbitrary term, prorated from the MONTHLY rate by days.
//   interest = principal * (rate% / 100) * (days / 30)
// So a 7-day term charges ~1/4 of the monthly interest, a 30-day term the full
// amount, a 45-day term 1.5x, etc. This lets the shop set any term length.
function termInterest(principal, ratePercentage, days) {
  return money(Number(principal) * (Number(ratePercentage) / 100) * (Number(days) / CYCLE_DAYS));
}

// Add N days to a date and return a 'YYYY-MM-DD' string.
function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Add one 30-day cycle to a date -> 'YYYY-MM-DD'.
function nextDueDate(fromDate) {
  return addDays(fromDate, CYCLE_DAYS);
}

// Today as 'YYYY-MM-DD'.
function today() {
  return new Date().toISOString().slice(0, 10);
}

// Whole days `b - a` (both 'YYYY-MM-DD' or Date). Negative if b < a.
function daysBetween(a, b) {
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

module.exports = {
  CYCLE_DAYS,
  money,
  monthlyInterest,
  termInterest,
  addDays,
  nextDueDate,
  today,
  daysBetween,
};
