import React, { useRef, useEffect } from 'react';
import { Asset, AudioChannel } from '../types';
import { Volume2, VolumeX, Play, Pause, Music, Wind, Zap } from 'lucide-react';

interface AudioMixerProps {
  channels: AudioChannel[];
  assets: Asset[];
  onDropAudio: (channelId: string, assetId: string) => void;
  onUpdateChannel: (channelId: string, updates: Partial<AudioChannel>) => void;
}

export const AudioMixer: React.FC<AudioMixerProps> = ({ channels, assets, onDropAudio, onUpdateChannel }) => {
  const getIcon = (id: string) => {
    switch(id) {
        case 'music': return <Music size={16} className="text-purple-400"/>;
        case 'ambience': return <Wind size={16} className="text-blue-400"/>;
        case 'sfx': return <Zap size={16} className="text-yellow-400"/>;
        default: return <Volume2 size={16} />;
    }
  };

  return (
    <div className="space-y-2">
            {channels.map(channel => (
                <ChannelControl 
                    key={channel.id}
                    channel={channel}
                    asset={assets.find(a => a.id === channel.assetId)}
                    icon={getIcon(channel.id)}
                    onDrop={(assetId) => onDropAudio(channel.id, assetId)}
                    onUpdate={(updates) => onUpdateChannel(channel.id, updates)}
                />
            ))}
    </div>
  );
};

const ChannelControl: React.FC<{
    channel: AudioChannel;
    asset?: Asset;
    icon: React.ReactNode;
    onDrop: (assetId: string) => void;
    onUpdate: (updates: Partial<AudioChannel>) => void;
}> = ({ channel, asset, icon, onDrop, onUpdate }) => {
    const audioRef = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = channel.volume;
            if (channel.playing && asset) {
                audioRef.current.play().catch(e => console.log("Audio play failed (interaction needed)", e));
            } else {
                audioRef.current.pause();
            }
        }
    }, [channel.playing, channel.volume, asset]);

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const data = e.dataTransfer.getData('application/json');
        if (!data) return;
        const { assetId, assetType } = JSON.parse(data);
        if (assetType === 'audio') {
            onDrop(assetId);
        }
    };

    return (
        <div 
            className="bg-slate-900 p-2 rounded border border-slate-700"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
        >
            <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2 text-slate-300 capitalize text-xs font-bold">
                    {icon} {channel.id}
                </div>
                {asset && (
                    <button 
                        onClick={() => onUpdate({ playing: !channel.playing })}
                        className={`p-1 rounded-full ${channel.playing ? 'bg-amber-500 text-black' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                    >
                        {channel.playing ? <Pause size={10} fill="currentColor" /> : <Play size={10} fill="currentColor" />}
                    </button>
                )}
            </div>

            {/* Drop Zone / Current Track Display */}
            <div className={`h-6 mb-2 rounded flex items-center justify-center text-[10px] px-2 border-dashed border ${asset ? 'border-slate-600 bg-slate-800' : 'border-slate-700 bg-slate-800/50 text-slate-500'}`}>
                {asset ? (
                    <span className="truncate w-full text-center text-emerald-400">{asset.name}</span>
                ) : (
                    "Drop Audio Here"
                )}
            </div>

            {/* Volume Slider */}
            <div className="flex items-center gap-2">
                <button onClick={() => onUpdate({ volume: channel.volume === 0 ? 0.5 : 0 })} className="text-slate-500 hover:text-white">
                    {channel.volume === 0 ? <VolumeX size={12} /> : <Volume2 size={12} />}
                </button>
                <input 
                    type="range" 
                    min="0" max="1" step="0.05"
                    value={channel.volume}
                    onChange={(e) => onUpdate({ volume: parseFloat(e.target.value) })}
                    className="flex-1 h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer"
                />
            </div>

            {/* Hidden Audio Element */}
            {asset && (
                <audio 
                    ref={audioRef}
                    src={asset.url}
                    loop={channel.id !== 'sfx'} // Loop music/ambience, not sfx
                    onEnded={() => {
                        if (channel.id === 'sfx') onUpdate({ playing: false });
                    }}
                />
            )}
        </div>
    )
}
