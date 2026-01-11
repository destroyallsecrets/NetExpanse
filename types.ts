export interface SystemFile {
  name: string;
  content: string;
  type: 'script' | 'text' | 'executable';
}

export interface Server {
  id: string;
  hostname: string;
  ip: string;
  securityLevel: number;
  minSecurity: number;
  moneyAvailable: number;
  maxMoney: number;
  portsRequired: number;
  portsOpen: number;
  hasRootAccess: boolean;
  requiredHackingSkill: number;
  files: SystemFile[];
  connectedTo: string[]; // IDs of connected servers
  depth: number;
  isGateway: boolean; // Unlocks new worlds
  organization: string;
  openPortFlags?: string[];
  maxRam: number; // in GB
  ramUsed: number; // in GB
  geolocation: string; // New: Flavour location
  description: string; // New: Procedural description
}

export interface Player {
  hackingSkill: number;
  credits: number;
  experience: number;
  programs: string[];
  homeServerId: string;
  username: string;
}

export interface TerminalSession {
  id: string;
  name: string;
  serverId: string;
  logs: LogEntry[];
  history: string[];
  isRemovable: boolean;
  type: 'interactive' | 'feed';
}

export interface RunningScript {
  id: string;
  filename: string;
  args: string[];
  serverId: string;
  targetId: string;
  threads: number;
  startTime: number;
  duration: number;
  type: 'WEAKEN' | 'GROW' | 'SIPHON' | 'ANALYZE';
  progress: number; // 0 to 1
  ramUsage: number;
}

export interface LogEntry {
  timestamp: number;
  source: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning' | 'network';
}

export enum GameTab {
  TERMINAL = 'TERMINAL',
  EDITOR = 'EDITOR',
  NETWORK = 'NETWORK',
  MULTIPLAYER = 'MULTIPLAYER',
  STATS = 'STATS'
}

export interface MultiplayerUser {
  id: string;
  username: string;
  level: number;
  isOnline: boolean;
  faction: string;
  reputation: number;
}