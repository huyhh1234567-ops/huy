import { Token, InventoryItem } from '../types';

export interface CombatAction {
    id: string;
    name: string;
    toHitLabel: string; // "+5"
    damageLabel: string; // "1d8+3"
    damageType: string;
    range: string;
    // Internal Data for execution
    toHitBonus: number;
    damageDice: string;
    damageBonus: number;
}

export interface RollResult {
    total: number;
    details: string; // "1d20(14) + 5"
    rawDie: number;
    isCrit: boolean;
    isCritFail: boolean;
}

// 1. MODIFIERS
export const getMod = (score: number): number => Math.floor((score - 10) / 2);

// 2. DICE ROLLER
export const parseAndRoll = (formula: string): RollResult => {
    // Simple parser for "1d20+5" or "2d6+3"
    // Note: detailed regex parsing allows for complex strings, but we'll stick to basic XdY+Z for reliability
    
    // Normalize
    const clean = formula.toLowerCase().replace(/\s/g, '');
    
    // Check for static number
    if (!clean.includes('d')) {
        const val = parseInt(clean) || 0;
        return { total: val, details: `${val}`, rawDie: val, isCrit: false, isCritFail: false };
    }

    const parts = clean.split('+');
    let total = 0;
    let detailsArr: string[] = [];
    let mainDieRoll = 0;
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
                
                // Track crits for the first die of the first part (usually the d20 to hit)
                if (index === 0 && i === 0 && sides === 20) {
                    mainDieRoll = r;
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

    return {
        total,
        details: detailsArr.join(' + '),
        rawDie: mainDieRoll,
        isCrit,
        isCritFail
    };
};

// 3. ACTION GENERATOR
export const getCombatActions = (char: Token): CombatAction[] => {
    const actions: CombatAction[] = [];
    const stats = char.stats;
    const prof = char.proficiencyBonus;

    const strMod = getMod(stats.str);
    const dexMod = getMod(stats.dex);

    // 1. Unarmed Strike (Always available)
    actions.push({
        id: 'unarmed',
        name: 'Unarmed Strike',
        toHitLabel: formatBonus(strMod + prof),
        damageLabel: `1 + ${strMod}`,
        damageType: 'bludgeoning',
        range: '5ft',
        toHitBonus: strMod + prof,
        damageDice: '0d0', // Special handling
        damageBonus: 1 + strMod
    });

    // 2. Inventory Weapons
    char.inventory.filter(i => i.isEquipped && i.type === 'weapon').forEach(wep => {
        const props = wep.stats?.properties || [];
        const range = wep.stats?.range;
        const damage = wep.stats?.damage;
        const damageType = wep.stats?.damageType;

        const isFinesse = props.some(p => p.toLowerCase() === 'finesse');
        const isRanged = props.some(p => p.toLowerCase() === 'ranged') || !!range;
        const isProficient = true; // Assume proficiency for simplicity in this VTT version

        // Determine Stat
        let modUsed = strMod;
        if (isRanged) modUsed = dexMod;
        else if (isFinesse) modUsed = Math.max(strMod, dexMod);

        const atkBonus = modUsed + (isProficient ? prof : 0);
        const dmgBonus = modUsed;

        actions.push({
            id: wep.id,
            name: wep.name,
            toHitLabel: formatBonus(atkBonus),
            damageLabel: `${damage || '1d4'}${formatBonus(dmgBonus)}`,
            damageType: damageType || 'physical',
            range: range || '5ft',
            toHitBonus: atkBonus,
            damageDice: damage || '1d4',
            damageBonus: dmgBonus
        });
    });

    return actions;
};

const formatBonus = (n: number) => n >= 0 ? `+${n}` : `${n}`;