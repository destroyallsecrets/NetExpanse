import { MultiplayerUser, LogEntry, Server } from '../types';

const FACTIONS = ['DedSec', 'Anonymous', 'BlackWatch', 'NetRunners', 'TheInstitute'];
const USER_NAMES = ['ZeroCool', 'AcidBurn', 'CrashOverride', 'CerealKiller', 'LordNikon', 'Phantom', 'Ghost', 'Viper'];
const CHAT_MESSAGES = [
    "Anyone found the gateway to Sector 7 yet?",
    "Trading encrypted keys for credits, DM me.",
    "GlobalDynamics is increasing security on node-alpha clusters.",
    "LFM for a coordinated breach on the mainframe.",
    "Just unlocked the new recursive script algorithms!",
    "Watch out, NetWatch tracers are active in the void sector.",
    "Buying RAM upgrades, price negotiable.",
    "Who is top of the leaderboard? That reputation gain is insane."
];

export function generateBots(count: number): MultiplayerUser[] {
  return Array.from({ length: count }).map((_, i) => ({
    id: `user-${i}`,
    username: USER_NAMES[i % USER_NAMES.length] + Math.floor(Math.random() * 100),
    level: Math.floor(Math.random() * 100) + 1,
    isOnline: Math.random() > 0.3,
    faction: FACTIONS[Math.floor(Math.random() * FACTIONS.length)],
    reputation: Math.floor(Math.random() * 5000)
  }));
}

export function simulateMultiplayerEvent(
  users: MultiplayerUser[], 
  nodes: { [id: string]: Server },
  setNodes: (nodes: { [id: string]: Server }) => void,
  addLog: (message: string, type: LogEntry['type'], source: string) => void
) {
  // 5% chance per tick (approx once every 4 seconds at 200ms tick)
  if (Math.random() > 0.05) return; 

  const activeUsers = users.filter(u => u.isOnline);
  if (activeUsers.length === 0) return;

  const user = activeUsers[Math.floor(Math.random() * activeUsers.length)];
  
  // 20% Chance for a Chat Message (Operative Channel)
  if (Math.random() < 0.2) {
      const msg = CHAT_MESSAGES[Math.floor(Math.random() * CHAT_MESSAGES.length)];
      addLog(`[${user.faction}] ${user.username}: ${msg}`, 'info', 'GLOBAL');
      return;
  }

  // Network Hack Action
  const serverIds = Object.keys(nodes).filter(id => id !== 'home'); 
  if (serverIds.length === 0) return;

  const targetId = serverIds[Math.floor(Math.random() * serverIds.length)];
  const target = nodes[targetId];

  const newNodes = { ...nodes };
  const targetNode = { ...target };
  
  const actionRoll = Math.random();
  let logMessage = '';
  let logType: LogEntry['type'] = 'network';

  if (actionRoll < 0.33) {
    const stealPercent = 0.02 + (Math.random() * 0.05);
    const stolenAmount = Math.floor(targetNode.moneyAvailable * stealPercent);
    
    if (stolenAmount > 0) {
        targetNode.moneyAvailable = Math.max(0, targetNode.moneyAvailable - stolenAmount);
        targetNode.securityLevel = Math.min(100, targetNode.securityLevel + 0.5);
        logMessage = `breached ${targetNode.hostname}, siphoning $${stolenAmount.toLocaleString()}.`;
    } else {
        logMessage = `failed breach attempt on ${targetNode.hostname}.`;
    }
  } else if (actionRoll < 0.66) {
    const growPercent = 1.05 + (Math.random() * 0.1);
    targetNode.moneyAvailable = Math.min(targetNode.maxMoney, targetNode.moneyAvailable * growPercent);
    targetNode.securityLevel = Math.min(100, targetNode.securityLevel + 1);
    logMessage = `deployed resource enhancers on ${targetNode.hostname}.`;
  } else {
    const weakenAmount = 2 + (Math.random() * 3);
    targetNode.securityLevel = Math.max(targetNode.minSecurity, targetNode.securityLevel - weakenAmount);
    logMessage = `executed security suppression on ${targetNode.hostname}.`;
  }

  newNodes[targetId] = targetNode;
  setNodes(newNodes);

  addLog(
    `[${user.faction}] ${user.username} ${logMessage}`,
    logType,
    'NET-WATCH'
  );
}