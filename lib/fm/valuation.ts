import { Player } from './types';

export function formatCurrency(val: number): string {
  if (val >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(1)}M €`;
  }
  if (val >= 1_000) {
    return `${(val / 1_000).toFixed(0)}K €`;
  }
  return `${val} €`;
}

export function calculateMarketValue(player: Player): number {
  // FM-style valuation logic
  // Base value increases exponentially with rating
  const baseValue = 50000;
  const ratingFactor = Math.pow(1.11, player.rating - 40); // Exponential growth after 40 rating
  
  let value = baseValue * ratingFactor;
  
  // Age Impact: High value for youth (17-23), peak Value (24-27), rapid decline after 30
  if (player.age < 21) value *= 1.8;
  else if (player.age < 24) value *= 1.4;
  else if (player.age < 28) value *= 1.1;
  else if (player.age > 33) value *= 0.3;
  else if (player.age > 30) value *= 0.6;
  
  // Potential Impact: Young players with high potential are worth much more
  if (player.potential > player.rating && player.age < 23) {
    const potentialGap = player.potential - player.rating;
    value *= (1 + (potentialGap * 0.08));
  }
  
  // Trait Premium
  if (player.traitLevels) {
    Object.values(player.traitLevels).forEach(lvl => {
      if (lvl === 'MOR') value *= 1.4;
      if (lvl === 'ALTIN') value *= 1.25;
      if (lvl === 'LACIVERT') value *= 1.1;
    });
  }

  // Ensure minimum value (150K) and round
  return Math.round(Math.max(150000, value));
}

export function getTransferCorridor(value: number): { min: number, max: number } {
  return {
    min: Math.round(value * 0.8),
    max: Math.round(value * 1.5)
  };
}
