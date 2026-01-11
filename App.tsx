import React, { useState, useEffect, useCallback } from 'react';
import { Terminal } from './components/Terminal';
import { ScriptEditor } from './components/ScriptEditor';
import { WorldStatus } from './components/WorldStatus';
import { Player, Server, LogEntry, RunningScript, GameTab, TerminalSession, MultiplayerUser } from './types';
import { INITIAL_WORLD, generateCluster } from './services/worldGen';
import { CONSTANTS, HELP_TEXT, MARKET_ITEMS, INITIAL_PROGRAMS } from './constants';
import { generateBots, simulateMultiplayerEvent } from './services/multiplayer';
import { Terminal as TerminalIcon, Network, Cpu, Shield, Database, Wifi, Activity, HardDrive, Globe, Plus, X, Trophy, Eye, MessageSquare } from 'lucide-react';

// Safe JSON parse helper
function safeParse(key: string, fallback: any): any {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (e) {
    console.warn(`Failed to parse ${key}`, e);
    return fallback;
  }
}

export default function App() {
  // --- Game State ---
  const [nodes, setNodes] = useState(() => 
    safeParse('netexpanse_nodes_v2', INITIAL_WORLD) as { [id: string]: Server }
  );
  
  const [player, setPlayer] = useState(() => {
    const defaultPlayer: Player = {
      hackingSkill: 1,
      credits: 0,
      experience: 0,
      programs: INITIAL_PROGRAMS,
      homeServerId: 'home',
      username: 'Operative'
    };
    const saved = safeParse('netexpanse_player_v2', null);
    if (saved) {
      return { ...defaultPlayer, ...saved };
    }
    return defaultPlayer;
  });

  // Terminal Sessions - Only one main interactive session now
  const [mainSession, setMainSession] = useState<TerminalSession>(() => {
    const defaultSession: TerminalSession = {
      id: 'term-sys',
      name: 'SYS',
      serverId: 'home',
      logs: [{
        timestamp: Date.now(),
        source: 'SYSTEM',
        type: 'info',
        message: 'System initialization complete. Interactive shell ready.'
      }],
      history: [],
      isRemovable: false, // Main session is not removable
      type: 'interactive'
    };
    const savedSessions = safeParse('netexpanse_sessions_v2', []);
    if (Array.isArray(savedSessions) && savedSessions.length > 0) {
      const savedMain = savedSessions.find(s => s.id === 'term-sys');
      if (savedMain) return savedMain;
    }
    return defaultSession;
  });

  const [activeTab, setActiveTab] = useState(GameTab.TERMINAL);
  const [editingFile, setEditingFile] = useState<{name: string, content: string} | null>(null);
  
  const [scripts, setScripts] = useState(() => 
    safeParse('netexpanse_scripts_v2', []) as RunningScript[]
  );
  
  const [otherUsers, setOtherUsers] = useState(generateBots(8));

  // --- Persistence ---
  useEffect(() => {
    const saveInterval = setInterval(() => {
        localStorage.setItem('netexpanse_nodes_v2', JSON.stringify(nodes));
        localStorage.setItem('netexpanse_player_v2', JSON.stringify(player));
        localStorage.setItem('netexpanse_scripts_v2', JSON.stringify(scripts));
        localStorage.setItem('netexpanse_sessions_v2', JSON.stringify([mainSession])); // Save only the main session
    }, 5000); 
    return () => clearInterval(saveInterval);
  }, [nodes, player, scripts, mainSession]); // Dependency on mainSession

  // --- Helpers ---
  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info', source: string = 'SYS', targetSessionId?: string) => {
    // All logs now go to the mainSession
    setMainSession((prev: TerminalSession) => ({
      ...prev, 
      logs: [...prev.logs.slice(-99), { timestamp: Date.now(), source, message, type }] 
    }));
  }, [setMainSession]);

  const getCurrentServer = useCallback(() => {
    // Always returns the server for the main session
    return nodes[mainSession.serverId || 'home'] || nodes['home'];
  }, [mainSession.serverId, nodes]);

  // --- Game Loop ---
  useEffect(() => {
    const interval = setInterval(() => {
      // 1. Process Scripts
      setScripts((prevScripts: RunningScript[]) => {
        const nextScripts: RunningScript[] = [];
        const finishedScripts: RunningScript[] = [];

        prevScripts.forEach(script => {
          const newProgress = script.progress + (CONSTANTS.tickRate / script.duration);
          if (newProgress >= 1) {
            finishedScripts.push(script);
          } else {
            nextScripts.push({ ...script, progress: newProgress });
          }
        });

        if (finishedScripts.length > 0) {
            handleScriptsCompletion(finishedScripts);
        }
        return nextScripts;
      });

      // 2. Multiplayer Events
      simulateMultiplayerEvent(otherUsers, nodes, setNodes, (msg, type, src) => addLog(msg, type, src));

    }, CONSTANTS.tickRate);

    return () => clearInterval(interval);
  }, [nodes, player, scripts, otherUsers, setNodes, addLog]); 

  // --- Logic ---

  const handleScriptsCompletion = useCallback((completedScripts: RunningScript[]) => {
    setNodes((prevNodes: { [id: string]: Server }) => {
        const nextNodes = { ...prevNodes };
        let moneyGain = 0;
        let expGain = 0;

        completedScripts.forEach(script => {
             if (nextNodes[script.serverId]) {
                 nextNodes[script.serverId] = {
                     ...nextNodes[script.serverId],
                     ramUsed: Math.max(0, nextNodes[script.serverId].ramUsed - script.ramUsage)
                 };
             }

             const target = nextNodes[script.targetId];
             if (!target) return;

             if (script.type === 'SIPHON') { 
                const stealPercent = Math.min(0.5, (player.hackingSkill - target.minSecurity) * 0.002) / target.securityLevel;
                const gain = Math.floor(target.moneyAvailable * stealPercent * script.threads);
                moneyGain += gain;
                expGain += script.threads * 2;
                
                nextNodes[script.targetId] = {
                    ...target,
                    moneyAvailable: Math.max(0, target.moneyAvailable - gain),
                    securityLevel: Math.min(100, target.securityLevel + 0.02 * script.threads)
                };
             } else if (script.type === 'WEAKEN') {
                expGain += script.threads;
                nextNodes[script.targetId] = {
                    ...target,
                    securityLevel: Math.max(target.minSecurity, target.securityLevel - 0.5 * script.threads)
                };
             } else if (script.type === 'GROW') {
                expGain += script.threads;
                nextNodes[script.targetId] = {
                    ...target,
                    moneyAvailable: Math.min(target.maxMoney, target.moneyAvailable * 1.05),
                    securityLevel: Math.min(100, target.securityLevel + 0.04 * script.threads)
                };
             }
        });

        if (moneyGain > 0 || expGain > 0) {
            setPlayer((prev: Player) => ({
                ...prev,
                credits: prev.credits + moneyGain,
                experience: prev.experience + expGain,
                hackingSkill: Math.floor(1 + Math.sqrt((prev.experience + expGain) / 10))
            }));
        }

        return nextNodes;
    });
  }, [player.hackingSkill, setPlayer, setNodes]);

  const handleOpenPort = useCallback((programName: string, portFlag: string) => {
    const server = getCurrentServer();
    const log = (msg: string, type: LogEntry['type']) => addLog(msg, type, 'SYS'); // Log to main session

    if (!player.programs.includes(programName)) {
        log(`Error: Program ${programName} not found. Purchase it from the market.`, 'error');
        return;
    }
    const currentFlags = server.openPortFlags || [];
    if (currentFlags.includes(portFlag)) {
        log(`Port ${portFlag} is already open.`, 'warning');
        return;
    }
    
    setNodes((prev: { [id: string]: Server }) => ({
        ...prev,
        [server.id]: {
            ...prev[server.id],
            portsOpen: prev[server.id].portsOpen + 1,
            openPortFlags: [...currentFlags, portFlag]
        }
    }));
    log(`Executed ${programName}. ${portFlag} port opened.`, 'success');
  }, [player.programs, setNodes, addLog, getCurrentServer]);

  const handleCommand = useCallback((cmdStr: string) => {
    const [cmd, ...args] = cmdStr.trim().split(/\s+/);
    const server = getCurrentServer();
    const log = (msg: string, type: LogEntry['type'] = 'info', src: string = 'SYS') => addLog(msg, type, src);

    log(cmdStr, 'info', `${player.username}@${server.hostname}`);

    switch (cmd.toLowerCase()) {
      case 'help':
        log(HELP_TEXT, 'info');
        break;
      
      case 'scan': 
      case 'probe': // Legacy alias
        if (!player.programs.includes('NetScan.exe')) {
             log('Error: NetScan.exe not found.', 'error');
             return;
        }
        const connections = server.connectedTo.map(id => {
            const node = nodes[id];
            if (!node) return 'Unknown Signal';
            return `${node.hostname} (${node.ip}) ${node.hasRootAccess ? '[ROOT]' : '[LOCKED]'} ${node.isGateway ? '[GATEWAY]' : ''}`;
        });
        log('--- DETECTED SIGNALS ---', 'info');
        connections.forEach(c => log(c, 'network'));
        break;

      case 'link': 
      case 'connect': // Legacy alias
      {
        const targetHost = args[0];
        if (!player.programs.includes('Link.exe')) {
             log('Error: Link.exe not found.', 'error');
             return;
        }
        const targetId = Object.keys(nodes).find(id => nodes[id].hostname === targetHost);
        if (targetId && server.connectedTo.includes(targetId)) {
          setMainSession((prev: TerminalSession) => ({ ...prev, serverId: targetId }));
          log(`Connection established to ${targetHost}`, 'success');
        } else {
          log(`Host ${targetHost} unreachable or unknown.`, 'error');
        }
        break;
      }

      case 'home':
        setMainSession((prev: TerminalSession) => ({ ...prev, serverId: 'home' }));
        log('Returning to root sector.', 'success');
        break;

      case 'analyze':
        log(`--- TARGET ANALYSIS: ${server.hostname} ---`, 'info');
        log(`"${server.description}"`, 'network');
        log(`Organization:   ${server.organization}`, 'info');
        log(`Location:       ${server.geolocation}`, 'info');
        log(`Security Level: ${server.securityLevel.toFixed(2)} (Min: ${server.minSecurity})`, 'info');
        log(`Resources:      ${server.moneyAvailable.toLocaleString()} / ${server.maxMoney.toLocaleString()} CR`, 'info');
        log(`RAM Usage:      ${server.ramUsed.toFixed(1)} / ${server.maxRam} GB`, server.ramUsed >= server.maxRam ? 'warning' : 'info');
        log(`Required Skill: ${server.requiredHackingSkill}`, 'info');
        log(`Ports:          ${server.portsOpen} / ${server.portsRequired} Open`, server.portsOpen >= server.portsRequired ? 'success' : 'warning');
        log(`Root Access:    ${server.hasRootAccess ? 'GRANTED' : 'DENIED'}`, server.hasRootAccess ? 'success' : 'error');
        break;

      case 'openssh': case 'ssh': handleOpenPort('SSH-Crack.exe', 'SSH'); break;
      case 'openftp': case 'ftp': handleOpenPort('FTP-Bypass.exe', 'FTP'); break;
      case 'opensmtp': case 'smtp': handleOpenPort('SMTP-Override.exe', 'SMTP'); break;
      case 'openhttp': case 'http': handleOpenPort('HTTP-Exploit.exe', 'HTTP'); break;
      case 'opensql': case 'sql': handleOpenPort('SQL-Injector.exe', 'SQL'); break;

      case 'breach':
        if (server.hasRootAccess) {
          log('Root access already granted.', 'warning');
          return;
        }
        if (server.portsOpen < server.portsRequired) {
             log(`Breach failed. ${server.portsRequired - server.portsOpen} more ports must be opened.`, 'error');
             return;
        }
        if (player.hackingSkill >= server.requiredHackingSkill) {
             setNodes((prev: { [id: string]: Server }) => ({
                 ...prev,
                 [server.id]: { ...prev[server.id], hasRootAccess: true }
             }));
             log(`Access privileges elevated. Root obtained.`, 'success');
             
             if (server.isGateway) {
                 log('Gateway protocol decrypted. Discovering new sectors...', 'network');
                 const newNodes = generateCluster(server.id, server.depth + 1, 3);
                 setNodes((prev: { [id: string]: Server }) => {
                    const updated = { ...prev };
                    newNodes.forEach(n => updated[n.id] = n);
                    updated[server.id].connectedTo.push(...newNodes.map(n => n.id));
                    return updated;
                 });
                 log(`${newNodes.length} new signals identified.`, 'success');
             }
        } else {
            log(`Breach failed. Level ${server.requiredHackingSkill} required.`, 'error');
        }
        break;

      case 'ls':
        const fileNames = server.files.map(f => f.name).join('  ');
        log(fileNames || 'No files found.', 'info');
        break;

      case 'cat': {
        const catFilename = args[0];
        if (!catFilename) { log('Usage: cat [file]', 'error'); return; }
        const fileToRead = server.files.find(f => f.name === catFilename);
        if (!fileToRead) { log(`File ${catFilename} not found.`, 'error'); return; }
        log(`--- ${catFilename} ---`, 'info');
        log(fileToRead.content, 'info');
        break;
      }

      case 'rm': {
        const rmFilename = args[0];
        if (!rmFilename) { log('Usage: rm [file]', 'error'); return; }
        const fileExists = server.files.some(f => f.name === rmFilename);
        if (!fileExists) { log(`File ${rmFilename} not found.`, 'error'); return; }
        setNodes((prev: { [id: string]: Server }) => ({
             ...prev,
             [server.id]: {
                 ...prev[server.id],
                 files: prev[server.id].files.filter(f => f.name !== rmFilename)
             }
        }));
        log(`File ${rmFilename} deleted.`, 'success');
        break;
      }

      case 'nano': {
        const filename = args[0];
        if (!filename) { log('Usage: nano [filename]', 'error'); return; }
        const existingFile = server.files.find(f => f.name === filename);
        const defaultContent = filename.endsWith('.txt') ? '' : '// Usage: run [script] [target]\nsiphon target\n'; // Default script content
        setEditingFile({ name: filename, content: existingFile ? existingFile.content : defaultContent });
        setActiveTab(GameTab.EDITOR);
        break;
      }

      case 'market':
        log("--- BLACK MARKET ---", 'info');
        Object.entries(MARKET_ITEMS).forEach(([name, item]) => {
           log(`${name.padEnd(20)} : $${item.price.toLocaleString()} - ${item.description}`, 'info');
        });
        break;

      case 'buy': {
        const itemKey = args[0];
        if (!itemKey) { log("Usage: buy [item_name]", 'error'); return; }

        // Fuzzy match
        const itemEntry = Object.entries(MARKET_ITEMS).find(([k]) => k.toLowerCase().startsWith(itemKey.toLowerCase()));
        
        if (!itemEntry) {
            log("Item not found. Type 'market' to see available items.", 'error');
            return;
        }
        
        const [realItemName, itemData] = itemEntry;
        
        if (player.credits < itemData.price) {
            log(`Insufficient credits. You need $${itemData.price.toLocaleString()}.`, 'error');
            return;
        }

        if (itemData.type === 'program') {
            if (player.programs.includes(realItemName)) {
                log('You already own this program.', 'warning');
                return;
            }
            setPlayer((p: Player) => ({
                ...p,
                credits: p.credits - itemData.price,
                programs: [...p.programs, realItemName]
            }));
            log(`Purchased ${realItemName}.`, 'success');
        } else if (itemData.type === 'upgrade') {
            if (realItemName === 'RAM-Upgrade') {
                 const home = nodes[player.homeServerId];
                 const upgradeCost = home.maxRam * 10000;
                 if (player.credits < upgradeCost) {
                     log(`RAM Upgrade Cost: $${upgradeCost.toLocaleString()}`, 'error');
                     return;
                 }
                 setPlayer((p: Player) => ({ ...p, credits: p.credits - upgradeCost }));
                 setNodes((n: { [id: string]: Server }) => ({
                     ...n,
                     [player.homeServerId]: { ...n[player.homeServerId], maxRam: n[player.homeServerId].maxRam * 2 }
                 }));
                 log(`Home RAM upgraded to ${home.maxRam * 2}GB.`, 'success');
            }
        }
        break;
      }

      case 'run': {
        const scriptName = args[0];
        if (!scriptName) { log('Usage: run [script] [target?] [args...]', 'error'); return; }

        let targetHost = server.hostname;
        let scriptArgs: string[] = [];

        if (args.length > 1) {
          const potentialTarget = args[1];
          const isTarget = Object.values(nodes).some((n: Server) => n.hostname === potentialTarget);
          if (isTarget) {
            targetHost = potentialTarget;
            scriptArgs = args.slice(2);
          } else {
            scriptArgs = args.slice(1);
          }
        }
        
        const scriptFile = server.files.find(f => f.name === scriptName);
        if (!scriptFile) { log(`Script ${scriptName} not found.`, 'error'); return; }
        
        const targetNodeId = Object.keys(nodes).find(id => nodes[id].hostname === targetHost);
        if (!targetNodeId) { log(`Target ${targetHost} not found.`, 'error'); return; }

        let type: RunningScript['type'] = 'ANALYZE';
        if (scriptFile.content.includes('siphon')) type = 'SIPHON';
        else if (scriptFile.content.includes('grow')) type = 'GROW';
        else if (scriptFile.content.includes('weaken')) type = 'WEAKEN';

        const threads = 1; // For now, scripts run with 1 thread
        const ramCost = CONSTANTS.baseScriptRamCost * threads;

        if (server.ramUsed + ramCost > server.maxRam) {
            log(`Execution failed: Insufficient RAM. (${server.ramUsed}/${server.maxRam}GB used)`, 'error');
            return;
        }

        const duration = type === 'SIPHON' ? CONSTANTS.baseHackTime : type === 'GROW' ? CONSTANTS.baseGrowTime : CONSTANTS.baseWeakenTime;

        const newScript: RunningScript = {
            id: Date.now().toString(),
            filename: scriptName,
            args: scriptArgs,
            serverId: server.id,
            targetId: targetNodeId,
            threads,
            startTime: Date.now(),
            duration: duration,
            type,
            progress: 0,
            ramUsage: ramCost
        };

        setScripts((prev: RunningScript[]) => [...prev, newScript]);
        setNodes((prev: { [id: string]: Server }) => ({
            ...prev,
            [server.id]: { ...prev[server.id], ramUsed: prev[server.id].ramUsed + ramCost }
        }));

        log(`Executing ${scriptName} on PID ${newScript.id} (${ramCost}GB)`, 'success');
        break;
      }

      case 'ps':
        if (scripts.length === 0) {
            log("No active processes running.", 'info');
        } else {
            log("PID    | SCRIPT          | TARGET          | RAM  | PROGRESS", 'info');
            log("-------+-----------------+-----------------+------+-----------", 'info');
            scripts.forEach(s => {
                const targetName = nodes[s.targetId]?.hostname || 'UNKNOWN';
                const pid = s.id.slice(-6);
                const progress = Math.floor(s.progress * 100);
                const bar = `[${'='.repeat(Math.floor(progress/10))}${' '.repeat(10 - Math.floor(progress/10))}]`;
                log(`${pid} | ${s.filename.padEnd(15)} | ${targetName.padEnd(15)} | ${s.ramUsage}GB | ${bar} ${progress}%`, 'info');
            });
        }
        break;

      case 'kill': {
        const pidStr = args[0];
        if (!pidStr) { log("Usage: kill [pid]", 'error'); return; }
        const scriptToKill = scripts.find(s => s.id.endsWith(pidStr));
        if (scriptToKill) {
            setScripts((prev: RunningScript[]) => prev.filter(s => s.id !== scriptToKill.id));
            setNodes((prev: { [id: string]: Server }) => ({
                ...prev,
                [scriptToKill.serverId]: { 
                    ...prev[scriptToKill.serverId], 
                    ramUsed: Math.max(0, prev[scriptToKill.serverId].ramUsed - scriptToKill.ramUsage) 
                }
            }));
            log(`Terminated process ${scriptToKill.id}`, 'warning');
        } else {
            log(`Process ${pidStr} not found.`, 'error');
        }
        break;
      }

      case 'killall': {
        const killTarget = args[0]; 
        setScripts((prev: RunningScript[]) => {
            const toKill = killTarget ? prev.filter(s => s.filename === killTarget) : prev;
            const freedRamByServer: {[key: string]: number} = {};
            toKill.forEach(s => {
                freedRamByServer[s.serverId] = (freedRamByServer[s.serverId] || 0) + s.ramUsage;
            });
            
            setNodes((currentNodes: { [id: string]: Server }) => {
                const nextNodes = { ...currentNodes };
                Object.entries(freedRamByServer).forEach(([sId, ram]) => {
                    if (nextNodes[sId]) {
                        nextNodes[sId] = { ...nextNodes[sId], ramUsed: Math.max(0, nextNodes[sId].ramUsed - ram) };
                    }
                });
                return nextNodes;
            });
            
            return prev.filter(s => killTarget ? s.filename !== killTarget : false);
        });
        log(killTarget ? `Terminated all ${killTarget} processes.` : "Terminated all processes.", 'warning');
        break;
      }

      case 'check': {
         const checkPid = args[0];
         if (!checkPid) { log("Usage: check [pid]", 'error'); return; }
         const s = scripts.find(s => s.id.endsWith(checkPid));
         if (!s) { log(`Process ${checkPid} not found.`, 'error'); return; }
         log(`--- PROCESS ${s.id.slice(-6)} ---`, 'info');
         log(`Script: ${s.filename}`, 'info');
         log(`Target: ${nodes[s.targetId]?.hostname}`, 'info');
         log(`RAM:    ${s.ramUsage}GB`, 'info');
         log(`Task:   ${s.type}`, 'info');
         break;
      }

      default:
        log(`Command '${cmd}' not found.`, 'error');
    }
  }, [addLog, getCurrentServer, player.username, player.programs, nodes, setMainSession, setNodes, setEditingFile, scripts, setScripts, setActiveTab, handleOpenPort]);

  const handleHistoryUpdate = useCallback((newHistory: string[]) => {
    setMainSession((prev: TerminalSession) => ({ ...prev, history: newHistory }));
  }, [setMainSession]);

  const handleSaveFile = useCallback((name: string, content: string) => {
      setNodes((prev: { [id: string]: Server }) => {
          const s = prev[mainSession.serverId];
          const newFiles = s.files.filter((f: any) => f.name !== name);
          const type = name.endsWith('.txt') ? 'text' : 'script';
          newFiles.push({ name, content, type });
          return {
              ...prev,
              [s.id]: { ...s, files: newFiles }
          };
      });
      addLog(`File ${name} saved.`, 'success', 'SYS');
      setEditingFile(null);
      setActiveTab(GameTab.TERMINAL);
  }, [mainSession, addLog, setNodes, setEditingFile, setActiveTab]);

  // --- Render ---

  return (
    <div className="flex h-screen w-screen bg-[#050505] text-gray-300 overflow-hidden select-none">
      
      {/* LEFT SIDEBAR: Stats & Nav */}
      <div className="w-64 flex flex-col border-r border-[#262626] bg-[#0a0a0a]">
        <div className="p-4 border-b border-[#262626]">
          <h1 className="text-xl font-bold text-green-500 tracking-wider">NET.EXPANSE</h1>
          <div className="text-xs text-gray-500">v2.0.0-BETA</div>
        </div>

        <div className="p-4 space-y-4">
          <div className="space-y-1">
            <div className="text-xs text-gray-500 uppercase">Operative</div>
            <div className="font-mono text-green-400 font-bold">{player.username}</div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Credits</span>
              <span className="text-yellow-400 font-mono">${player.credits.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Hacking</span>
              <span className="text-blue-400 font-mono">Lv.{player.hackingSkill}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Exp</span>
              <span className="text-white font-mono">{player.experience.toLocaleString()}</span>
            </div>
             <div className="flex justify-between text-sm">
              <span className="text-gray-500">Home RAM</span>
              <span className="text-white font-mono">{nodes[player.homeServerId]?.maxRam}GB</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto mt-4">
          <button 
            onClick={() => setActiveTab(GameTab.TERMINAL)}
            className={`w-full text-left px-4 py-3 flex items-center space-x-3 hover:bg-[#1a1a1a] transition-colors ${activeTab === GameTab.TERMINAL ? 'border-l-2 border-green-500 bg-[#151515] text-green-500' : ''}`}
          >
            <TerminalIcon size={18} />
            <span>Terminal</span>
          </button>
          
          <button 
             onClick={() => setActiveTab(GameTab.MULTIPLAYER)}
             className={`w-full text-left px-4 py-3 flex items-center space-x-3 hover:bg-[#1a1a1a] transition-colors ${activeTab === GameTab.MULTIPLAYER ? 'border-l-2 border-green-500 bg-[#151515] text-green-500' : ''}`}
          >
            <Trophy size={18} />
            <span>Leaderboard</span>
          </button>

          <button 
             onClick={() => setActiveTab(GameTab.STATS)}
             className={`w-full text-left px-4 py-3 flex items-center space-x-3 hover:bg-[#1a1a1a] transition-colors ${activeTab === GameTab.STATS ? 'border-l-2 border-green-500 bg-[#151515] text-green-500' : ''}`}
          >
            <Globe size={18} />
            <span>World Status</span>
          </button>

           <div className="px-4 py-2 mt-4 text-xs font-bold text-gray-600 uppercase flex justify-between items-center">
             <span>Active Processes</span>
             <span className="text-[10px] bg-gray-800 px-1 rounded">{scripts.length}</span>
           </div>
           <div className="px-2 space-y-2 overflow-y-auto max-h-64">
             {scripts.map(s => (
               <div key={s.id} className="bg-[#111] p-2 rounded border border-[#222]">
                 <div className="flex justify-between text-xs mb-1">
                    <span className="text-blue-400">{s.filename}</span>
                    <span className="text-gray-500">{nodes[s.targetId]?.hostname}</span>
                 </div>
                 <div className="h-1 w-full bg-[#222] rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 transition-all duration-200" style={{ width: `${s.progress * 100}%` }}></div>
                 </div>
               </div>
             ))}
             {scripts.length === 0 && <div className="text-xs text-gray-600 px-2">No active scripts</div>}
           </div>

        </nav>
      </div>

      {/* CENTER: Main Content */}
      <div className="flex-1 flex flex-col relative">
        <header className="h-12 border-b border-[#262626] flex items-center px-4 justify-between bg-[#0a0a0a]">
          <div className="flex items-center space-x-2 text-sm text-gray-400">
             <Network size={16} />
             <span>Location:</span>
             <span className="text-white font-mono font-bold">{nodes[mainSession.serverId]?.hostname}</span>
             <span className="text-xs text-gray-600">({nodes[mainSession.serverId]?.ip})</span>
          </div>
          <div className="flex items-center space-x-4">
             {nodes[mainSession.serverId]?.hasRootAccess && <span className="text-xs text-green-500 font-bold border border-green-500 px-1 rounded">ROOT</span>}
             {nodes[mainSession.serverId]?.isGateway && <span className="text-xs text-purple-500 font-bold border border-purple-500 px-1 rounded">GATEWAY</span>}
          </div>
        </header>

        <main className="flex-1 overflow-hidden relative flex flex-col">
          {activeTab === GameTab.TERMINAL && (
            <div className="flex-1 relative">
                <Terminal 
                  player={player} 
                  server={nodes[mainSession.serverId]} 
                  logs={mainSession.logs}
                  history={mainSession.history}
                  onCommand={handleCommand} 
                  onHistoryUpdate={handleHistoryUpdate}
                  isReadOnly={false} // Main terminal is always interactive
                />
            </div>
          )}

          {activeTab === GameTab.EDITOR && editingFile && (
            <ScriptEditor 
              initialContent={editingFile.content}
              filename={editingFile.name}
              onSave={handleSaveFile}
              onClose={() => setActiveTab(GameTab.TERMINAL)}
            />
          )}

          {activeTab === GameTab.MULTIPLAYER && (
             <div className="p-8 h-full overflow-y-auto bg-black/90">
                <h2 className="text-3xl font-bold text-yellow-500 mb-8 flex items-center tracking-wider">
                    <Trophy className="mr-3" size={32}/> GLOBAL OPERATIVE RANKINGS
                </h2>
                
                <div className="grid grid-cols-1 gap-8">
                    {/* Leaderboard Table */}
                    <div className="bg-[#111] border border-[#333] rounded-lg overflow-hidden shadow-2xl">
                        <div className="bg-[#1a1a1a] p-4 border-b border-[#333] flex justify-between items-center">
                            <h3 className="text-lg font-bold text-white">Top Operatives</h3>
                            <span className="text-xs text-green-500 animate-pulse">● LIVE UPDATES</span>
                        </div>
                        <div className="p-0">
                           <table className="w-full text-left border-collapse">
                               <thead>
                                   <tr className="bg-[#0f0f0f] text-gray-500 text-xs uppercase tracking-wider">
                                       <th className="p-4 font-medium border-b border-[#262626]">Rank</th>
                                       <th className="p-4 font-medium border-b border-[#262626]">Operative</th>
                                       <th className="p-4 font-medium border-b border-[#262626]">Faction</th>
                                       <th className="p-4 font-medium border-b border-[#262626]">Level</th>
                                       <th className="p-4 font-medium border-b border-[#262626] text-right">Reputation</th>
                                   </tr>
                               </thead>
                               <tbody>
                                   {otherUsers
                                     .sort((a, b) => b.reputation - a.reputation)
                                     .map((u, idx) => {
                                        let rankColor = "text-gray-400";
                                        let rowBg = "hover:bg-[#151515]";
                                        let icon = null;

                                        if (idx === 0) { 
                                          rankColor = "text-yellow-400"; 
                                          rowBg = "bg-yellow-900/10 hover:bg-yellow-900/20"; 
                                          icon = <Trophy size={14} className="text-yellow-500 mr-2 inline" />;
                                        } else if (idx === 1) { 
                                          rankColor = "text-gray-300"; 
                                          rowBg = "bg-gray-800/20 hover:bg-gray-800/30"; 
                                        } else if (idx === 2) { 
                                          rankColor = "text-orange-400"; 
                                          rowBg = "bg-orange-900/10 hover:bg-orange-900/20"; 
                                        }

                                        return (
                                           <tr key={u.id} className={`border-b border-[#222] transition-colors ${rowBg}`}>
                                               <td className="p-4 font-mono font-bold text-lg text-center w-16">
                                                   <span className={rankColor}>#{idx + 1}</span>
                                               </td>
                                               <td className="p-4">
                                                   <div className="flex items-center">
                                                       {icon}
                                                       <span className={`font-bold ${u.isOnline ? 'text-white' : 'text-gray-500'}`}>{u.username}</span>
                                                       {u.isOnline && <span className="ml-2 w-2 h-2 bg-green-500 rounded-full shadow-[0_0_5px_#22c55e]"></span>}
                                                   </div>
                                               </td>
                                               <td className="p-4 text-sm text-gray-400 font-mono">[{u.faction}]</td>
                                               <td className="p-4 text-sm text-blue-400 font-mono">Lv.{u.level}</td>
                                               <td className="p-4 text-right font-mono text-yellow-500 font-bold">{u.reputation.toLocaleString()}</td>
                                           </tr>
                                        );
                                   })}
                               </tbody>
                           </table>
                        </div>
                    </div>
                    
                    <div className="bg-[#111] border border-[#333] p-4 rounded-lg">
                         <h3 className="text-lg font-bold text-green-400 mb-4 border-b border-[#333] pb-2 flex items-center">
                            <Shield className="mr-2" size={18}/> Your Ranking
                        </h3>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-gray-500">Current Rank: <span className="text-white font-bold text-lg ml-2">#UNRANKED</span></span>
                            <span className="text-gray-500">Reputation: <span className="text-yellow-500 font-mono font-bold ml-2">0</span></span>
                        </div>
                        <div className="mt-4 p-3 bg-blue-900/20 border border-blue-900/50 rounded text-xs text-blue-400 flex items-start">
                             <Eye size={14} className="mr-2 flex-shrink-0 mt-0.5" />
                             Tip: Monitor global network events in the "NetWatch Feed" terminal tab to track rival operative activity.
                        </div>
                    </div>
                </div>
             </div>
          )}
          
          {activeTab === GameTab.STATS && (
            <WorldStatus 
              nodes={nodes} 
              player={player} 
              scripts={scripts} 
              currentServerId={mainSession.serverId || 'home'}
            />
          )}
        </main>
        
        {/* HUD Status Bar */}
        <footer className="h-8 border-t border-[#262626] bg-[#0a0a0a] flex items-center px-4 justify-between text-[10px] font-mono text-gray-500 select-none z-10">
           <div className="flex items-center space-x-4 md:space-x-6">
              <div className="flex items-center space-x-2 text-green-500">
                  <Activity size={12} />
                  <span className="tracking-wider font-bold hidden sm:inline">ONLINE</span>
              </div>
              
              <div className="flex items-center space-x-2 text-yellow-500">
                  <span className="font-bold">$</span>
                  <span>{player.credits.toLocaleString()}</span>
              </div>

              <div className="flex items-center space-x-2 text-blue-400">
                  <Shield size={12} />
                  <span>Lv.{player.hackingSkill}</span>
              </div>

              <div className="h-4 w-px bg-[#333] mx-2 hidden md:block"></div>

              <div className="flex items-center space-x-2 hidden md:flex">
                  <Wifi size={12} />
                  <span>{Math.floor(24 + Math.random() * 5)}ms</span>
              </div>
              <div className="flex items-center space-x-2 hidden lg:flex">
                  <Cpu size={12} />
                  <span>{Math.min(100, (scripts.length * 2.5) + (Math.random() * 2)).toFixed(1)}%</span>
              </div>
              <div className="flex items-center space-x-2 text-purple-400">
                  <HardDrive size={12} />
                  <span>{nodes[mainSession.serverId]?.ramUsed.toFixed(1)} / {nodes[mainSession.serverId]?.maxRam} GB</span>
              </div>
           </div>
           
           <div className="flex items-center space-x-6">
               <div className="flex items-center space-x-2">
                   <span className="text-gray-600">THREAT:</span>
                   <span className={nodes[mainSession.serverId]?.securityLevel > 10 ? "text-red-500 font-bold" : "text-green-500"}>
                       {nodes[mainSession.serverId]?.securityLevel.toFixed(2)}
                   </span>
               </div>
               <span className="text-gray-700 hidden sm:inline">BUILD v2.0.0</span>
           </div>
        </footer>
      </div>

      {/* RIGHT: Quick Info */}
      <div className="w-8 border-l border-[#262626] bg-[#0a0a0a] flex flex-col items-center py-4 space-y-4">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <Wifi size={14} className="text-gray-600" />
          <Database size={14} className="text-gray-600" />
          <Shield size={14} className="text-gray-600" />
      </div>

    </div>
  );
}