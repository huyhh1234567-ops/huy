import React, { useState, useEffect } from 'react';
import { ScenePackage, Token, GridConfig, WeatherType } from '../types';
import * as DB from '../utils/storage';

interface UseSceneManagerProps {
    tokens: Token[];
    gridConfig: GridConfig;
    mapAssetId: string | null;
    weather: { type: WeatherType, intensity: number };
    setTokens: React.Dispatch<React.SetStateAction<Token[]>>;
    setGridConfig: React.Dispatch<React.SetStateAction<GridConfig>>;
    setMapAssetId: React.Dispatch<React.SetStateAction<string | null>>;
    setWeather: React.Dispatch<React.SetStateAction<{ type: WeatherType, intensity: number }>>;
}

export const useSceneManager = ({
    tokens, gridConfig, mapAssetId, weather,
    setTokens, setGridConfig, setMapAssetId, setWeather
}: UseSceneManagerProps) => {
    const [scenes, setScenes] = useState<ScenePackage[]>([]);
    const [loading, setLoading] = useState(false);

    // Initial Load of Scenes
    useEffect(() => {
        loadScenesList();
    }, []);

    const loadScenesList = async () => {
        try {
            const list = await DB.getAllScenesFromDB();
            setScenes(list.sort((a,b) => b.timestamp - a.timestamp));
        } catch (e) {
            console.error("Failed to load scenes", e);
        }
    };

    const saveSnapshot = async (name: string) => {
        if (!name.trim()) return;
        
        // 1. Filter out Players (Only Monsters & Objects)
        const entities = tokens.filter(t => t.actorType !== 'player');

        const newScene: ScenePackage = {
            id: crypto.randomUUID(),
            name,
            timestamp: Date.now(),
            mapAssetId,
            gridConfig,
            weather,
            entities
        };

        await DB.saveSceneToDB(newScene);
        await loadScenesList();
    };

    const activateScene = async (sceneId: string) => {
        const scene = scenes.find(s => s.id === sceneId);
        if (!scene) return;

        setLoading(true);

        // 1. Preserve Players
        const currentPlayers = tokens.filter(t => t.actorType === 'player');

        // 2. Regenerate IDs for Scene Entities to prevent conflicts
        // This is crucial if we load the same scene multiple times (e.g., repeating encounter)
        const newEntities = scene.entities.map(e => ({
            ...e,
            id: crypto.randomUUID(), // New Unique ID
            // Reset HP if it was 0? Optional. We keep state as saved for now.
        }));

        // 3. Apply State
        setMapAssetId(scene.mapAssetId);
        setGridConfig(scene.gridConfig);
        setWeather(scene.weather);
        
        // Merge
        setTokens([...currentPlayers, ...newEntities]);

        setLoading(false);
    };

    const deleteScene = async (id: string) => {
        if(!window.confirm("Delete this scene package?")) return;
        await DB.deleteSceneFromDB(id);
        await loadScenesList();
    };

    return {
        scenes,
        saveSnapshot,
        activateScene,
        deleteScene,
        loading
    };
};