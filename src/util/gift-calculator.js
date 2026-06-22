const COINS_PER_DOLLAR = 142.86;
const CREATOR_CUT = 0.5;

export function diamondsToUsd(diamonds) {
  return diamonds / COINS_PER_DOLLAR;
}

export function creatorEarnings(diamonds) {
  return diamondsToUsd(diamonds) * CREATOR_CUT;
}

export function formatUsd(amount) {
  return `$${amount.toFixed(2)}`;
}
