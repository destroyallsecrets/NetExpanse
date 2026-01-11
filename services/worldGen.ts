import { Server, SystemFile } from '../types';

const PREFIXES = ['alpha', 'beta', 'gamma', 'delta', 'omega', 'prime', 'nexus', 'core', 'void', 'flux', 'cipher', 'zero'];
const SUFFIXES = ['sys', 'net', 'grid', 'link', 'node', 'host', 'server', 'db', 'cache', 'vault', 'relay', 'matrix'];
const CORPS = ['OmniCorp', 'GlobalDynamics', 'NetSec', 'CyberDyne', 'MassiveDynamic', 'Hooli', 'Initech', 'Sovereign', 'Apeiron', 'Chimera'];
const CITIES = ["Neo-Tokyo", "New York Prime", "Sector 7", "Undercity", "Orbital Station Alpha", "Mars Colony", "Silicon Valley", "Cyber-London", "Night City", "The Sprawl", "Hong Kong Revamped", "Berlin-X", "Lunar Outpost", "Deep Sea Data Haven"];
const SERVER_TYPES = ["Datacenter", "Relay", "Mainframe", "Workstation", "Cloud Node", "Quantum Cluster", "Edge Server", "Storage Array", "AI Core"];

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateIP() {
  return `${randomInt(1, 255)}.${randomInt(0, 255)}.${randomInt(0, 255)}.${randomInt(1, 254)}`;
}

function generateHostname(depth: number) {
  const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
  const suffix = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
  return `${prefix}-${suffix}-${randomInt(10, 99)}`;
}

function generateDescription(org: string, type: string) {
  const templates = [
    `A ${type.toLowerCase()} operated by ${org}, handling regional data traffic.`,
    `A high-security ${type.toLowerCase()} storing sensitive assets for ${org}.`,
    `An experimental ${type.toLowerCase()} running prototype algorithms.`,
    `A forgotten ${type.toLowerCase()} in the ${org} subnet, gathering digital dust.`,
    `A primary ${type.toLowerCase()} routing heavy traffic for the local sector.`,
    `A heavily encrypted ${type.toLowerCase()} requiring advanced decryption protocols.`
  ];
  return templates[Math.floor(Math.random() * templates.length)];
}

export function createServer(
  id: string,
  depth: number,
  connectedTo: string[] = [],
  isGateway: boolean = false
): Server {
  const isHome = id === 'home';
  
  // Difficulty scaling based on depth
  const baseSecurity = isHome ? 0 : Math.max(1, depth * 5 + randomInt(-2, 5));
  const baseMoney = isHome ? 0 : Math.max(0, depth * 15000 + randomInt(0, 60000));
  
  // RAM Scaling
  const ramChoices = [4, 8, 16, 32, 64, 128, 256, 512];
  const maxRam = isHome ? 8 : (Math.random() > 0.6 ? ramChoices[Math.min(ramChoices.length - 1, Math.floor(depth / 1.5))] : 0);

  const starterFiles: SystemFile[] = isHome ? [{
    name: 'auto-hack.js',
    type: 'script',
    content: '// Usage: run auto-hack.js [target]\nsiphon target'
  }] : [];

  const org = isHome ? 'Operative' : CORPS[Math.floor(Math.random() * CORPS.length)];
  const location = isHome ? 'Unknown Origin' : CITIES[Math.floor(Math.random() * CITIES.length)];
  const sType = SERVER_TYPES[Math.floor(Math.random() * SERVER_TYPES.length)];
  const desc = isHome ? "Your primary terminal and command center." : generateDescription(org, sType);

  return {
    id,
    hostname: isHome ? 'root-terminal' : generateHostname(depth),
    ip: isHome ? '127.0.0.1' : generateIP(),
    securityLevel: baseSecurity,
    minSecurity: Math.max(1, Math.floor(baseSecurity / 3)),
    moneyAvailable: baseMoney,
    maxMoney: baseMoney * randomInt(2, 5),
    portsRequired: isHome ? 0 : Math.min(5, Math.floor(depth / 1.5)),
    portsOpen: 0,
    hasRootAccess: isHome,
    requiredHackingSkill: isHome ? 1 : depth * 15,
    files: starterFiles,
    connectedTo,
    depth,
    isGateway,
    organization: org,
    openPortFlags: [],
    maxRam,
    ramUsed: 0,
    geolocation: location,
    description: desc
  };
}

export function generateCluster(centerId: string, depth: number, count: number): Server[] {
  const servers: Server[] = [];
  
  for (let i = 0; i < count; i++) {
    const id = `node-${depth}-${i}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const isGateway = i === count - 1 && Math.random() > 0.4; // Chance for a gateway to deeper levels
    const server = createServer(id, depth + 1, [centerId], isGateway);
    servers.push(server);
  }
  
  return servers;
}

export const INITIAL_WORLD = {
  'home': createServer('home', 0, ['public-relay'], false),
  'public-relay': {
    ...createServer('public-relay', 1, ['home', 'market-cache'], false),
    hostname: 'public-relay',
    moneyAvailable: 1000,
    maxMoney: 5000,
    requiredHackingSkill: 1,
    portsRequired: 0,
    maxRam: 4, 
    organization: "GlobalDynamics",
    geolocation: "Neo-Tokyo",
    description: "A public facing network relay. Minimal security."
  },
  'market-cache': {
    ...createServer('market-cache', 1, ['public-relay'], false),
    portsRequired: 0,
    maxRam: 8,
    organization: "OmniCorp",
    geolocation: "Sector 7",
    description: "A generic retail cache node. Often used for practice."
  }
};