import { Token, Ability } from '../types';
import { RACES, CLASSES, BACKGROUNDS } from '../data/dndContent';
import * as RPG from './rpgSystem';

export interface CharacterSelections {
    raceId: string;
    classId: string;
    backgroundId: string;
    name: string;
    assignedStats: Record<Ability, number>; 
}

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const generateCharacter = (
    selections: CharacterSelections, 
    baseTokenData: { id: string, assetId: string, x: number, y: number }
): Token => {
    // 1. Fetch Data & Safety Check
    const race = RACES.find(r => r.id === selections.raceId);
    const cls = CLASSES.find(c => c.id === selections.classId);
    const bg = BACKGROUNDS.find(b => b.id === selections.backgroundId);

    if (!race || !cls || !bg) {
        console.error("Missing Data:", { race, cls, bg });
        throw new Error("Character generation failed due to missing data.");
    }

    // 2. Calculate Stats
    const finalStats: Record<Ability, number> = { ...selections.assignedStats };
    
    if (race.abilityBonuses) {
        (Object.keys(race.abilityBonuses) as Ability[]).forEach(ability => {
            finalStats[ability] = (finalStats[ability] || 0) + (race.abilityBonuses[ability] || 0);
        });
    }
    
    const conMod = RPG.getMod(finalStats.con);
    const maxHP = Math.max(1, cls.hitDie + conMod);

    // 3. Setup Skills
    // Initialize with all false
    const skills: any = {
        acrobatics: false, animalHandling: false, arcana: false, athletics: false,
        deception: false, history: false, insight: false, intimidation: false,
        investigation: false, medicine: false, nature: false, perception: false,
        performance: false, persuasion: false, religion: false, sleightOfHand: false,
        stealth: false, survival: false,
    };

    // Apply Background Skills safely
    const bgSkills = (bg as any).skillBonuses || (bg as any).skillProficiencies || [];
    if (Array.isArray(bgSkills)) {
        bgSkills.forEach((skillKey: string) => {
            if (skills.hasOwnProperty(skillKey)) {
                skills[skillKey] = true;
            }
        });
    }

    // 4. Saving Throws
    const saves: Record<Ability, boolean> = { str: false, dex: false, con: false, int: false, wis: false, cha: false };
    if (Array.isArray(cls.savingThrows)) {
        cls.savingThrows.forEach(ability => {
            if (saves.hasOwnProperty(ability)) {
                saves[ability as Ability] = true;
            }
        });
    }

    // 5. Spellcasting Logic
    // Default to Int, but pick wisely based on class
    let spellAbility: Ability = 'int';
    const isCaster = cls.id === 'wizard' || cls.id === 'cleric' || cls.id === 'sorcerer' || cls.id === 'warlock' || cls.id === 'druid' || cls.id === 'bard';
    
    if (['cleric', 'druid', 'ranger'].includes(cls.id)) spellAbility = 'wis';
    else if (['wizard', 'fighter', 'rogue'].includes(cls.id)) spellAbility = 'int';
    else spellAbility = 'cha';

    const spellDC = 8 + 2 + RPG.getMod(finalStats[spellAbility]);
    const spellAtk = 2 + RPG.getMod(finalStats[spellAbility]);

    // 6. Construct Token (Matching types.ts Token interface strictly)
    return {
        ...baseTokenData,
        actorType: 'player',
        onBoard: true,
        name: selections.name || 'Unknown Hero',
        size: (race as any).size === 'Small' ? 0.8 : 1, 
        
        // Identity
        race: race.name,
        class: cls.name,
        background: bg.name,
        playerName: 'Player',
        level: 1,
        xp: { current: 0, max: 300 },
        alignment: 'Neutral',
        
        // Attributes
        stats: finalStats,
        proficiencyBonus: 2,
        inspiration: false,
        
        // Combat Stats
        hp: { current: maxHP, max: maxHP, temp: 0 },
        hitDice: { total: 1, current: 1, face: cls.hitDie },
        deathSaves: { successes: 0, failures: 0 },
        armorClass: 10 + RPG.getMod(finalStats.dex), // Unarmored defense
        initiative: RPG.getMod(finalStats.dex),
        speed: race.speed || 30,
        exhaustion: 0,
        
        // Proficiencies
        skills: skills,
        savingThrows: saves,
        
        // Magic (Root Level Properties)
        spellcastingAbility: spellAbility,
        spellSaveDC: spellDC,
        spellAttackMod: spellAtk,
        spellSlots: {
            1: { current: isCaster ? 2 : 0, max: isCaster ? 2 : 0 }
        },
        spells: [],

        // Inventory
        money: { cp: 0, sp: 0, ep: 0, gp: 10, pp: 0 },
        inventory: [],

        // Fluff
        traits: '',
        ideals: '',
        bonds: '',
        flaws: '',
        features: `Race: ${race.name}\n${(race.traits || []).join(', ')}\n\nClass: ${cls.name}\n${(cls.proficiencies || []).join(', ')}`,
        conditions: [],
        notes: `Background: ${bg.name}\n\n${(bg as any).feature || ''}`,
        
        // Monster Specifics (Defaults)
        creatureType: 'Humanoid',
        challengeRating: 0,
        xpValue: 0,
        sizeCategory: 'Medium',
        naturalArmor: 0,
        senses: 'Normal',
        languages: 'Common',
        monsterTraits: [],
        monsterActions: [],
        rewards: []
    };
};