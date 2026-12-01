// ============================================================
// TARIFFE - modifica questi quattro valori in euro e ripubblica.
// La tariffa per 2 persone e' complessiva, NON per persona.
// ============================================================
export const TARIFFE = Object.freeze({
  euroPerKm: 1,
  quotaFissa: 10,
  unaPersona: 20,
  duePersone: 35,
});

// Usata sia nel browser sia nei test. Importi arrotondati al centesimo.
export function calculatePrice(km, people, hours, minutes, rates) {
  if (!Number.isFinite(km) || km < 0 || ![1, 2].includes(people) ||
      !Number.isSafeInteger(hours) || hours < 0 ||
      !Number.isSafeInteger(minutes) || minutes < 0 || minutes > 59) {
    throw new Error('Dati non validi.');
  }
  const hourlyRate = people === 1 ? rates.unaPersona : rates.duePersone;
  const time = hours + minutes / 60;
  const total = Math.round((km * rates.euroPerKm + rates.quotaFissa + time * hourlyRate) * 100 + 1e-8) / 100;
  if (!Number.isFinite(total) || total > Number.MAX_SAFE_INTEGER / 100) throw new Error('Importo troppo elevato.');
  return { total, hourlyRate };
}

