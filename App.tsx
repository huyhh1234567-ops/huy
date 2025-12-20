
import React, { useState, useEffect, useRef } from 'react';
import { ResourceDock } from './components/ResourceDock';
import { Stage, InteractionMode } from './components/Stage';
import { RightSidebar } from './components/RightSidebar';
import { DiceRoller } from './components/DiceRoller';
import { CombatManager } from './components/CombatManager';
import { CharacterSheet } from './components/CharacterSheet';
import { MonsterSheet } from './components/MonsterSheet';
import { InteractiveModal } from './components/InteractiveModal';
import { DiceTrayModal } from './components/DiceTrayModal';
import { CharacterCreatorModal } from './components/CharacterCreatorModal'; 
import { Asset, Token, GridConfig, AudioChannel, WeatherType, InventoryItem, CombatSession } from './types';
import { Save, Download, Upload, Trash2, HardDrive, EyeOff, Eye } from 'lucide-react';
import { usePersistence } from './hooks/usePersistence';
import { useSceneManager } from './hooks/useSceneManager';
import * as DB from './utils/storage';
import * as RPG from './utils/rpgSystem';

const DEFAULT_GRID: GridConfig = { size: 50, opacity: 0.3, color: '#ffffff', showCoordinates: true };
const DEFAULT_CHANNELS: AudioChannel[] = [
    { id: 'music', assetId: null, volume: 0.5, playing: false },
    { id: 'ambience', assetId: null, volume: 0.4, playing: false },
    { id: 'sfx', assetId: null, volume: 0.8, playing: false },
];

interface FloatingText {
    id: string;
    x: number;
    y: number;
    text: string;
    color: string;
}

export default function App() {
  // --- STATE ---
  const [assets, setAssets] = useState<Asset[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [mapAssetId, setMapAssetId] = useState<string | null>(null);
  const [gridConfig, setGridConfig] = useState<GridConfig>(DEFAULT_GRID);
  const [weather, setWeather] = useState<{type: WeatherType, intensity: number}>({ type: 'none', intensity: 50 });
  const [darkness, setDarkness] = useState(0); 
  const [audioChannels, setAudioChannels] = useState<AudioChannel[]>(DEFAULT_CHANNELS);
  const [partyInventory, setPartyInventory] = useState<InventoryItem[]>([]);
  
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [centerSignalId, setCenterSignalId] = useState<string | null>(null); 
  const [combatList, setCombatList] = useState<string[]>([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [showCharSheet, setShowCharSheet] = useState(false);
  const [showSystemMenu, setShowSystemMenu] = useState(false);
  
  // GLOBAL INTERACTION MODE
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('IDLE');

  // MOVEMENT & COMBAT LOGIC
  const [movementHistory, setMovementHistory] = useState<Record<string, number>>({});

  // FOG OF WAR STATE
  const [fogEnabled, setFogEnabled] = useState(false);
  const [fogEditMode, setFogEditMode] = useState(false);
  const [fogTool, setFogTool] = useState<'reveal' | 'hide'>('reveal');
  const [fogBrushSize, setFogBrushSize] = useState(3);

  // COMBAT & EFFECTS STATE
  const [targetingAction, setTargetingAction] = useState<RPG.CombatAction | null>(null);
  const [hoveredRange, setHoveredRange] = useState<number | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  
  const [combatSession, setCombatSession] = useState<CombatSession | null>(null);
  
  // DROP & CREATION STATE
  const [pendingDrop, setPendingDrop] = useState<{assetId: string, x: number, y: number, category: string} | null>(null);
  const [showCharacterCreator, setShowCharacterCreator] = useState(false);
  const [interactiveModalTokenId, setInteractiveModalTokenId] = useState<string | null>(null);

  const importInputRef = useRef<HTMLInputElement>(null);

  const { status, exportCampaign, importCampaign, resetCampaign } = usePersistence(
      { assets, tokens, gridConfig, weather, audioChannels, mapAssetId },
      { setAssets, setTokens, setGridConfig, setWeather, setAudioChannels, setMapAssetId }
  );

  const { scenes, saveSnapshot, activateScene, deleteScene, loading: sceneLoading } = useSceneManager({
      tokens, gridConfig, mapAssetId, weather,
      setTokens, setGridConfig, setMapAssetId, setWeather
  });

  // --- HOTKEYS ---
  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) return;

          if (e.key === 'Delete' || e.key === 'Backspace') {
              if (selectedTokenId) {
                  // Default delete on map is now "Unload"
                  handleUnloadToken(selectedTokenId);
              }
          }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTokenId, tokens]); 

  // --- ACTIONS ---
  const handleTokenUpdate = (updatedToken: Token) => {
      setTokens(prev => prev.map(t => t.id === updatedToken.id ? updatedToken : t));
  };

  const handleUnloadToken = (id: string) => {
      // Soft Delete: Remove from board, keep in roster
      setTokens(prev => prev.map(t => t.id === id ? { ...t, onBoard: false } : t));
      if (selectedTokenId === id) setSelectedTokenId(null);
  };

  const handlePermanentDeleteToken = (id: string) => {
      setTokens(prev => prev.filter(t => t.id !== id));
      if (selectedTokenId === id) setSelectedTokenId(null);
  };

  const handleRestoreToken = (id: string, x: number, y: number) => {
      setTokens(prev => prev.map(t => t.id === id ? { ...t, onBoard: true, x, y } : t));
  };

  const handleTurnChange = (newIndex: number) => {
      setTurnIndex(newIndex);
      // Reset movement for the token that is about to start their turn
      if (combatList[newIndex]) {
          const activeId = combatList[newIndex];
          setMovementHistory(prev => ({
              ...prev,
              [activeId]: 0 // Reset usage
          }));
      }
  };

  const handleCommitMovement = (id: string, distance: number) => {
      setMovementHistory(prev => ({
          ...prev,
          [id]: (prev[id] || 0) + distance
      }));
  };

  const handleClaimReward = () => {
      if(!interactiveModalTokenId) return;
      const obj = tokens.find(t => t.id === interactiveModalTokenId);
      if(obj && obj.rewards && obj.rewards.length > 0) {
          handleTokenUpdate({ ...obj, isRewardClaimed: true, rewards: [] }); // Clear items from chest
          
          // Move items to Party Inventory
          const newItems = obj.rewards.map(r => ({
              ...r,
              id: crypto.randomUUID() // Re-ID to avoid conflicts
          }));
          
          setPartyInventory(prev => [...prev, ...newItems]);
          setInteractiveModalTokenId(null);
      }
  };

  const handleDistributeItem = (itemId: string, targetTokenId: string) => {
      const item = partyInventory.find(i => i.id === itemId);
      const target = tokens.find(t => t.id === targetTokenId);
      if (item && target) {
          setPartyInventory(prev => prev.filter(i => i.id !== itemId));
          handleTokenUpdate({ ...target, inventory: [...target.inventory, item] });
      }
  };

  const handlePartyItemUpdate = (updatedItem: InventoryItem) => {
      setPartyInventory(prev => prev.map(i => i.id === updatedItem.id ? updatedItem : i));
  };

  // --- COMBAT HANDLERS ---
  const handleGlobalCancel = () => {
      setInteractionMode('IDLE');
      setTargetingAction(null);
      setPendingDrop(null);
      if (fogEditMode) setFogEditMode(false);
  };

  const handleActionSelect = (action: RPG.CombatAction) => {
      // Toggle logic
      if (targetingAction?.id === action.id && interactionMode === 'TARGETING') {
          handleGlobalCancel();
      } else if (selectedTokenId) {
          setTargetingAction(action);
          setInteractionMode('TARGETING');
      }
  };

  const handleTargetToken = (targetId: string) => {
      if (!targetingAction || !selectedTokenId) return;
      const attacker = tokens.find(t => t.id === selectedTokenId);
      const target = tokens.find(t => t.id === targetId);
      if (attacker && target) {
          const hitRoll = RPG.parseAndRoll(`1d20 + ${targetingAction.toHitBonus}`);
          setCombatSession({
              id: crypto.randomUUID(),
              sourceId: attacker.id,
              targetId: target.id,
              actionName: targetingAction.name,
              attackRoll: {
                  total: hitRoll.total,
                  base: hitRoll.details.match(/\d+/)?.[0] ? parseInt(hitRoll.details.match(/\d+/)?.[0]!) : hitRoll.total,
                  mod: targetingAction.toHitBonus,
                  isCrit: hitRoll.isCrit,
                  isCritFail: hitRoll.isCritFail
              },
              targetAC: target.armorClass,
              damageRoll: null,
              phase: 'init-attack',
              minimized: false
          });
      }
      setTargetingAction(null);
      setInteractionMode('IDLE');
  };

  const handleRollAttack = () => {
      if(!combatSession) return;
      setCombatSession({ ...combatSession, phase: 'rolling-attack' });
      setTimeout(() => {
          setCombatSession(prev => prev ? { ...prev, phase: 'result-attack' } : null);
      }, 1000);
  };

  const handleRollDamage = () => {
      if(!combatSession || !selectedTokenId) return;
      const attacker = tokens.find(t => t.id === combatSession.sourceId);
      const activeAction = attacker ? RPG.getCombatActions(attacker).find(a => a.name === combatSession.actionName) : null;
      if(activeAction) {
          const dmgRoll = RPG.parseAndRoll(`${activeAction.damageDice} + ${activeAction.damageBonus}`);
          const critMult = combatSession.attackRoll.isCrit ? 2 : 1; 
          const finalTotal = dmgRoll.total * critMult;
          setCombatSession(prev => prev ? { 
              ...prev, 
              phase: 'rolling-damage',
              damageRoll: { total: finalTotal, formula: activeAction.damageDice, type: activeAction.damageType }
          } : null);
          setTimeout(() => {
              setCombatSession(prev => prev ? { ...prev, phase: 'result-damage' } : null);
          }, 1000);
      }
  };

  const handleApplyDamage = () => {
      if(!combatSession || !combatSession.damageRoll) return;
      const target = tokens.find(t => t.id === combatSession.targetId);
      if(target) {
          const dmg = combatSession.damageRoll.total;
          handleTokenUpdate({ ...target, hp: { ...target.hp, current: Math.max(0, target.hp.current - dmg) } });
          addFloatingText(target.x, target.y, `-${dmg}`, 'red');
      }
      setCombatSession(null);
  };

  const addFloatingText = (x: number, y: number, text: string, color: string = 'white') => {
      const id = crypto.randomUUID();
      setFloatingTexts(prev => [...prev, { id, x, y, text, color }]);
      setTimeout(() => setFloatingTexts(prev => prev.filter(ft => ft.id !== id)), 1000);
  };

  const finalizeTokenCreation = (type: 'player' | 'monster' | 'interactive') => {
      if(!pendingDrop) return;
      const { assetId, x, y } = pendingDrop;
      const a = assets.find(x => x.id === assetId);
      if(!a) return;

      if (type === 'player') {
          // LAUNCH WIZARD
          setShowCharacterCreator(true);
          // Don't clear pendingDrop yet, wizard needs it
          return;
      }

      const baseToken: any = {
          id: crypto.randomUUID(), assetId, x, y, size: 1,
          name: a.name.split('.')[0], 
          actorType: type,
          onBoard: true,
          stats: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
          hp: { current: 10, max: 10, temp: 0 },
          armorClass: 10, initiative: 0, speed: 30,
          inventory: [], conditions: [], notes: '',
          proficiencyBonus: 2, 
          savingThrows: { str: false, dex: false, con: false, int: false, wis: false, cha: false },
          skills: {},
      };

      if (type === 'monster') {
          baseToken.creatureType = 'Humanoid'; baseToken.challengeRating = 0; baseToken.xpValue = 10;
          baseToken.sizeCategory = 'Medium'; baseToken.naturalArmor = 0;
          baseToken.senses = 'Passive Perception 10'; baseToken.languages = 'Common';
          baseToken.monsterTraits = [];
          baseToken.monsterActions = [{id: crypto.randomUUID(), name: 'Attack', type: 'melee', desc: 'Melee Weapon Attack: +0 to hit, reach 5 ft., one target. Hit: 1d4 damage.', toHit: 0, reach: 5, hitDamage: '1d4'}];
          baseToken.level = 0; baseToken.xp = {current:0, max:0}; baseToken.class = ''; baseToken.race = '';
          baseToken.spells = []; baseToken.spellSlots = {};
          baseToken.hitDice = { total: 0, current: 0, face: 8 }; baseToken.deathSaves = { successes: 0, failures: 0 };
          baseToken.rewards = [];
      } else {
          baseToken.noticeTitle = a.name.split('.')[0];
          baseToken.noticeContent = "You see nothing unusual.";
          baseToken.hasReward = false; // Deprecated, but keeping for logic safety if needed
          baseToken.isRewardClaimed = false;
          // Initial reward based on the dropped icon if it was an item-icon
          const initialRewards: InventoryItem[] = [];
          if (pendingDrop.category === 'item-icon') {
              initialRewards.push({
                  id: crypto.randomUUID(), 
                  name: a.name.split('.')[0], 
                  qty: 1, 
                  type: 'item', 
                  description: '', 
                  isEquipped: false,
                  imageSrc: a.url,
                  stats: {}
              });
          }
          baseToken.rewards = initialRewards;
          baseToken.hp = { current: 1, max: 1 };
      }

      setTokens(p => [...p, baseToken]);
      setPendingDrop(null);
  };

  const handleCharacterWizardSave = (newToken: Token) => {
      setTokens(p => [...p, newToken]);
      setShowCharacterCreator(false);
      setPendingDrop(null);
  };

  // --- SYNC FOG EDIT MODE TO INTERACTION MODE ---
  useEffect(() => {
      if (fogEditMode) setInteractionMode('FOG_EDIT');
      else if (interactionMode === 'FOG_EDIT') setInteractionMode('IDLE');
  }, [fogEditMode]);

  const selectedToken = tokens.find(t => t.id === selectedTokenId) || null;
  const selectedTokenAsset = selectedToken ? assets.find(a => a.id === selectedToken.assetId) : null;
  const interactiveToken = tokens.find(t => t.id === interactiveModalTokenId);

  // Derived: Current Action Range
  const activeRange = targetingAction ? RPG.parseRange(targetingAction.range) : null;

  return (
    <div className="flex h-screen bg-black text-slate-200 font-sans overflow-hidden">
        
        {showCharacterCreator && pendingDrop && (
            <CharacterCreatorModal 
                assetId={pendingDrop.assetId}
                dropX={pendingDrop.x}
                dropY={pendingDrop.y}
                onClose={() => { setShowCharacterCreator(false); setPendingDrop(null); }}
                onSave={handleCharacterWizardSave}
            />
        )}

        {interactiveModalTokenId && interactiveToken && (
            <InteractiveModal 
                token={interactiveToken}
                onClose={() => setInteractiveModalTokenId(null)}
                onClaim={handleClaimReward}
            />
        )}

        {combatSession && (
            <DiceTrayModal 
                session={combatSession}
                attackerName={tokens.find(t => t.id === combatSession.sourceId)?.name || 'Attacker'}
                targetName={tokens.find(t => t.id === combatSession.targetId)?.name || 'Target'}
                onClose={() => setCombatSession(null)}
                onMinimize={() => setCombatSession({...combatSession, minimized: !combatSession.minimized})}
                onRollAttack={handleRollAttack}
                onRollDamage={handleRollDamage}
                onApplyDamage={handleApplyDamage}
            />
        )}

        {pendingDrop && !showCharacterCreator && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm">
                <div className="bg-slate-900 border border-slate-600 p-6 rounded-lg shadow-2xl max-w-sm w-full">
                    <h3 className="text-lg font-bold text-white mb-4 text-center">Create New Entity</h3>
                    {pendingDrop.category === 'object' || pendingDrop.category === 'item-icon' ? (
                        <div className="space-y-4">
                            <p className="text-center text-sm text-slate-300">
                                {pendingDrop.category === 'item-icon' ? 'Create a loot pile?' : 'Create an interactive object?'}
                            </p>
                             <button onClick={() => finalizeTokenCreation('interactive')} className="w-full bg-amber-600 hover:bg-amber-500 text-white p-4 rounded-lg flex flex-col items-center gap-2 transition-colors">
                                <span className="text-2xl">📦</span>
                                <span className="font-bold">Interactive Object</span>
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-4">
                            <button onClick={() => finalizeTokenCreation('player')} className="bg-blue-600 hover:bg-blue-500 text-white p-4 rounded-lg flex flex-col items-center gap-2 transition-colors">
                                <span className="text-2xl">🛡️</span>
                                <span className="font-bold">Player</span>
                            </button>
                            <button onClick={() => finalizeTokenCreation('monster')} className="bg-red-800 hover:bg-red-700 text-white p-4 rounded-lg flex flex-col items-center gap-2 transition-colors">
                                <span className="text-2xl">🐉</span>
                                <span className="font-bold">Monster</span>
                            </button>
                        </div>
                    )}
                    <button onClick={() => setPendingDrop(null)} className="w-full mt-4 py-2 text-slate-400 hover:text-white text-sm">Cancel</button>
                </div>
            </div>
        )}

        {sceneLoading || status === 'loading' ? (
            <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center text-amber-500">
                <div className="animate-spin mb-4"><HardDrive size={48} /></div>
                <h2 className="text-xl font-bold tracking-widest">{sceneLoading ? 'LOADING SCENE...' : 'LOADING CAMPAIGN...'}</h2>
            </div>
        ) : null}

        <ResourceDock 
            assets={assets} 
            onUpload={(files, type, cat) => {
                const newAssets: Asset[] = [];
                (Array.from(files) as File[]).forEach(f => {
                   const a = { id: crypto.randomUUID(), name: f.name, type, category: cat as any, url: URL.createObjectURL(f) };
                   DB.saveAssetToDB(a, f);
                   newAssets.push(a);
                });
                setAssets(p => [...p, ...newAssets]);
            }} 
            onRemoveAsset={(id) => {
                setAssets(p => p.filter(a => a.id !== id));
                if(mapAssetId === id) setMapAssetId(null);
            }}
            onSetMap={setMapAssetId}
            currentMapId={mapAssetId}
            weatherType={weather.type}
            setWeatherType={(t) => setWeather(p => ({...p, type: t}))}
            intensity={weather.intensity}
            setIntensity={(n) => setWeather(p => ({...p, intensity: n}))}
            darkness={darkness}
            setDarkness={setDarkness}
            scenes={scenes}
            onSaveScene={saveSnapshot}
            onActivateScene={activateScene}
            onDeleteScene={deleteScene}
        />

        <div className="flex-1 flex flex-col relative min-w-0">
            {/* TOOLBAR */}
            <div className="h-12 bg-slate-900 border-b border-slate-700 flex items-center px-4 justify-between shrink-0 z-10 shadow-md">
                <div className="flex items-center gap-6">
                    <h1 className="font-bold text-amber-500 tracking-wider text-lg">VTT ENGINE</h1>
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-400 border-l border-slate-700 pl-4">
                        {status === 'saving' && <span className="text-yellow-500 flex items-center gap-1"><Save size={12} className="animate-pulse"/> Saving...</span>}
                        {status === 'saved' && <span className="text-emerald-500 flex items-center gap-1"><Save size={12}/> Saved</span>}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                     <div className="relative">
                        <button onClick={() => setShowSystemMenu(!showSystemMenu)} className="text-xs bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3 py-1.5 rounded text-white flex items-center gap-2">
                            <HardDrive size={14} /> System
                        </button>
                        {showSystemMenu && (
                            <div className="absolute top-full right-0 mt-2 w-48 bg-slate-800 border border-slate-600 rounded shadow-xl py-1 z-50">
                                <button onClick={exportCampaign} className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2"><Download size={12} /> Export Campaign</button>
                                <button onClick={() => importInputRef.current?.click()} className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2"><Upload size={12} /> Import Campaign</button>
                                <input ref={importInputRef} type="file" accept=".json" className="hidden" onChange={(e) => { if(e.target.files?.[0]) importCampaign(e.target.files[0]); setShowSystemMenu(false); }}/>
                                <div className="h-px bg-slate-700 my-1"/>
                                <button onClick={resetCampaign} className="w-full text-left px-4 py-2 text-xs text-red-400 hover:bg-slate-700 hover:text-red-300 flex items-center gap-2"><Trash2 size={12} /> Reset Data</button>
                            </div>
                        )}
                    </div>
                    {selectedToken && selectedToken.actorType !== 'interactive' && (
                        <button onClick={() => setShowCharSheet(true)} className="text-xs bg-blue-600 hover:bg-blue-500 px-4 py-1.5 rounded text-white font-bold shadow-lg">
                            {selectedToken.actorType === 'monster' ? 'View Stat Block' : 'Edit Character'}
                        </button>
                    )}
                </div>
            </div>

            <Stage 
                mapAsset={assets.find(a => a.id === mapAssetId) || null}
                tokens={tokens}
                assets={assets}
                gridConfig={gridConfig}
                weatherType={weather.type}
                weatherIntensity={weather.intensity}
                darkness={darkness}
                onDropAsset={(aidOrTokenId, x, y, category) => {
                    if (category === 'roster_token') {
                        handleRestoreToken(aidOrTokenId, x, y);
                    } else if (category === 'token' || category === 'object' || category === 'item-icon') {
                        setPendingDrop({ assetId: aidOrTokenId, x, y, category });
                    }
                }}
                onUpdateToken={handleTokenUpdate}
                onSelectToken={setSelectedTokenId}
                selectedTokenId={selectedTokenId}
                centerOnTokenId={centerSignalId}
                
                interactionMode={interactionMode}
                setInteractionMode={setInteractionMode}
                onTargetToken={handleTargetToken}
                targetingRange={activeRange}
                
                floatingTexts={floatingTexts}
                hoveredRange={hoveredRange}
                onInteractObject={setInteractiveModalTokenId}
                
                // Fog Props passed through App state
                fogEnabled={fogEnabled}
                fogTool={fogTool}
                fogBrushSize={fogBrushSize}

                // Movement Props
                movementHistory={movementHistory}
                onCommitMovement={handleCommitMovement}
                
                // Global Interactions
                onCancelInteraction={handleGlobalCancel}
            />

            <DiceRoller />
        </div>

        <div className="flex flex-col w-80 shrink-0 border-l border-slate-700 bg-slate-900 z-10 shadow-2xl">
            <div className="flex-1 overflow-hidden flex flex-col">
                <RightSidebar 
                    tokens={tokens} assets={assets} gridConfig={gridConfig} setGridConfig={setGridConfig}
                    mapAsset={assets.find(a => a.id === mapAssetId) || null} onClearMap={() => setMapAssetId(null)}
                    selectedTokenId={selectedTokenId} onSelectToken={setSelectedTokenId}
                    onCenterView={(id) => { setCenterSignalId(id); setTimeout(() => setCenterSignalId(null), 100); setSelectedTokenId(id); }}
                    onDeleteToken={handleUnloadToken} // Use unload here by default, use Permanent delete inside Roster row
                    audioChannels={audioChannels} 
                    onDropAudio={(cid, aid) => setAudioChannels(p => p.map(c => c.id === cid ? { ...c, assetId: aid, playing: false } : c))}
                    onUpdateChannel={(cid, u) => setAudioChannels(p => p.map(c => c.id === cid ? { ...c, ...u } : c))}
                    onUpdateToken={handleTokenUpdate}
                    partyInventory={partyInventory}
                    onDistributeItem={handleDistributeItem}
                    onUpdatePartyItem={handlePartyItemUpdate}
                    
                    // Fog Props
                    fogEnabled={fogEnabled} setFogEnabled={setFogEnabled}
                    fogEditMode={fogEditMode} setFogEditMode={setFogEditMode}
                    fogTool={fogTool} setFogTool={setFogTool}
                    fogBrushSize={fogBrushSize} setFogBrushSize={setFogBrushSize}
                />
            </div>
            <CombatManager 
                tokens={tokens} activeTokenId={selectedTokenId} onUpdateToken={handleTokenUpdate}
                combatList={combatList} setCombatList={setCombatList} turnIndex={turnIndex} 
                onTurnChange={handleTurnChange} 
                onActionSelect={handleActionSelect}
                isTargeting={!!targetingAction}
                targetingActionId={targetingAction?.id || null}
                onCancel={handleGlobalCancel}
                onHoverAction={(range) => setHoveredRange(range)}
            />
        </div>

        {showCharSheet && selectedToken && selectedToken.actorType !== 'interactive' && (
            selectedToken.actorType === 'monster' ? (
                <MonsterSheet 
                    token={selectedToken}
                    assetUrl={selectedTokenAsset?.url}
                    onClose={() => setShowCharSheet(false)}
                    onUpdate={handleTokenUpdate}
                />
            ) : (
                <CharacterSheet 
                    token={selectedToken}
                    assetUrl={selectedTokenAsset?.url}
                    onClose={() => setShowCharSheet(false)}
                    onUpdate={handleTokenUpdate}
                />
            )
        )}
    </div>
  );
}
