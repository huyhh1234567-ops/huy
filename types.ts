
export type AssetType = 'image' | 'audio';
export type AudioCategory = 'music' | 'ambience' | 'sfx';
export type ImageCategory = 'map' | 'token' | 'object' | 'item-icon';

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  category?: AudioCategory | ImageCategory; 
  url: string; // Blob URL
}

// Updated Weather Types
export type WeatherType = 'none' | 'rain' | 'snow' | 'ash' | 'fog' | 'sunny' | 'wind' | 'storm' | 'leaves';

export interface GridConfig {
  size: number;
  opacity: number;
  color: string;
  showCoordinates: boolean;
}

export interface AudioChannel {
  id: 'music' | 'ambience' | 'sfx';
  assetId: string | null;
  volume: number;
  playing: boolean;
}

// --- D&D 5E DATA STRUCTURE ---

export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
export type ActorType = 'player' | 'monster' | 'interactive';
export type ItemType = 'weapon' | 'armor' | 'item' | 'consumable' | 'loot';

export interface InventoryItem {
    id: string;
    name: string;
    imageSrc?: string; // URL/Blob of the icon
    type: ItemType;
    qty: number;
    description: string; // Notes/Lore
    isEquipped: boolean; 

    // Conditional Stats
    stats?: {
        // Weapon
        damage?: string; // "1d8"
        damageType?: string; // "slashing"
        properties?: string[]; // "Finesse"
        range?: string;
        magicBonus?: number;

        // Armor
        acBase?: number;
        category?: 'Light' | 'Medium' | 'Heavy' | 'Shield';
        stealthDisadvantage?: boolean;
        dexBonusCap?: number | null;

        // Consumable
        diceFormula?: string; // "2d4+2"
        effectType?: 'heal' | 'buff' | 'utility';
    };
}

// Alias for cleaner usage in components
export type Item = InventoryItem;

export interface Spell {
  id: string;
  name: string;
  level: number; // 0 = Cantrip, 1-9 = Leveled
  school: string;
  castingTime: string;
  range: string;
  components: string; // "V, S, M"
  duration: string;
  description: string;
  damage?: string; // e.g., "1d10"
  damageType?: string; // "fire"
  saveAttr?: Ability; // e.g., "dex"
  attackType?: 'melee' | 'ranged' | 'save' | 'utility' | 'heal';
  scaling?: boolean; // If true, Cantrips scale with character level
  prepared?: boolean;
}

export interface MonsterAction {
    id: string;
    name: string; 
    type: 'melee'|'ranged'|'ability'; 
    desc: string; 
    toHit?: number; 
    reach?: number; 
    hitDamage?: string; // "1d6 + 2"
    damageType?: string;
}

export interface MonsterTrait {
    name: string;
    description: string;
}

export interface Token {
  id: string;
  assetId: string;
  actorType: ActorType; 
  
  // Visibility State
  onBoard: boolean;

  // Visual / Board Position
  x: number; 
  y: number; 
  size: number; 

  // HEADER
  name: string;
  
  // Player Specifics
  race: string;
  class: string; 
  background: string;
  playerName: string;
  level: number; 
  xp: { current: number; max: number };
  deathSaves: { successes: number; failures: number; };

  // Monster Specifics (MM 2024)
  creatureType: string; // "Undead", "Humanoid"
  challengeRating: number;
  xpValue: number;
  sizeCategory: 'Tiny'|'Small'|'Medium'|'Large'|'Huge'|'Gargantuan';
  naturalArmor: number;
  senses: string;
  languages: string;
  
  monsterTraits: MonsterTrait[];
  monsterActions: MonsterAction[];

  // Interactive Object Specifics
  noticeTitle?: string;
  noticeContent?: string;
  rewards: InventoryItem[]; // Changed from single item to array
  isRewardClaimed?: boolean;

  alignment: string;

  // SHARED ATTRIBUTES
  stats: Record<Ability, number>;

  // PROFICIENCIES & SPELLS
  proficiencyBonus: number; 
  inspiration: boolean;
  
  // Magic System
  spellcastingAbility: Ability; 
  spellSaveDC: number; 
  spellAttackMod: number; 
  spellSlots: {
    [key: number]: { current: number; max: number }; 
  };
  spells: Spell[]; 

  // SAVING THROWS 
  savingThrows: Record<Ability, boolean>;

  // SKILLS 
  skills: {
    acrobatics: boolean; animalHandling: boolean; arcana: boolean; athletics: boolean;
    deception: boolean; history: boolean; insight: boolean; intimidation: boolean;
    investigation: boolean; medicine: boolean; nature: boolean; perception: boolean;
    performance: boolean; persuasion: boolean; religion: boolean; sleightOfHand: boolean;
    stealth: boolean; survival: boolean;
  };

  // VITALS
  armorClass: number;
  initiative: number;
  speed: number;
  hp: {
    current: number;
    max: number;
    temp: number;
  };
  hitDice: {
    total: number;
    current: number;
    face: number; 
  };
  exhaustion: number;

  // INVENTORY & EQUIPMENT
  money: { cp: number; sp: number; ep: number; gp: number; pp: number; };
  inventory: InventoryItem[];

  // FLUFF
  traits: string;
  ideals: string;
  bonds: string;
  flaws: string;
  features: string; 
  conditions: string[];
  notes: string;
}

// --- SCENE MANAGEMENT ---

export interface ScenePackage {
  id: string;
  name: string;
  timestamp: number;
  
  // Environment
  mapAssetId: string | null;
  gridConfig: GridConfig;
  weather: { type: WeatherType, intensity: number };
  
  // Entities (NO Players)
  entities: Token[]; 
}

// --- COMBAT DICE TRAY ---

export interface CombatSession {
    id: string;
    sourceId: string;
    targetId: string;
    actionName: string;
    
    // Attack Phase
    attackRoll: {
        total: number;
        base: number;
        mod: number;
        isCrit: boolean;
        isCritFail: boolean;
    };
    targetAC: number;
    
    // Damage Phase
    damageRoll: {
        total: number;
        formula: string;
        type: string;
    } | null;

    // State
    phase: 'init-attack' | 'rolling-attack' | 'result-attack' | 'rolling-damage' | 'result-damage' | 'complete';
    minimized: boolean;
}
