import { Ability } from '../types';

export interface RaceData {
  id: string;
  name: string;
  speed: number;
  size: 'Medium' | 'Small';
  abilityBonuses: Partial<Record<Ability, number>>;
  traits: string[];
  description: string;
}

export interface ClassData {
  id: string;
  name: string;
  hitDie: number;
  primaryAbility: Ability[];
  savingThrows: Ability[];
  proficiencies: string[];
  description: string;
}

export interface BackgroundData {
  id: string;
  name: string;
  skillProficiencies: string[]; // Khớp với logic mới
  description: string;
  feature: string;
}

// --- 1. FULL 9 CORE RACES (SRD) ---
export const RACES: RaceData[] = [
  {
    id: 'human',
    name: 'Human',
    speed: 30,
    size: 'Medium',
    abilityBonuses: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 },
    traits: ['Extra Language'],
    description: "Humans are the most adaptable and ambitious people among the common races. They have widely varying tastes, morals, and customs."
  },
  {
    id: 'elf',
    name: 'Elf',
    speed: 30,
    size: 'Medium',
    abilityBonuses: { dex: 2 },
    traits: ['Darkvision', 'Keen Senses', 'Fey Ancestry', 'Trance'],
    description: "Elves are a magical people of otherworldly grace, living in the world but not entirely part of it."
  },
  {
    id: 'dwarf',
    name: 'Dwarf',
    speed: 25,
    size: 'Medium',
    abilityBonuses: { con: 2 },
    traits: ['Darkvision', 'Dwarven Resilience', 'Stonecunning', 'Combat Training'],
    description: "Bold and hardy, dwarves are known as skilled warriors, miners, and workers of stone and metal."
  },
  {
    id: 'halfling',
    name: 'Halfling',
    speed: 25,
    size: 'Small',
    abilityBonuses: { dex: 2 },
    traits: ['Lucky', 'Brave', 'Halfling Nimbleness'],
    description: "The diminutive halflings survive in a world full of larger creatures by avoiding notice or, barring that, avoiding offense."
  },
  {
    id: 'dragonborn',
    name: 'Dragonborn',
    speed: 30,
    size: 'Medium',
    abilityBonuses: { str: 2, cha: 1 },
    traits: ['Draconic Ancestry', 'Breath Weapon', 'Damage Resistance'],
    description: "Dragonborn look very much like dragons standing erect in humanoid form, lacking wings or a tail."
  },
  {
    id: 'gnome',
    name: 'Gnome',
    speed: 25,
    size: 'Small',
    abilityBonuses: { int: 2 },
    traits: ['Darkvision', 'Gnome Cunning'],
    description: "A gnome’s energy and enthusiasm for living shines through every inch of his or her tiny body."
  },
  {
    id: 'half-elf',
    name: 'Half-Elf',
    speed: 30,
    size: 'Medium',
    abilityBonuses: { cha: 2, dex: 1, con: 1 }, // Default simplified template
    traits: ['Darkvision', 'Fey Ancestry', 'Skill Versatility'],
    description: "Half-elves combine what some say are the best qualities of their elf and human parents."
  },
  {
    id: 'half-orc',
    name: 'Half-Orc',
    speed: 30,
    size: 'Medium',
    abilityBonuses: { str: 2, con: 1 },
    traits: ['Darkvision', 'Menacing', 'Relentless Endurance', 'Savage Attacks'],
    description: "Half-orcs’ grayish pigmentation, sloping foreheads, jutting jaws, prominent teeth, and towering builds make their orcish heritage plain to see."
  },
  {
    id: 'tiefling',
    name: 'Tiefling',
    speed: 30,
    size: 'Medium',
    abilityBonuses: { cha: 2, int: 1 },
    traits: ['Darkvision', 'Hellish Resistance', 'Infernal Legacy'],
    description: "To be greeted with stares and whispers, to suffer violence and insult on the street, to see mistrust and fear in every eye: this is the lot of the tiefling."
  }
];

// --- 2. FULL 12 CORE CLASSES (SRD) ---
export const CLASSES: ClassData[] = [
  {
    id: 'barbarian',
    name: 'Barbarian',
    hitDie: 12,
    primaryAbility: ['str'],
    savingThrows: ['str', 'con'],
    proficiencies: ['Light/Medium Armor', 'Shields', 'Simple/Martial Weapons'],
    description: "A fierce warrior of primitive background who can enter a battle rage."
  },
  {
    id: 'bard',
    name: 'Bard',
    hitDie: 8,
    primaryAbility: ['cha'],
    savingThrows: ['dex', 'cha'],
    proficiencies: ['Light Armor', 'Simple Weapons', 'Hand Crossbows', 'Longswords', 'Rapiers', 'Shortswords', 'Musical Instruments'],
    description: "An inspiring magician whose power echoes the music of creation."
  },
  {
    id: 'cleric',
    name: 'Cleric',
    hitDie: 8,
    primaryAbility: ['wis'],
    savingThrows: ['wis', 'cha'],
    proficiencies: ['Light/Medium Armor', 'Shields', 'Simple Weapons'],
    description: "A priestly champion who wields divine magic in service of a higher power."
  },
  {
    id: 'druid',
    name: 'Druid',
    hitDie: 8,
    primaryAbility: ['wis'],
    savingThrows: ['int', 'wis'],
    proficiencies: ['Light/Medium Armor (Non-metal)', 'Shields (Non-metal)', 'Clubs', 'Daggers', 'Darts', 'Javelins', 'Maces', 'Quarterstaffs', 'Scimitars', 'Sickles', 'Slings', 'Spears'],
    description: "A priest of the Old Faith, wielding the powers of nature and adopting animal forms."
  },
  {
    id: 'fighter',
    name: 'Fighter',
    hitDie: 10,
    primaryAbility: ['str', 'dex'],
    savingThrows: ['str', 'con'],
    proficiencies: ['All Armor', 'Shields', 'Simple Weapons', 'Martial Weapons'],
    description: "A master of martial combat, skilled with a variety of weapons and armor."
  },
  {
    id: 'monk',
    name: 'Monk',
    hitDie: 8,
    primaryAbility: ['dex', 'wis'],
    savingThrows: ['str', 'dex'],
    proficiencies: ['Simple Weapons', 'Shortswords'],
    description: "A master of martial arts, harnessing the power of the body in pursuit of physical and spiritual perfection."
  },
  {
    id: 'paladin',
    name: 'Paladin',
    hitDie: 10,
    primaryAbility: ['str', 'cha'],
    savingThrows: ['wis', 'cha'],
    proficiencies: ['All Armor', 'Shields', 'Simple Weapons', 'Martial Weapons'],
    description: "A holy warrior bound to a sacred oath."
  },
  {
    id: 'ranger',
    name: 'Ranger',
    hitDie: 10,
    primaryAbility: ['dex', 'wis'],
    savingThrows: ['str', 'dex'],
    proficiencies: ['Light/Medium Armor', 'Shields', 'Simple Weapons', 'Martial Weapons'],
    description: "A warrior who uses martial prowess and nature magic to combat threats on the edges of civilization."
  },
  {
    id: 'rogue',
    name: 'Rogue',
    hitDie: 8,
    primaryAbility: ['dex'],
    savingThrows: ['dex', 'int'],
    proficiencies: ['Light Armor', 'Simple Weapons', 'Hand Crossbows', 'Longswords', 'Rapiers', 'Shortswords'],
    description: "A scoundrel who uses stealth and trickery to overcome obstacles and enemies."
  },
  {
    id: 'sorcerer',
    name: 'Sorcerer',
    hitDie: 6,
    primaryAbility: ['cha'],
    savingThrows: ['con', 'cha'],
    proficiencies: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light Crossbows'],
    description: "A spellcaster who draws on inherent magic from a gift or bloodline."
  },
  {
    id: 'warlock',
    name: 'Warlock',
    hitDie: 8,
    primaryAbility: ['cha'],
    savingThrows: ['wis', 'cha'],
    proficiencies: ['Light Armor', 'Simple Weapons'],
    description: "A wielder of magic that is derived from a bargain with an extraplanar entity."
  },
  {
    id: 'wizard',
    name: 'Wizard',
    hitDie: 6,
    primaryAbility: ['int'],
    savingThrows: ['int', 'wis'],
    proficiencies: ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light Crossbows'],
    description: "A scholarly magic-user capable of manipulating the structures of reality."
  }
];

// --- 3. COMMON BACKGROUNDS ---
export const BACKGROUNDS: BackgroundData[] = [
  {
    id: 'acolyte',
    name: 'Acolyte',
    skillProficiencies: ['insight', 'religion'],
    description: "You have spent your life in the service of a temple to a specific god or pantheon of gods.",
    feature: 'Shelter of the Faithful'
  },
  {
    id: 'criminal',
    name: 'Criminal',
    skillProficiencies: ['deception', 'stealth'],
    description: "You are an experienced criminal with a history of breaking the law.",
    feature: 'Criminal Contact'
  },
  {
    id: 'folk-hero',
    name: 'Folk Hero',
    skillProficiencies: ['animalHandling', 'survival'],
    description: "You come from a humble social rank, but you are destined for so much more.",
    feature: 'Rustic Hospitality'
  },
  {
    id: 'noble',
    name: 'Noble',
    skillProficiencies: ['history', 'persuasion'],
    description: "You understand wealth, power, and privilege. You carry a noble title.",
    feature: 'Position of Privilege'
  },
  {
    id: 'sage',
    name: 'Sage',
    skillProficiencies: ['arcana', 'history'],
    description: "You spent years learning the lore of the multiverse. You scoured manuscripts, studied scrolls, and listened to the greatest experts.",
    feature: 'Researcher'
  },
  {
    id: 'soldier',
    name: 'Soldier',
    skillProficiencies: ['athletics', 'intimidation'],
    description: "War has been your life for as long as you care to remember.",
    feature: 'Military Rank'
  }
];