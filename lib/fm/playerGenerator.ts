import { Player } from './types';
import { TRAITS_DATA, PLAY_STYLES, PERSONALITY_TRAITS } from './traitsData';
import { calculateMarketValue } from './valuation';
import { hasConflict } from './traitConflicts';

const POS_MAP = { GK: 'kaleci', DEF: 'defans', MID: 'orta_saha', FWD: 'forvet' } as const;

export const generatePlayer = (position: 'GK' | 'DEF' | 'MID' | 'FWD', forcedRating?: number, randomFn: () => number = Math.random): Player => {
  const names = ['Ahmet', 'Mehmet', 'Can', 'Demir', 'Emre', 'Burak', 'Ozan', 'Arda', 'Kerem', 'Kaan', 'Mert', 'Yiğit', 'Onur', 'Deniz', 'Selim', 'Okan'];
  const surnames = ['Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Güneş', 'Aksoy', 'Özcan', 'Tekin'];
  
  const name = names[Math.floor(randomFn() * names.length)] + ' ' + surnames[Math.floor(randomFn() * surnames.length)];
  const age = 17 + Math.floor(randomFn() * 18);
  const baseRating = forcedRating || (60 + Math.floor(randomFn() * 25));
  
  const posKey = POS_MAP[position];
  const posTraits = TRAITS_DATA[posKey];
  const posStyles = PLAY_STYLES[posKey];

  // Logic: 1-3 Positive Traits (Reduced default count for balance)
  const traitsToPick = randomFn() > 0.9 ? 3 : (randomFn() > 0.6 ? 2 : 1);
  const selectedTraits: string[] = [];
  const traitLevels: Record<string, any> = {};
  
  const shuffledPosTraits = [...posTraits.pozitif].sort(() => 0.5 - randomFn());
  for (let i = 0; i < shuffledPosTraits.length; i++) {
    if (selectedTraits.length >= traitsToPick) break;
    
    const trait = shuffledPosTraits[i];
    // No conflicts within positive traits (unlikely but good to check)
    const conflictFound = selectedTraits.some(t => hasConflict(t, trait.name));
    if (!conflictFound) {
      selectedTraits.push(trait.name);
      traitLevels[trait.name] = trait.level;
    }
  }

  // Logic: 0-2 Negative Traits (Increased chance and variety)
  const negTraits: string[] = [];
  const negRoll = randomFn();
  if (negRoll > 0.4 && posTraits?.negatif && posTraits.negatif.length > 0) {
    const shuffledNeg = [...posTraits.negatif].sort(() => 0.5 - randomFn());
    for (let i = 0; i < shuffledNeg.length; i++) {
      if (negTraits.length >= (negRoll > 0.8 ? 2 : 1)) break;
      
      const trait = shuffledNeg[i];
      // Check conflict with positive traits
      const conflictWithPos = selectedTraits.some(t => hasConflict(t, trait.name));
      // Check conflict within neg traits
      const conflictWithNeg = negTraits.some(t => hasConflict(t, trait.name));
      
      if (!conflictWithPos && !conflictWithNeg) {
        negTraits.push(trait.name);
      }
    }
  }

  // New Personality System - Balanced with more negatives
  const personalityTraits: string[] = [];
  
  // Helper to pick from a category pool with conflict checking
  const pickFromPool = (pool: any[], currentList: string[], allOtherTraits: string[]) => {
    if (!pool || pool.length === 0) return null;
    const shuffled = [...pool].sort(() => 0.5 - randomFn());
    for (const item of shuffled) {
      const hasAnyConflict = [...currentList, ...allOtherTraits].some(t => hasConflict(t, item.name));
      if (!hasAnyConflict) return item.name;
    }
    return null;
  };
  
  const allCurrentTraits = () => [...selectedTraits, ...negTraits, ...personalityTraits];

  // 1 Main Character (Mixed)
  const mainCats = ['karakter', 'takim', 'kariyer', 'mental'] as const;
  const pickedCat = mainCats[Math.floor(randomFn() * mainCats.length)];
  const isNegMain = randomFn() < 0.35;
  const catPool = isNegMain 
    ? ((PERSONALITY_TRAITS as any)[pickedCat]?.negatif || (PERSONALITY_TRAITS as any)[pickedCat]?.pozitif) 
    : ((PERSONALITY_TRAITS as any)[pickedCat]?.pozitif || (PERSONALITY_TRAITS as any)[pickedCat]?.negatif);
  
  const mainTrait = pickFromPool(catPool, personalityTraits, [...selectedTraits, ...negTraits]);
  if (mainTrait) personalityTraits.push(mainTrait);

  // 1 Side Character (Mixed)
  const sideCats = mainCats.filter(c => c !== pickedCat);
  const pickedSideCat = sideCats[Math.floor(randomFn() * sideCats.length)];
  const isNegSide = randomFn() < 0.25;
  const sidePool = isNegSide 
    ? ((PERSONALITY_TRAITS as any)[pickedSideCat]?.negatif || (PERSONALITY_TRAITS as any)[pickedSideCat]?.pozitif) 
    : ((PERSONALITY_TRAITS as any)[pickedSideCat]?.pozitif || (PERSONALITY_TRAITS as any)[pickedSideCat]?.negatif);
  
  const sideTrait = pickFromPool(sidePool, personalityTraits, [...selectedTraits, ...negTraits]);
  if (sideTrait) personalityTraits.push(sideTrait);

  // Rarely 1 Negative Character (15% chance)
  if (randomFn() < 0.15) {
    const negCat = mainCats[Math.floor(randomFn() * mainCats.length)];
    const negPool = (PERSONALITY_TRAITS as any)[negCat]?.negatif;
    const extraNeg = pickFromPool(negPool, personalityTraits, [...selectedTraits, ...negTraits]);
    if (extraNeg) personalityTraits.push(extraNeg);
  }

  // Final Trait Conflict Cleansing (Post-trait selection, Pre-attribute generation)
  // Ensure "Ofsayta düşer" is only given if the player is generally lower rated or lacks specific traits
  if (negTraits.includes("Ofsayta düşer")) {
    if (baseRating > 75 || selectedTraits.includes("Ofsayt ustası") || selectedTraits.includes("Oyun görüşü yüksek")) {
       const idx = negTraits.indexOf("Ofsayta düşer");
       negTraits.splice(idx, 1);
    }
  }

  // 5% chance for a Rare (Nadir) trait
  if (randomFn() < 0.05) {
    const rarePool = PERSONALITY_TRAITS.nadir;
    const rareTrait = pickFromPool(rarePool, personalityTraits, [...selectedTraits, ...negTraits]);
    if (rareTrait && personalityTraits.length > 1) {
      // Replace the side trait (index 1) with the rare one
      personalityTraits[1] = rareTrait;
    } else if (rareTrait) {
      personalityTraits.push(rareTrait);
    }
  }

  // Logic: 1 PlayStyle
  let playStyle = '';
  const shuffledStyles = [...posStyles].sort(() => 0.5 - randomFn());
  for (const style of shuffledStyles) {
    const hasAnyConflict = [...selectedTraits, ...negTraits, ...personalityTraits].some(t => hasConflict(t, style.name));
    if (!hasAnyConflict) {
      playStyle = style.name;
      break;
    }
  }
  // Fallback to first if all conflict (shouldn't happen with current data)
  if (!playStyle) playStyle = posStyles[0].name;

  // Trait Levels with constraints: Max 1 MOR, Max 1 ALTIN per player
  // Actually, traits in TRAITS_DATA already have levels. We just need to make sure we don't pick too many high level ones
  // or adjust them during generation if needed.
  // The user says: "maksimum 1 mor, maksimum 1 turuncu olsun".
  let morPicked = 0;
  let altınPicked = 0;
  const restrictedTraits: string[] = [];
  const restrictedLevels: Record<string, any> = {};

  // Re-pick if needed or just downgrade
  selectedTraits.forEach((tName, idx) => {
    let level = traitLevels[tName];
    if (level === 'MOR') {
      if (morPicked >= 1) level = 'ALTIN';
      else morPicked++;
    }
    if (level === 'ALTIN') {
      if (altınPicked >= 1) level = 'LACIVERT';
      else altınPicked++;
    }
    restrictedTraits.push(tName);
    restrictedLevels[tName] = level;
  });

  const potential = Math.min(99, baseRating + Math.floor(randomFn() * 15));
  const hidden_potential = Math.min(99, potential + Math.floor(randomFn() * 10));

  // Attribute Generation Helper
  const genVal = (base: number, variance: number, bonus: number = 0) => {
    return Math.min(99, Math.max(5, base + Math.floor(randomFn() * variance) + bonus));
  };

  const isGK = position === 'GK';
  const isDEF = position === 'DEF';
  const isMID = position === 'MID';
  const isFWD = position === 'FWD';

  // Technical
  const finishing = genVal(isFWD ? baseRating : baseRating - 30, 15, isFWD ? 5 : 0);
  const dribbling = genVal(isFWD || isMID ? baseRating : baseRating - 20, 15);
  const firstTouch = genVal(isMID || isFWD ? baseRating : baseRating - 15, 10);
  const crossing = genVal(isMID ? baseRating : baseRating - 25, 15);
  const marking = genVal(isDEF ? baseRating : baseRating - 40, 15, isDEF ? 5 : 0);
  const tackling = genVal(isDEF ? baseRating : baseRating - 35, 15, isDEF ? 5 : 0);
  const technique = genVal(isMID || isFWD ? baseRating : baseRating - 15, 10);
  const longShots = genVal(isFWD || isMID ? baseRating : baseRating - 15, 10);
  const offTheBall = genVal(isFWD || isMID ? baseRating : baseRating - 10, 10);
  const passingVal = genVal(isMID ? baseRating : baseRating - 10, 10, isMID ? 5 : 0);
  const headingVal = genVal(isDEF || isFWD ? baseRating : baseRating - 15, 15);

  // Mental
  const determination = genVal(baseRating - 10, 25);
  const aggression = genVal(isDEF ? 50 : 30, 40);
  const bravery = genVal(isDEF || isGK ? 50 : 30, 40);
  const workRate = genVal(40, 50);
  const decisions = genVal(baseRating - 10, 20);
  const concentration = genVal(baseRating - 10, 20);
  const leadership = genVal(10, 80);
  const anticipation = genVal(baseRating - 10, 20);
  const flair = genVal(isFWD || isMID ? 40 : 10, 50);
  const positioning = genVal(isDEF || isGK ? baseRating : 30, 50);
  const composure = genVal(baseRating - 10, 20);
  const teamwork = genVal(40, 50);
  const visionVal = genVal(isMID ? baseRating : 30, 50);

  // Physical
  const acceleration = genVal(isFWD || isMID ? baseRating : baseRating - 10, 15);
  const speedVal = genVal(isFWD ? baseRating : baseRating - 10, 15);
  const agility = genVal(isFWD || isMID ? baseRating : baseRating - 15, 15);
  const balance = genVal(baseRating - 10, 20);
  const strength = genVal(isDEF || isGK ? baseRating : baseRating - 10, 15);
  const staminaVal = genVal(60, 39);

  // User Request: Vision, Determination, Acceleration good players cannot fall into offside
  // If these are high, we MUST ensure "Ofsayta düşer" is NOT in negTraits
  // High is defined as > 75 for elite players
  const isEliteOffsideAware = (visionVal > 75 && determination > 75 && acceleration > 75);
  if (isEliteOffsideAware) {
    const idx = negTraits.indexOf("Ofsayta düşer");
    if (idx !== -1) negTraits.splice(idx, 1);
    
    // Potentially upgrade or add awareness for forwards
    if (isFWD && !selectedTraits.includes("Ofsayt ustası") && selectedTraits.length < 3) {
      selectedTraits.push("Ofsayt ustası");
      restrictedLevels["Ofsayt ustası"] = "LACIVERT";
    }
  }

  const jumping = genVal(isDEF || isGK || isFWD ? baseRating : baseRating - 20, 20);
  
  const preferredFoot = randomFn() > 0.8 ? 'Left' : 'Right';
  const rightFoot = preferredFoot === 'Right' ? 100 : genVal(20, 60);
  const leftFoot = preferredFoot === 'Left' ? 100 : genVal(20, 60);

  // Stats for backward compatibility and general usage
  const stats = {
    Klc: isGK ? baseRating + Math.floor(randomFn() * 10) + 5 : 5 + Math.floor(randomFn() * 15),
    Tk: tackling,
    Pas: passingVal,
    Sut: finishing,
    Kfa: headingVal,
    Hiz: speedVal,
    Guc: strength,
    Alg: anticipation,
    Top: dribbling,
  };

  // Ensure traits align with strengths
  selectedTraits.forEach((tName) => {
    if (tName.includes('Bitirici') || tName.includes('Gol')) stats.Sut += 5;
    if (tName.includes('Refleks') || tName.includes('Güvenli')) stats.Klc += 5;
    if (tName.includes('Kale gibi') || tName.includes('Top kapma')) stats.Tk += 5;
    if (tName.includes('Oyun kurucu') || tName.includes('Pas')) stats.Pas += 5;
  });

  // Partial player object for valuation
  const partialPlayer: any = {
    rating: baseRating,
    age,
    potential,
    traitLevels: restrictedLevels
  };

  const marketValue = calculateMarketValue(partialPlayer);

  return {
    id: Math.random().toString(36).substr(2, 9),
    name,
    position,
    rating: baseRating,
    age,
    height: isGK ? 185 + Math.floor(randomFn() * 15) : 170 + Math.floor(randomFn() * 30),
    weight: 65 + Math.floor(randomFn() * 25),
    potential,
    hidden_potential,
    market_value: marketValue,
    salary: Math.floor(baseRating * 950),
    nation: 'Turkey',
    preferred_foot: preferredFoot as any,
    defending: stats.Tk,
    passing: stats.Pas,
    shooting: stats.Sut,
    speed: stats.Hiz,
    power: stats.Guc,
    goalkeeping: Math.min(99, Math.max(5, stats.Klc)),
    cond: 75 + Math.floor(randomFn() * 22), 
    form: 40 + Math.floor(randomFn() * 50),
    morale: 50 + Math.floor(randomFn() * 40),
    confidence: 40 + Math.floor(randomFn() * 50),
    traits: restrictedTraits,
    negTraits,
    personalityTraits,
    playStyle,
    traitLevels: restrictedLevels,
    styleLevels: { [playStyle]: 1 },
    match_ratings: [],
    scouted: false,
    
    // Detailed Technical
    finishing,
    dribbling,
    firstTouch,
    crossing,
    marking,
    tackling,
    technique,
    longShots,
    offTheBall,
    heading: headingVal,
    passing: passingVal, // overwrite standard passing

    // Detailed Mental
    determination,
    aggression,
    bravery,
    workRate,
    decisions,
    concentration,
    leadership,
    anticipation,
    flair,
    positioning,
    composure,
    teamwork,
    vision: visionVal,

    // Detailed Physical
    acceleration,
    speed: speedVal, // overwrite standard speed
    agility,
    balance,
    strength, // overwrite standard strength
    stamina: staminaVal,
    jumping,
    leftFoot,
    rightFoot,
    
    // Compatibility stats
    Klt: baseRating,
    Klc: Math.min(99, Math.max(5, stats.Klc)),
    Tk: tackling,
    Pas: passingVal,
    Sut: finishing,
    Kfa: headingVal,
    Hız: speedVal,
    Güç: strength,
    Alg: anticipation,
    Top: dribbling,
    Kon: 100,
  };
};

export const generateStarterPlayer = generatePlayer;

export const aiTeamNames = [
  // Tier 1 - Elite
  'Kartal Gücü', 'Aslan United', 'Kanarya City', 'Fırtına FC', 'Boğaz Spor', 'Yıldızlar Birliği', 
  'Anadolu Kartalı', 'Sahil Belediye', 'İç Anadolu FC', 'Akdeniz Spor', 'Ege United', 'Marmara Gücü', 
  'Zirve Spor', 'Güneşli City', 'Mavi Liman', 'Altınordu Yıldız', 'Demir Spor', 'Kuzey Gücü',
  // Tier 2 - Challenger
  'Körfez City', 'Yeşil Vadi', 'Çınar Spor', 'Gümüş Ok', 'Yıldırım United', 'Fırtına 1923',
  'Başkent Akademi', 'Ovada City', 'Dağ United', 'Liman Spor', 'Sanayi Gücü', 'Demir Bilek',
  'Altın Patiler', 'Gölge Spor', 'Işık City', 'Gece United', 'Toprak FC', 'Rüzgar Spor',
  // Tier 3 - Professional
  'Buzul United', 'Lav Spor', 'Kutup City', 'Kumral FC', 'Çöl United', 'Vaha Spor',
  'Derin Su City', 'Zeytin Spor', 'Üzüm United', 'Pamuk FC', 'İpek City', 'Keten Spor',
  'Dantel United', 'Nakış Spor', 'Boya City', 'Fırça FC', 'Tuval United', 'Sergi Spor',
  // Tier 4 - Amateur/Local
  'Yaz United', 'Kış Spor', 'Bahar City', 'Güz FC', 'Mevsim United', 'Zaman Spor',
  'Saat City', 'Dakika FC', 'Saniye United', 'An Spor', 'Rüya City', 'Gerçek FC',
  'Hayal United', 'Umut Spor', 'Barış City', 'Sevgi FC', 'Dost United', 'Kardeş Spor'
];

export const generateEliteWonderkid = (): Player => {
  const positions: ('GK' | 'DEF' | 'MID' | 'FWD')[] = ['GK', 'DEF', 'MID', 'FWD'];
  const pos = positions[Math.floor(Math.random() * positions.length)];
  
  // High starting rating (75-82) and elite potential (92-99)
  const rating = 75 + Math.floor(Math.random() * 8);
  const player = generateStarterPlayer(pos, rating);
  
  return {
    ...player,
    age: 16 + Math.floor(Math.random() * 2), // 16-17 years old
    hidden_potential: 92 + Math.floor(Math.random() * 8),
    morale: 100,
    fitness: 100,
    personalityTraits: [...(player.personalityTraits || []), 'Gelecek vaat eden', 'Elit Wonderkid'],
    is_legend: false,
    price: rating * 1000 * 2.5 // Approximate
  } as Player;
};
