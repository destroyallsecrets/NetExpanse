import React from 'react';
import { Server, Player, RunningScript } from '../types';
import { Globe, Server as ServerIcon, Shield, DollarSign, Activity, MapPin, Building, Lock } from 'lucide-react';

interface WorldStatusProps {
  nodes: { [id: string]: Server };
  player: Player;
  scripts: RunningScript[];
  currentServerId: string;
}

export const WorldStatus = ({ nodes, player, scripts, currentServerId }: WorldStatusProps) => {
  // Calculate Global Stats
  const allNodes = Object.values(nodes) as Server[];
  const totalMoney = allNodes.reduce((acc, n) => acc + n.moneyAvailable, 0);
  const maxMoney = allNodes.reduce((acc, n) => acc + n.maxMoney, 0);
  const rootedCount = allNodes.filter(n => n.hasRootAccess).length;
  const totalRam = allNodes.reduce((acc, n) => acc + n.maxRam, 0);
  const usedRam = allNodes.reduce((acc, n) => acc + n.ramUsed, 0);
  
  const currentServer = nodes[currentServerId];

  // Helper for security description
  const getSecurityDesc = (level: number) => {
    if (level > 80) return "MAXIMUM (MIL-SPEC)";
    if (level > 60) return "HIGH (CORPORATE)";
    if (level > 40) return "MODERATE (COMMERCIAL)";
    if (level > 20) return "LOW (STANDARD)";
    return "NEGLIGIBLE (PUBLIC)";
  };

  return (
    <div className="h-full bg-[#0a0a0a] p-6 overflow-y-auto text-gray-300 font-mono">
      <h2 className="text-2xl font-bold text-green-500 mb-6 flex items-center tracking-wider">
        <Globe className="mr-3" /> WORLD INTELLIGENCE & STATUS
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Global Network Stats */}
        <div className="bg-[#111] border border-[#222] p-5 rounded-lg shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
            <Activity size={100} />
          </div>
          <h3 className="text-lg font-bold text-blue-400 mb-6 border-b border-[#333] pb-2 flex items-center">
            <Activity className="mr-2" size={18}/> GLOBAL NETWORK METRICS
          </h3>
          <div className="space-y-5 relative z-10">
             <div className="flex justify-between items-center">
               <span className="text-gray-500 uppercase text-xs tracking-widest">Known Sectors</span>
               <span className="text-white font-bold text-lg">{allNodes.length}</span>
             </div>
             <div>
               <div className="flex justify-between items-center mb-1">
                 <span className="text-gray-500 uppercase text-xs tracking-widest">Control (Root Access)</span>
                 <span className="text-red-400 font-bold">{((rootedCount / allNodes.length) * 100).toFixed(1)}%</span>
               </div>
               <div className="w-full h-2 bg-[#333] rounded-full overflow-hidden">
                    <div className="h-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" style={{width: `${(rootedCount / allNodes.length) * 100}%`}}></div>
               </div>
             </div>
             <div className="flex justify-between items-center">
               <span className="text-gray-500 uppercase text-xs tracking-widest">Global Liquid Assets</span>
               <span className="text-yellow-400 font-mono text-lg">${totalMoney.toLocaleString()}</span>
             </div>
             <div className="flex justify-between items-center">
               <span className="text-gray-500 uppercase text-xs tracking-widest">Total Compute Load</span>
               <span className="text-purple-400 font-mono text-lg">{usedRam.toFixed(0)} <span className="text-xs text-gray-600">/ {totalRam} GB</span></span>
             </div>
          </div>
        </div>

        {/* Current Sector Analysis */}
        <div className="bg-[#111] border border-[#222] p-5 rounded-lg shadow-lg relative overflow-hidden">
           <div className="absolute top-0 right-0 p-2 opacity-10">
            <MapPin size={100} />
          </div>
          <h3 className="text-lg font-bold text-green-400 mb-6 border-b border-[#333] pb-2 flex items-center">
             <MapPin className="mr-2" size={18}/> SECTOR ANALYSIS: {currentServer.hostname.toUpperCase()}
          </h3>
          
          <div className="flex flex-col space-y-6 relative z-10">
             <div className="flex items-start space-x-4">
                <div className="p-4 bg-[#1a1a1a] rounded border border-[#333] flex items-center justify-center">
                   <Building size={32} className="text-gray-500"/>
                </div>
                <div className="flex-1">
                   <div className="text-xs text-gray-500 uppercase tracking-widest">Organization</div>
                   <div className="text-2xl font-bold text-white tracking-wide">{currentServer.organization}</div>
                   <div className="flex items-center text-sm text-gray-400 mt-1">
                      <MapPin size={12} className="mr-1" />
                      {currentServer.geolocation}
                   </div>
                </div>
             </div>

             <div className="bg-[#0f0f0f] p-4 rounded border-l-2 border-green-500 text-sm italic text-gray-400 leading-relaxed">
                "{currentServer.description}"
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#1a1a1a] p-3 rounded border border-[#222]">
                   <div className="text-xs text-gray-500 uppercase tracking-widest mb-1">Encryption</div>
                   <div className={`font-mono text-sm ${currentServer.securityLevel > 50 ? 'text-red-500' : 'text-green-500'}`}>
                      {getSecurityDesc(currentServer.securityLevel)}
                   </div>
                   <div className="text-xs text-gray-600 mt-1">Level {currentServer.securityLevel.toFixed(2)}</div>
                </div>
                <div className="bg-[#1a1a1a] p-3 rounded border border-[#222]">
                   <div className="text-xs text-gray-500 uppercase tracking-widest mb-1">Infrastructure</div>
                   <div className="font-mono text-blue-400 text-sm">
                      CLASS-{Math.floor(currentServer.maxRam / 16) + 1} NODE
                   </div>
                   <div className="text-xs text-gray-600 mt-1">{currentServer.ip}</div>
                </div>
             </div>
          </div>
        </div>
        
        {/* Connection Matrix (Procedural) */}
        <div className="col-span-1 lg:col-span-2 bg-[#111] border border-[#222] p-5 rounded-lg shadow-lg">
             <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-wider flex items-center">
               <ServerIcon size={14} className="mr-2"/> Local Network Topology
             </h3>
             <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {currentServer.connectedTo.map((nodeId, idx) => {
                  const node = nodes[nodeId];
                  if (!node) return null;
                  return (
                    <div key={idx} className="bg-[#0a0a0a] border border-[#222] p-3 rounded hover:border-green-500 transition-colors">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-white text-sm">{node.hostname}</span>
                        {node.hasRootAccess ? <Lock size={12} className="text-green-500"/> : <Lock size={12} className="text-red-500"/>}
                      </div>
                      <div className="text-xs text-gray-500">{node.ip}</div>
                      <div className="mt-2 text-xs flex justify-between">
                         <span className={`${node.securityLevel > player.hackingSkill ? 'text-red-500' : 'text-green-500'}`}>Sec: {node.securityLevel.toFixed(0)}</span>
                         <span className="text-yellow-600">${(node.moneyAvailable/1000).toFixed(1)}k</span>
                      </div>
                    </div>
                  );
                })}
             </div>
        </div>

      </div>
    </div>
  );
};