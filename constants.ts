export const COLORS = {
  primary: '#22c55e', // green-500
  secondary: '#3b82f6', // blue-500
  danger: '#ef4444', // red-500
  warning: '#eab308', // yellow-500
  background: '#050505',
  panel: '#0a0a0a',
  border: '#262626'
};

export const CONSTANTS = {
  tickRate: 200, // ms
  baseHackTime: 2000,
  baseGrowTime: 4000,
  baseWeakenTime: 6000,
  serverPrefix: 'node',
  gatewayPrefix: 'bridge',
  baseScriptRamCost: 2.0 // GB per thread
};

// Generic tools
export const INITIAL_PROGRAMS = ['NetScan.exe', 'Link.exe'];

export const MARKET_ITEMS = {
  'SSH-Crack.exe': { price: 50000, description: 'Bypasses SSH encryption.', type: 'program' },
  'FTP-Bypass.exe': { price: 150000, description: 'Bypasses FTP protocols.', type: 'program' },
  'SMTP-Override.exe': { price: 500000, description: 'Overrides SMTP rules.', type: 'program' },
  'HTTP-Exploit.exe': { price: 3000000, description: 'Exploits HTTP vulnerabilities.', type: 'program' },
  'SQL-Injector.exe': { price: 25000000, description: 'Injects malicious SQL commands.', type: 'program' },
  'RAM-Upgrade': { price: 10000, description: 'Upgrade Node RAM (x2).', type: 'upgrade' }
};

export const HELP_TEXT = `
  SYSTEM INTERFACE v2.0
  ---------------------
  help            : Show this message
  scan            : Scan connected nodes (Req: NetScan.exe)
  link [host]     : Connect to a node (Req: Link.exe)
  analyze         : Analyze current node security & RAM
  breach          : Attempt to gain root access
  ls              : List files
  cat [file]      : Read file
  nano [file]     : Edit script
  rm [file]       : Delete file
  run [file] [tg] : Execute script (Costs RAM)
  ps              : List running processes
  kill [pid]      : Terminate a process (Frees RAM)
  killall [name]  : Terminate all (or specific)
  check [pid]     : Inspect process details
  home            : Return to root node
  
  BLACK MARKET:
  ------------
  market          : List available software/upgrades
  buy [item]      : Purchase an item using credits
  
  EXPLOIT TOOLS:
  -------------
  openssh         : Crack SSH Port (Req: SSH-Crack.exe)
  openftp         : Bypass FTP Port (Req: FTP-Bypass.exe)
  opensmtp        : Override SMTP Port (Req: SMTP-Override.exe)
  openhttp        : Exploit HTTP Port (Req: HTTP-Exploit.exe)
  opensql         : Inject SQL Port (Req: SQL-Injector.exe)
`;