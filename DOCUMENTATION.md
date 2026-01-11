# NetExpanse Application Documentation

**Version:** 2.0.0-BETA  
**Engine:** React 19 / TypeScript / TailwindCSS  
**Persistence:** LocalStorage

## 1. Executive Summary
NetExpanse is a browser-based, cyberpunk incremental RPG inspired by *Bitburner*. It simulates a terminal interface where players act as operatives infiltrating an infinite, procedurally generated network. The application combines text-based command-line interactions with graphical dashboards for status monitoring and simulated multiplayer competition.

## 2. Core Systems Architecture

### 2.1 Game Loop & Time
The application runs on a **200ms tick rate** (defined in `constants.ts`).
- **Script Processing:** Every tick, active scripts progress towards completion based on their duration.
- **Multiplayer Simulation:** Every tick, there is a probability calculation to trigger background events from bot users (chat messages or network hacks).
- **Auto-Save:** Game state is persisted to the browser's `localStorage` every 5 seconds.

### 2.2 Infinite Procedural World Generation
The game world relies on a recursive node generation system (`services/worldGen.ts`).
- **Structure:** The network starts at `home` connected to a `public-relay`.
- **Gateways:** Specific servers are flagged as "Gateways." When a player gains root access to a gateway, it triggers the generation of a new cluster of servers.
- **Scaling:** Server security, money, and encryption strength scale mathematically based on the `depth` (distance from home).
- **Flavor:** Servers are assigned procedural organizations, server types (e.g., Mainframe, Relay), and geolocations (e.g., Neo-Tokyo, Sector 7).

### 2.3 Simulated Multiplayer
The application features a "agenic-multiplayer" environment (`services/multiplayer.ts`).
- **Bot Generation:** The system generates 8 rival operatives with varying factions, levels, and reputations.
- **Live Events:** Bots perform actions on the network (breaching, growing, weakening) which affect the `WorldStatus` logs.
- **Leaderboard:** A graphical leaderboard tracks the player's reputation against these bots.

## 3. Gameplay Mechanics

### 3.1 Hacking Mechanics (The Loop)
The core gameplay loop revolves around three primary operations interacting with server variables:
1.  **WEAKEN:** Lowers the `securityLevel` of a target server. Lower security increases the success rate of other operations.
2.  **GROW:** Increases the `moneyAvailable` on a server.
3.  **SIPHON:** Steals a percentage of money from the server and transfers it to the player. Raises security slightly.

### 3.2 Security & Ports
Servers are locked behind ports.
- **Port Openers:** Programs like `SSH-Crack.exe` and `FTP-Bypass.exe` must be purchased to open specific ports.
- **NUKE/Breach:** Once enough ports are open (determined by `portsRequired`), the `breach` command grants Root Access.
- **Root Access:** Required to run scripts against a target server.

### 3.3 Scripting Engine
The application simulates a scripting environment.
- **Editor:** A visual text editor (`nano`) allows writing files.
- **Logic:** The execution engine reads the file content for keywords to determine behavior:
    - Content containing "siphon" -> Executes **SIPHON** logic.
    - Content containing "grow" -> Executes **GROW** logic.
    - Content containing "weaken" -> Executes **WEAKEN** logic.
- **RAM Usage:** Running scripts consumes RAM on the host server. The player must manage RAM usage (`free` vs `used`) to optimize efficiency.

## 4. Terminal Command Reference

The `Terminal.tsx` component handles command parsing. The following commands are implemented in `App.tsx`:

| Command | Arguments | Description |
| :--- | :--- | :--- |
| `scan` / `probe` | None | Lists all servers connected to the current node. |
| `link` / `connect` | `[hostname]` | Connects to a specific server. |
| `home` | None | Instantly returns to the `home` server. |
| `analyze` | None | Displays detailed stats (Security, Money, RAM, Organization) of the current server. |
| `ls` | None | Lists files on the current server. |
| `cat` | `[filename]` | Displays the contents of a file. |
| `nano` | `[filename]` | Opens the graphical script editor. |
| `rm` | `[filename]` | Deletes a file. |
| `market` | None | Lists purchasable programs and upgrades. |
| `buy` | `[item]` | Purchases an item using credits. |
| `run` | `[script] [target]` | Executes a script. Costs RAM. |
| `ps` | None | Lists all active processes (PID, RAM usage, progress). |
| `kill` | `[pid]` | Terminates a specific process, freeing RAM. |
| `killall` | `[name/opt]` | Terminates all processes (or all of a specific script name). |
| `check` | `[pid]` | Inspects details of a running process. |
| `breach` | None | Attempts to gain Root Access. Requires open ports and hacking skill. |

**Exploit Commands:**
- `openssh`, `openftp`, `opensmtp`, `openhttp`, `opensql`: Use purchased programs to open specific ports on the current server.

## 5. User Interface (UI)

The UI is divided into a three-pane layout:

1.  **Sidebar (Left):**
    - **Stats:** Real-time display of Credits, Hacking Skill, EXP, and Home RAM.
    - **Navigation:** Buttons to switch between Terminal, Leaderboard, and World Status.
    - **Process Manager:** A mini-list of active scripts.

2.  **Main Viewport (Center):**
    - **Terminal:** The primary interactive CLI. Supports command history and colored logging.
    - **Editor:** Overlay for text editing.
    - **Leaderboard:** Table of rival operatives.
    - **World Status:** Visual dashboard showing global network metrics and node topology.

3.  **HUD (Bottom):**
    - Displays connectivity status, current threat level, and build version.

## 6. Development Status

### Implemented Features
- [x] Full filesystem simulation (create, read, update, delete).
- [x] Recursive network traversal and infinite generation.
- [x] Economy (Hacking money -> Buying upgrades).
- [x] RAM management system.
- [x] XP and Leveling system.
- [x] Simulated multiplayer chat and events.

### Future Scalability
- The `Server` interface supports adding new properties (`geolocation`, `organization`) easily.
- The `worldGen` service is decoupled, allowing for different generation algorithms.
- The command switch in `App.tsx` can be modularized into a command pattern for easier extension.
