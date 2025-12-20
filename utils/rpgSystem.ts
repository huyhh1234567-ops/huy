import { Token, Ability, Spell } from '../types';

export interface CombatAction {
  id: string;
  name: string;
  type: 'weapon' | 'spell' | 'feature';
  actionType: 'action' | 'bonus' | 'reaction';
  range: string;
  
  // The Math
  toHitBonus: number;
  damageDice: string;
  damageBonus: number;
  damageType: string;
  
  // For Spells
  saveDC?: number;
  saveAbility?: Ability;
  isSpell?: boolean;
  level?: number;
  school?: string;
}

export interface RollResult {
    total: number;
    details: string;
    isCrit: boolean;
    isCritFail: boolean;
}

// --- XP & LEVELING SYSTEM ---

export const XP_TABLE = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 
  85000, 100000, 120000, 140000, 165000, 190000, 225000, 265000, 305000, 355000
];

export const getLevelFromXP = (xp: number): number => {
    let level = 1;
    for (let i = 0; i < XP_TABLE.length; i++) {
        if (xp >= XP_TABLE[i]) {
            level = i + 1;
        } else {
            break;
        }
    }
    return Math.min(20, level);
};

export const calculateProficiency = (level: number): number => {
    return Math.ceil(level / 4) + 1;
};

// Returns a new Token object with updated stats based on XP gain
export const gainXP = (token: Token, amount: number): Token => {
    if (token.actorType === 'monster') return token; 

    const newCurrentXP = token.xp.current + amount;
    const newLevel = getLevelFromXP(newCurrentXP);
    const oldLevel = token.level;

    let newToken = { 
        ...token, 
        xp: { ...token.xp, current: newCurrentXP, max: XP_TABLE[newLevel] || 355000 } 
    };

    if (newLevel > oldLevel) {
        const levelsGained = newLevel - oldLevel;
        const conMod = getMod(token.stats.con);
        const hpPerLevel = Math.floor(token.hitDice.face / 2) + 1 + conMod;
        
        const totalHpGain = Math.max(1, hpPerLevel) * levelsGained;
        
        newToken.level = newLevel;
        newToken.proficiencyBonus = calculateProficiency(newLevel);
        newToken.hp = {
            ...newToken.hp,
            max: newToken.hp.max + totalHpGain,
            current: newToken.hp.current + totalHpGain
        };
    }

    return newToken;
};

// --- RANGE & DISTANCE ---

export const parseRange = (rangeStr: string): number => {
    const lower = rangeStr.toLowerCase();
    if (lower.includes('touch')) return 5;
    if (lower.includes('self')) return 0;
    
    // Extract first number found
    const match = lower.match(/(\d+)/);
    return match ? parseInt(match[0]) : 0;
};

// Old Center-to-Center (Deprecated for Combat, kept for simple utility)
export const getDistance = (t1: {x: number, y: number}, t2: {x: number, y: number}): number => {
    const dx = Math.abs(t1.x - t2.x);
    const dy = Math.abs(t1.y - t2.y);
    return Math.max(dx, dy) * 5;
};

// Smart Edge-to-Edge Distance
export const getEdgeDistance = (
    t1: {x: number, y: number, size: number}, 
    t2: {x: number, y: number, size: number}
): number => {
    // 1. Calculate Center coordinates in grid units
    const c1 = { x: t1.x + t1.size/2, y: t1.y + t1.size/2 };
    const c2 = { x: t2.x + t2.size/2, y: t2.y + t2.size/2 };

    // 2. Calculate Center-to-Center distance (Chebyshev for grid movement)
    const dx = Math.abs(c1.x - c2.x);
    const dy = Math.abs(c1.y - c2.y);
    const centerDist = Math.max(dx, dy) * 5; // Convert to feet

    // 3. Subtract radii to get edge-to-edge
    // Radius in feet = (sizeInCells * 5) / 2
    const r1 = (t1.size * 5) / 2;
    const r2 = (t2.size * 5) / 2;

    const edgeDist = centerDist - (r1 + r2);
    
    return Math.max(0, edgeDist);
};

// 1. MODIFIERS
export const getMod = (score: number): number => Math.floor((score - 10) / 2);

// 2. HELPER: Format bonus (+5, -1)
export const formatBonus = (n: number) => n >= 0 ? `+${n}` : `${n}`;

// 3. PARSE & ROLL
export const parseAndRoll = (formula: string): RollResult => {
    const clean = formula.toLowerCase().replace(/\s/g, '');
    if (!clean.includes('d')) {
        const val = parseInt(clean) || 0;
        return { total: val, details: `${val}`, isCrit: false, isCritFail: false };
    }

    const parts = clean.split('+');
    let total = 0;
    let detailsArr: string[] = [];
    let isCrit = false;
    let isCritFail = false;

    parts.forEach((part, index) => {
        if (part.includes('d')) {
            const [countStr, sidesStr] = part.split('d');
            const count = parseInt(countStr) || 1;
            const sides = parseInt(sidesStr) || 20;
            let subTotal = 0;
            let rolls = [];

            for (let i = 0; i < count; i++) {
                const r = Math.floor(Math.random() * sides) + 1;
                subTotal += r;
                rolls.push(r);
                if (index === 0 && i === 0 && sides === 20) {
                    if (r === 20) isCrit = true;
                    if (r === 1) isCritFail = true;
                }
            }
            total += subTotal;
            detailsArr.push(`${count}d${sides}(${rolls.join(',')})`);
        } else {
            const mod = parseInt(part);
            if (!isNaN(mod)) {
                total += mod;
                detailsArr.push(`${mod}`);
            }
        }
    });

    return { total, details: detailsArr.join(' + '), isCrit, isCritFail };
};

// 4. CANTRIP SCALING
const scaleCantripDamage = (diceStr: string, level: number): string => {
    if (!diceStr.includes('d')) return diceStr;
    let multiplier = 1;
    if (level >= 17) multiplier = 4;
    else if (level >= 11) multiplier = 3;
    else if (level >= 5) multiplier = 2;

    const [count, face] = diceStr.split('d');
    const baseCount = parseInt(count) || 1;
    return `${baseCount * multiplier}d${face}`;
};

// 5. COMBAT ACTION GENERATOR
export const getCombatActions = (char: Token): CombatAction[] => {
    const actions: CombatAction[] = [];
    
    // --- MONSTER ACTIONS ---
    if (char.actorType === 'monster') {
        char.monsterActions.forEach(act => {
             // Parse simple string like "1d6 + 2"
             // If damage is just string, we assume physical
             
             let dmgDice = '0';
             let dmgBonus = 0;
             if (act.hitDamage) {
                 const [d, b] = act.hitDamage.split('+');
                 dmgDice = d.trim();
                 dmgBonus = parseInt(b) || 0;
             }

             actions.push({
                 id: act.id,
                 name: act.name,
                 type: 'feature',
                 actionType: 'action',
                 range: act.reach ? `${act.reach} ft` : (act.type === 'ranged' ? '60 ft' : '5 ft'),
                 toHitBonus: act.toHit || 0,
                 damageDice: dmgDice,
                 damageBonus: dmgBonus,
                 damageType: act.damageType || 'physical'
             });
        });
        return actions;
    }

    // --- PLAYER ACTIONS ---
    const stats = char.stats;
    const pb = calculateProficiency(char.level); 

    const strMod = getMod(stats.str);
    const dexMod = getMod(stats.dex);
    
    const spellMod = getMod(stats[char.spellcastingAbility] || 10);
    const spellAtk = spellMod + pb;
    const spellDC = 8 + spellMod + pb;

    // Unarmed
    actions.push({
        id: 'unarmed',
        name: 'Unarmed Strike',
        type: 'weapon',
        actionType: 'action',
        range: '5 ft',
        toHitBonus: strMod + pb,
        damageDice: '1',
        damageBonus: strMod,
        damageType: 'bludgeoning'
    });

    // Inventory Weapons
    char.inventory.filter(i => i.isEquipped && i.type === 'weapon').forEach(wep => {
        const props = wep.stats?.properties || [];
        const range = wep.stats?.range;
        const damage = wep.stats?.damage;
        const damageType = wep.stats?.damageType;

        const isFinesse = props.some(p => p.toLowerCase() === 'finesse');
        const isRanged = props.some(p => p.toLowerCase() === 'ranged') || (range && range.includes('/')); 
        
        let modUsed = strMod;
        if (isRanged) modUsed = dexMod;
        else if (isFinesse) modUsed = Math.max(strMod, dexMod);

        actions.push({
            id: wep.id,
            name: wep.name,
            type: 'weapon',
            actionType: 'action',
            range: range || '5 ft',
            toHitBonus: modUsed + pb,
            damageDice: damage || '1d4',
            damageBonus: modUsed,
            damageType: damageType || 'physical'
        });
    });

    // Spells
    if (char.spells && char.spells.length > 0) {
        char.spells.forEach(spell => {
            const slots = char.spellSlots[spell.level];
            const finalDamage = (spell.level === 0 && spell.scaling && spell.damage) 
                ? scaleCantripDamage(spell.damage, char.level) 
                : (spell.damage || '');

            actions.push({
                id: spell.id,
                name: spell.name + (spell.level > 0 ? ` (${slots?.current}/${slots?.max})` : ''),
                type: 'spell',
                actionType: 'action',
                range: spell.range,
                toHitBonus: spell.attackType === 'melee' || spell.attackType === 'ranged' ? spellAtk : 0,
                damageDice: finalDamage,
                damageBonus: 0, 
                damageType: spell.damageType || 'magic',
                saveDC: spell.saveAttr ? spellDC : undefined,
                saveAbility: spell.saveAttr,
                isSpell: true,
                level: spell.level,
                school: spell.school
            });
        });
    }

    return actions;
};