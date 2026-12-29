(() => {
    'use strict';

    // Exact preset palette from ClickGUIModule.java
    const PRESET_COLORS = [
        { name: 'Coral', hex: '#E87454' },
        { name: 'Sky Blue', hex: '#4FC3F7' },
        { name: 'Green', hex: '#81C784' },
        { name: 'Orange', hex: '#FF8A65' },
        { name: 'Purple', hex: '#BA68C8' },
        { name: 'Yellow', hex: '#FFD54F' },
        { name: 'Red', hex: '#FF6B6B' },
        { name: 'Teal', hex: '#4DB6AC' },
        { name: 'White', hex: '#FFFFFF' },
    ];

    const TABS = [
        { id: 'Combat', icon: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>' },
        { id: 'Movement', icon: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>' },
        { id: 'Player', icon: '<circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/>' },
        { id: 'Render', icon: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>' },
        { id: 'Misc', icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' },
    ];

    const CONFIG_ICONS = ['💎', '🟩', '🟨', '🟥', '🟪', '🧱', '🛏️', '🧨', '📦', '🛡️', '⚔️', '🔮', '🧊', '🌟', '🔥', '👑'];

    const STORAGE_CONFIGS = 'osiris-preview-configs-v2';
    const STORAGE_STATE = 'osiris-preview-state-v2';

    const FONT_CSS_MAP = {
        'Product Sans': 'product-sans',
        'Product Sans Medium': 'product-sans',
        'Nunito': 'nunito',
        'Tenacity': 'tenacity',
        'Tenacity Bold': 'tenacity',
        'SF Pro': 'sf-pro',
        'MSDF Regular': 'msdf',
        'Minecraft': 'minecraft',
    };

    // Real Osiris modules & options pulled from github.com/thxrul/osiris
    function createInitialModules() {
        return [
            // COMBAT
            {
                id: 'AimAssist', name: 'AimAssist', tab: 'Combat', enabled: true, expanded: true, key: 'R', holdBind: false,
                desc: 'Assists your aim by subtly adjusting your view towards nearby targets when attacking.',
                suffix: (m) => m.settings.mode.value,
                settings: {
                    mode: { type: 'mode', name: 'Mode', value: 'Normal', options: ['Normal', 'Lock On'], desc: 'Standard smooth assist or stricter lock-on tracking.' },
                    hSpeed: { type: 'slider', name: 'Horizontal Speed', value: 3.0, min: 0.0, max: 10.0, step: 0.1, desc: 'Horizontal yaw tracking speed.' },
                    vSpeed: { type: 'slider', name: 'Vertical Speed', value: 0.0, min: 0.0, max: 10.0, step: 0.1, desc: 'Vertical pitch tracking speed.' },
                    smoothing: { type: 'slider', name: 'Smoothing', value: 50.0, min: 0.0, max: 100.0, step: 1, unit: '%', desc: 'Smooths rotation delta between ticks.' },
                    safeZone: { type: 'mode', name: 'Safe Zone', value: 'Torso', options: ['Head', 'Torso', 'Feet'], when: (s) => s.mode.value === 'Lock On', desc: 'Preferred hitbox region for lock-on.' },
                    noise: { type: 'bool', name: 'Noise', value: false, when: (s) => s.mode.value === 'Lock On', desc: 'Adds micro-jitter to mimic human aim.' },
                    noiseMaxYaw: { type: 'slider', name: 'Noise Max Yaw', value: 1.0, min: 0.0, max: 5.0, step: 0.1, when: (s) => s.mode.value === 'Lock On' && s.noise.value, desc: 'Maximum random yaw offset.' },
                    range: { type: 'slider', name: 'Range', value: 4.5, min: 3.0, max: 8.0, step: 0.1, desc: 'Maximum target distance in blocks.' },
                    fov: { type: 'slider', name: 'FOV', value: 90, min: 30, max: 360, step: 1, desc: 'Field-of-view cone for targeting.' },
                    weaponOnly: { type: 'bool', name: 'Weapons Only', value: true, desc: 'Only assist while holding a sword or axe.' },
                    allowTools: { type: 'bool', name: 'Allow Tools', value: false, when: (s) => s.weaponOnly.value, desc: 'Allow pickaxes and shovels to trigger assist.' },
                    botCheck: { type: 'bool', name: 'Bot Check', value: true, desc: 'Ignore anti-cheat NPC bots.' },
                    teams: { type: 'bool', name: 'Teams', value: true, desc: 'Avoid targeting teammates.' },
                },
            },
            {
                id: 'AntiBot', name: 'AntiBot', tab: 'Combat', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Filters fake NPCs and anti-cheat bots out of targeting.',
                settings: {
                    tabCheck: { type: 'bool', name: 'Tab Check', value: true, desc: 'Filter entities missing from the tab list.' },
                    ticksExisted: { type: 'slider', name: 'Ticks Existed', value: 20, min: 0, max: 100, step: 1, desc: 'Minimum age before an entity is trusted.' },
                },
            },
            {
                id: 'AntiKnockback', name: 'AntiKnockback', tab: 'Combat', enabled: false, expanded: false, key: 'V', holdBind: false,
                desc: 'Reduces or eliminates taking knockback.',
                suffix: (m) => `${Math.round(m.settings.horizontal.value)}% ${Math.round(m.settings.vertical.value)}%`,
                settings: {
                    horizontal: { type: 'slider', name: 'Horizontal', value: 0.0, min: 0.0, max: 100.0, step: 1, unit: '%', desc: 'Percentage of horizontal knockback kept.' },
                    vertical: { type: 'slider', name: 'Vertical', value: 0.0, min: 0.0, max: 100.0, step: 1, unit: '%', desc: 'Percentage of vertical knockback kept.' },
                },
            },
            {
                id: 'AutoClicker', name: 'AutoClicker', tab: 'Combat', enabled: false, expanded: false, key: 'G', holdBind: false,
                desc: 'Automatically repeats attack clicks while holding the mouse button.',
                suffix: (m) => `${m.settings.minCPS.value}-${m.settings.maxCPS.value}`,
                settings: {
                    minCPS: { type: 'slider', name: 'Min CPS', value: 8, min: 1, max: 20, step: 1, desc: 'Minimum clicks per second.' },
                    maxCPS: { type: 'slider', name: 'Max CPS', value: 12, min: 1, max: 20, step: 1, desc: 'Maximum clicks per second.' },
                    blockHit: { type: 'bool', name: 'Block Hit', value: false, desc: 'Automatically block between sword hits.' },
                    blockHitTicks: { type: 'slider', name: 'Block Hit Ticks', value: 1.5, min: 1.0, max: 20.0, step: 0.5, when: (s) => s.blockHit.value, desc: 'Duration of each block-hit cycle.' },
                    weaponsOnly: { type: 'bool', name: 'Weapons Only', value: true, desc: 'Only click when holding a weapon.' },
                    allowTools: { type: 'bool', name: 'Allow Tools', value: false, when: (s) => s.weaponsOnly.value, desc: 'Allow tools in addition to weapons.' },
                    breakBlocks: { type: 'bool', name: 'Break Blocks', value: true, desc: 'Pause clicking while mining blocks.' },
                },
            },
            {
                id: 'BlockHit', name: 'BlockHit', tab: 'Combat', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Times sword blocks around your attacks to reduce incoming damage.',
                settings: {
                    chance: { type: 'slider', name: 'Chance', value: 100, min: 0, max: 100, step: 1, unit: '%', desc: 'Chance to block-hit on attack.' },
                    delay: { type: 'slider', name: 'Delay', value: 2, min: 0, max: 10, step: 1, desc: 'Ticks between blocks.' },
                },
            },
            {
                id: 'HitSelect', name: 'HitSelect', tab: 'Combat', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Times attacks around knockback, crits, or W-taps.',
                settings: {
                    mode: { type: 'mode', name: 'Mode', value: 'Pause', options: ['Pause', 'Active'], desc: 'HitSelect timing strategy.' },
                    chance: { type: 'slider', name: 'Chance', value: 85, min: 0, max: 100, step: 1, unit: '%', desc: 'Activation chance.' },
                },
            },
            {
                id: 'Reach', name: 'Reach', tab: 'Combat', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Extends your maximum attack reach distance.',
                suffix: (m) => `${m.settings.range.value.toFixed(1)}`,
                settings: {
                    range: { type: 'slider', name: 'Range', value: 3.1, min: 3.0, max: 6.0, step: 0.05, desc: 'Maximum attack distance in blocks.' },
                    chance: { type: 'slider', name: 'Chance', value: 100, min: 0, max: 100, step: 1, unit: '%', desc: 'Percentage of hits using extended reach.' },
                },
            },
            {
                id: 'WTap', name: 'WTap', tab: 'Combat', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Briefly releases forward movement after hits to reset sprint.',
                settings: {
                    duration: { type: 'slider', name: 'Duration', value: 2, min: 1, max: 8, step: 1, desc: 'Ticks to release W after a hit.' },
                },
            },

            // MOVEMENT
            {
                id: 'Eagle', name: 'Eagle', tab: 'Movement', enabled: false, expanded: false, key: 'Z', holdBind: true,
                desc: 'Automatically sneaks near block edges while bridging.',
                settings: {
                    pitchCheck: { type: 'bool', name: 'Pitch Check', value: true, desc: 'Only sneak while looking down at blocks.' },
                    sneakDelay: { type: 'slider', name: 'Sneak Delay', value: 50, min: 0, max: 300, step: 5, unit: 'ms', desc: 'Delay before releasing sneak.' },
                },
            },
            {
                id: 'InvWalk', name: 'InvWalk', tab: 'Movement', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Lets you walk and turn while inventories or GUIs are open.',
                settings: {
                    allowSprint: { type: 'bool', name: 'Allow Sprint', value: true, desc: 'Keep sprinting inside open GUIs.' },
                    guiCheck: { type: 'bool', name: 'ClickGUI Only', value: false, desc: 'Only allow movement in Osiris screens.' },
                },
            },
            {
                id: 'KeepSprint', name: 'KeepSprint', tab: 'Movement', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Prevents attacks from canceling your sprint or slowing you down.',
                settings: {
                    slowdown: { type: 'slider', name: 'Slowdown', value: 0, min: 0, max: 100, step: 1, unit: '%', desc: 'Motion slowdown applied on hit.' },
                },
            },
            {
                id: 'MoveFix', name: 'MoveFix', tab: 'Movement', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Corrects movement keys to match silent server rotations.',
                settings: {
                    mode: { type: 'mode', name: 'Mode', value: 'Silent', options: ['Silent', 'Strict'], desc: 'Rotation correction style.' },
                },
            },
            {
                id: 'NoJumpDelay', name: 'NoJumpDelay', tab: 'Movement', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Removes the pause between consecutive jumps while holding space.',
                settings: {},
            },
            {
                id: 'NoSlow', name: 'NoSlow', tab: 'Movement', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Reduces or removes movement slowdown when blocking, eating, or shooting.',
                settings: {
                    sword: { type: 'mode', name: 'Sword', value: 'Vanilla', options: ['Vanilla', 'Hypixel', 'Blink'], desc: 'Sword block slowdown mode.' },
                    food: { type: 'bool', name: 'Food', value: true, desc: 'Apply NoSlow while eating.' },
                    bow: { type: 'bool', name: 'Bow', value: true, desc: 'Apply NoSlow while drawing a bow.' },
                },
            },
            {
                id: 'SafeWalk', name: 'SafeWalk', tab: 'Movement', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Stops you from walking off block edges without sneaking.',
                settings: {
                    blocksOnly: { type: 'bool', name: 'Blocks Only', value: true, desc: 'Only trigger while holding placeable blocks.' },
                },
            },
            {
                id: 'Sprint', name: 'Sprint', tab: 'Movement', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Keeps sprint enabled automatically while moving forward.',
                settings: {
                    omni: { type: 'bool', name: 'All Directions', value: false, desc: 'Allow sprinting sideways and backwards.' },
                },
            },

            // PLAYER
            {
                id: 'AntiFireball', name: 'AntiFireball', tab: 'Player', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Turns and swings automatically to deflect incoming fireballs.',
                settings: {
                    range: { type: 'slider', name: 'Range', value: 4.5, min: 3.0, max: 6.0, step: 0.1, desc: 'Deflection distance.' },
                },
            },
            {
                id: 'AutoTool', name: 'AutoTool', tab: 'Player', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Switches to the fastest tool for the block you are breaking.',
                settings: {
                    switchBack: { type: 'bool', name: 'Switch Back', value: true, desc: 'Return to previous slot after mining.' },
                },
            },
            {
                id: 'ChestStealer', name: 'ChestStealer', tab: 'Player', enabled: false, expanded: true, key: 'C', holdBind: false,
                desc: 'Automatically loots useful items from opened chests.',
                settings: {
                    minDelay: { type: 'slider', name: 'Min Delay', value: 1, min: 0, max: 20, step: 1, desc: 'Minimum delay between steals (ticks).' },
                    maxDelay: { type: 'slider', name: 'Max Delay', value: 2, min: 0, max: 20, step: 1, desc: 'Maximum delay between steals (ticks).' },
                    openDelay: { type: 'slider', name: 'Open Delay', value: 1, min: 0, max: 20, step: 1, desc: 'Initial wait after opening a chest.' },
                    autoClose: { type: 'bool', name: 'Auto Close', value: false, desc: 'Close the chest automatically when empty.' },
                    nameCheck: { type: 'bool', name: 'Name Check', value: true, desc: 'Only loot containers titled Chest.' },
                    hypixelMode: { type: 'bool', name: 'Hypixel Mode', value: false, desc: 'Use Hypixel-safe steal pacing.' },
                    skipTrash: { type: 'bool', name: 'Skip Trash', value: true, desc: 'Ignore junk blocks and low-tier items.' },
                    moreArmor: { type: 'bool', name: 'More Armor', value: false, desc: 'Pick up extra armor pieces.' },
                    moreSword: { type: 'bool', name: 'More Sword', value: false, desc: 'Pick up extra swords.' },
                },
            },
            {
                id: 'FastPlace', name: 'FastPlace', tab: 'Player', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Reduces right-click delay when placing blocks.',
                settings: {
                    delay: { type: 'slider', name: 'Delay', value: 1, min: 0, max: 4, step: 1, desc: 'Ticks between block placements.' },
                },
            },
            {
                id: 'InvManager', name: 'InvManager', tab: 'Player', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Sorts hotbar tools, equips best armor, and drops clutter.',
                settings: {
                    delay: { type: 'slider', name: 'Delay', value: 2, min: 0, max: 10, step: 1, desc: 'Ticks between inventory actions.' },
                    autoArmor: { type: 'bool', name: 'Auto Armor', value: true, desc: 'Automatically equip better armor.' },
                },
            },
            {
                id: 'Scaffold', name: 'Scaffold', tab: 'Player', enabled: false, expanded: true, key: 'X', holdBind: false,
                desc: 'Automatically places blocks underneath you as you walk or jump.',
                suffix: (m) => m.settings.rotations.value,
                settings: {
                    rotations: { type: 'mode', name: 'Rotations', value: 'Backwards', options: ['None', 'Default', 'Backwards', 'Sideways', 'Godbridge', 'Smooth', 'Hypixel', 'Snap'], desc: 'Rotation mode used while bridging.' },
                    moveFix: { type: 'mode', name: 'Move Fix', value: 'Silent', options: ['None', 'Silent'], desc: 'Aligns movement with scaffold rotations.' },
                    sprint: { type: 'mode', name: 'Sprint', value: 'None', options: ['None', 'Vanilla'], desc: 'Sprint behavior while placing blocks.' },
                    groundMotion: { type: 'slider', name: 'Ground Motion', value: 100, min: 0, max: 100, step: 1, unit: '%', desc: 'Ground speed multiplier.' },
                    airMotion: { type: 'slider', name: 'Air Motion', value: 100, min: 0, max: 100, step: 1, unit: '%', desc: 'Air speed multiplier.' },
                    tower: { type: 'mode', name: 'Tower', value: 'None', options: ['None', 'Vanilla', 'Extra', 'Telly'], desc: 'Fast vertical block-stacking mode.' },
                    hypixelTower: { type: 'bool', name: 'Hypixel Tower', value: false, when: (s) => s.tower.value === 'Telly', desc: 'Tune tower timing for Hypixel.' },
                    safe: { type: 'bool', name: 'Safe', value: false, when: (s) => s.tower.value === 'Telly', desc: 'Prevent stuck flags during Telly tower.' },
                    safeDelay: { type: 'slider', name: 'Safe Delay Ticks', value: 1, min: 1, max: 3, step: 1, when: (s) => s.tower.value === 'Telly' && s.safe.value, desc: 'Ticks to pause on tower retry.' },
                    keepY: { type: 'mode', name: 'Keep Y', value: 'None', options: ['None', 'Vanilla', 'Extra', 'Telly', 'Extra Telly'], desc: 'Locks placement Y level while jumping.' },
                    multiPlace: { type: 'bool', name: 'Multi Place', value: true, desc: 'Place multiple blocks per tick when needed.' },
                    safeWalk: { type: 'bool', name: 'Safe Walk', value: true, desc: 'Avoid walking off edges when out of blocks.' },
                    swing: { type: 'bool', name: 'Swing', value: true, desc: 'Render arm swing on block placement.' },
                    itemSpoof: { type: 'bool', name: 'Item Spoof', value: false, desc: 'Visually hide hotbar slot switching.' },
                    blockCounter: { type: 'bool', name: 'Block Counter', value: true, desc: 'Show remaining block count on HUD.' },
                    eagle: { type: 'bool', name: 'Eagle', value: false, desc: 'Sneak near block edges while scaffolding.' },
                    edgeDistance: { type: 'slider', name: 'Edge Distance', value: 0.13, min: 0.0, max: 0.5, step: 0.01, when: (s) => s.eagle.value, desc: 'Distance from edge to trigger sneak.' },
                    sneakDelay: { type: 'slider', name: 'Sneak Delay', value: 80, min: 0, max: 500, step: 10, unit: 'ms', when: (s) => s.eagle.value, desc: 'Sneak hold time in milliseconds.' },
                },
            },

            // RENDER
            {
                id: 'Animations', name: 'Animations', tab: 'Render', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Customizes sword blocking, swing speed, and item transforms.',
                settings: {
                    mode: { type: 'mode', name: 'Block Mode', value: '1.7', options: ['1.7', 'Exhibition', 'Swang', 'Sigma', 'Plain'], desc: 'Sword block animation style.' },
                    swingSpeed: { type: 'slider', name: 'Swing Speed', value: 1.0, min: 0.2, max: 2.0, step: 0.1, desc: 'Multiplier for swing animation speed.' },
                },
            },
            {
                id: 'FullBright', name: 'FullBright', tab: 'Render', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Lights up dark areas using gamma boost or night vision.',
                settings: {
                    mode: { type: 'mode', name: 'Mode', value: 'Gamma', options: ['Gamma', 'NightVision'], desc: 'Brightness boost method.' },
                },
            },
            {
                id: 'HUD', name: 'HUD', tab: 'Render', enabled: true, expanded: true, key: '', holdBind: false,
                desc: 'Renders the module list and controls global HUD scale and colors.',
                settings: {
                    section: { type: 'mode', name: 'Section', value: 'Style', options: ['Layout', 'Style', 'Colors'], desc: 'Switch between HUD setting groups.' },
                    uiScaleMode: { type: 'mode', name: 'UI Scale Mode', value: 'Auto', options: ['Auto', 'Manual'], when: (s) => s.section.value === 'Layout', desc: 'Automatic or manual HUD scale.' },
                    manualScale: { type: 'slider', name: 'Manual Scale', value: 1.0, min: 0.5, max: 2.0, step: 0.05, when: (s) => s.section.value === 'Layout' && s.uiScaleMode.value === 'Manual', desc: 'Manual HUD scale multiplier.' },
                    posX: { type: 'mode', name: 'Horizontal Position', value: 'Right', options: ['Right', 'Left'], when: (s) => s.section.value === 'Layout', desc: 'Anchor corner horizontally.' },
                    posY: { type: 'mode', name: 'Vertical Position', value: 'Top', options: ['Top', 'Bottom'], when: (s) => s.section.value === 'Layout', desc: 'Anchor corner vertically.' },
                    bgOpacity: { type: 'slider', name: 'Background Opacity', value: 45, min: 0, max: 100, step: 1, unit: '%', when: (s) => s.section.value === 'Style', desc: 'Opacity of module list plates.' },
                    sidebarMode: { type: 'mode', name: 'Sidebar', value: 'Right', options: ['Right', 'Left', 'None'], when: (s) => s.section.value === 'Style', desc: 'Accent bar placement on ArrayList.' },
                    rounded: { type: 'bool', name: 'Rounded', value: true, when: (s) => s.section.value === 'Style', desc: 'Use rounded corners on HUD cards.' },
                    shadow: { type: 'bool', name: 'Text Shadow', value: true, when: (s) => s.section.value === 'Style', desc: 'Draw drop shadow behind text.' },
                    suffixes: { type: 'bool', name: 'Suffixes', value: true, when: (s) => s.section.value === 'Style', desc: 'Show mode suffixes next to module names.' },
                    lowerCase: { type: 'bool', name: 'Lowercase', value: false, when: (s) => s.section.value === 'Style', desc: 'Render ArrayList names in lowercase.' },
                    colorMode: { type: 'mode', name: 'Color Mode', value: 'Custom', options: ['Custom', 'Gradient', 'Rainbow', 'Chroma', 'Astolfo'], when: (s) => s.section.value === 'Colors', desc: 'Color progression for HUD text.' },
                    primaryColor: { type: 'color', name: 'Primary Color', value: '#E87454', when: (s) => s.section.value === 'Colors' && (s.colorMode.value === 'Custom' || s.colorMode.value === 'Gradient'), desc: 'Primary HUD accent color.' },
                },
            },
            {
                id: 'Keystrokes', name: 'Keystrokes', tab: 'Render', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Displays configurable movement and mouse keys with live CPS counters.',
                settings: {
                    showMouse: { type: 'bool', name: 'Show Mouse', value: true, desc: 'Display LMB and RMB buttons.' },
                    showSpace: { type: 'bool', name: 'Show Space', value: true, desc: 'Display spacebar indicator.' },
                },
            },
            {
                id: 'NameTags', name: 'NameTags', tab: 'Render', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Shows scaled player nametags with health, armor, and distance.',
                settings: {
                    mode: { type: 'mode', name: 'Mode', value: 'Default', options: ['Default', 'Raven'], desc: 'Nametag plate style.' },
                    scale: { type: 'slider', name: 'Scale', value: 1.0, min: 0.5, max: 2.0, step: 0.05, when: (s) => s.mode.value === 'Default', desc: 'Base nametag scale.' },
                    autoScale: { type: 'bool', name: 'Auto Scale', value: true, when: (s) => s.mode.value === 'Default', desc: 'Scale tags with distance.' },
                    bgOpacity: { type: 'slider', name: 'Background', value: 25, min: 0, max: 100, step: 1, unit: '%', when: (s) => s.mode.value === 'Default', desc: 'Tag backdrop opacity.' },
                    healthMode: { type: 'mode', name: 'Health', value: 'Hearts', options: ['None', 'HP', 'Hearts', 'Tab'], when: (s) => s.mode.value === 'Default', desc: 'Health format on tag.' },
                    armor: { type: 'bool', name: 'Armor', value: true, when: (s) => s.mode.value === 'Default', desc: 'Show equipped armor icons.' },
                },
            },
            {
                id: 'Notifications', name: 'Notifications', tab: 'Render', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Animated module and client notifications.',
                settings: {
                    maxNotifications: { type: 'slider', name: 'Max Notifications', value: 4, min: 1, max: 8, step: 1, desc: 'Maximum stacked popups.' },
                },
            },
            {
                id: 'PlayerESP', name: 'PlayerESP', tab: 'Render', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Highlights players in 3D or 2D with health bars and tracers.',
                suffix: (m) => m.settings.mode.value,
                settings: {
                    mode: { type: 'mode', name: 'Mode', value: '3D', options: ['3D', '2D'], desc: 'Bounding box style.' },
                    style2D: { type: 'mode', name: '2D Style', value: 'Box', options: ['Box', 'Corners'], when: (s) => s.mode.value === '2D', desc: '2D rectangle style.' },
                    healthBar: { type: 'bool', name: 'Health Bar', value: true, desc: 'Draw player health bar.' },
                    armorBar: { type: 'bool', name: 'Armor Bar', value: false, when: (s) => s.mode.value === '2D', desc: 'Draw armor bar on 2D boxes.' },
                    tracers: { type: 'bool', name: 'Tracers', value: false, desc: 'Draw lines to nearby players.' },
                    tracerOpacity: { type: 'slider', name: 'Tracer Opacity', value: 80, min: 0, max: 100, step: 1, unit: '%', when: (s) => s.tracers.value, desc: 'Opacity of tracer lines.' },
                    colorMode: { type: 'mode', name: 'Color Mode', value: 'Team', options: ['Team', 'Teams', 'HUD', 'Custom'], desc: 'Color source for player boxes.' },
                    customColor: { type: 'color', name: 'Color', value: '#FFFFFF', when: (s) => s.colorMode.value === 'Custom', desc: 'Custom ESP box color.' },
                    maxDistance: { type: 'slider', name: 'Max Distance', value: 256, min: 16, max: 512, step: 16, desc: 'Maximum render distance in blocks.' },
                },
            },

            // MISC (includes ClickGUIModule with ALL real live-wired options!)
            {
                id: 'AutoHypixel', name: 'AutoHypixel', tab: 'Misc', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Automatically queues next game and sends GG on Hypixel.',
                settings: {
                    autoGG: { type: 'bool', name: 'Auto GG', value: true, desc: 'Send GG when a game ends.' },
                    autoPlay: { type: 'bool', name: 'Auto Play', value: false, desc: 'Automatically requeue after a delay.' },
                },
            },
            {
                id: 'ClickGUI', name: 'ClickGUI', tab: 'Misc', enabled: true, expanded: true, key: 'RSHIFT', holdBind: false,
                desc: 'Configure the MinimalClickGui theme, font, accent mode, glass blur, and drop shadow.',
                settings: {
                    uiTheme: { type: 'mode', name: 'UI Theme', value: 'Osiris', options: ['Osiris', 'Hades'], desc: 'Switch between compact Osiris icon rail and labeled Hades sidebar.' },
                    font: { type: 'mode', name: 'Font', value: 'Product Sans', options: ['Product Sans', 'Product Sans Medium', 'Nunito', 'Tenacity', 'SF Pro', 'MSDF Regular', 'Minecraft'], desc: 'Preview typography family used across the GUI.' },
                    accentColor: { type: 'mode', name: 'Color', value: 'Coral', options: PRESET_COLORS.map((c) => c.name), desc: 'Select one of the 9 built-in accent color presets.' },
                    accentMode: { type: 'mode', name: 'Accent Mode', value: 'Preset', options: ['Preset', 'Custom', 'Rainbow'], desc: 'Use a preset swatch, custom hex color, or flowing rainbow chroma.' },
                    customAccent: { type: 'color', name: 'Custom Accent', value: '#E87454', when: (s) => s.accentMode.value === 'Custom', desc: 'Pick a custom RGB accent color.' },
                    saveGuiState: { type: 'bool', name: 'Save GUI State', value: true, desc: 'Remember active tab and options in local storage.' },
                    shadow: { type: 'bool', name: 'Shadow', value: true, desc: 'Render outer drop shadow beneath the ClickGUI window.' },
                    glass: { type: 'bool', name: 'Glass', value: true, desc: 'Enable translucent backdrop blur behind the panel.' },
                },
            },
            {
                id: 'FlagDetector', name: 'FlagDetector', tab: 'Misc', enabled: true, expanded: false, key: '', holdBind: false,
                desc: 'Detects and notifies you when the server flags or lags you back.',
                settings: {
                    alertSound: { type: 'bool', name: 'Alert Sound', value: false, desc: 'Play a subtle alert tone on setback.' },
                },
            },
            {
                id: 'NickHider', name: 'NickHider', tab: 'Misc', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Replaces your username client-side for screenshots or streams.',
                settings: {
                    protectTab: { type: 'bool', name: 'Protect Tab', value: true, desc: 'Mask username inside the tab list.' },
                },
            },
            {
                id: 'Spammer', name: 'Spammer', tab: 'Misc', enabled: false, expanded: false, key: '', holdBind: false,
                desc: 'Repeats a configured message at a fixed interval.',
                settings: {
                    delay: { type: 'slider', name: 'Delay', value: 3000, min: 500, max: 10000, step: 250, unit: 'ms', desc: 'Wait time between messages.' },
                },
            },
        ];
    }

    // =========================================================================
    // Color & HSV helpers (matching MinimalTheme.java)
    // =========================================================================
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function hexToRgb(hex) {
        const clean = String(hex || '').replace('#', '').trim();
        if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
        return {
            r: parseInt(clean.slice(0, 2), 16),
            g: parseInt(clean.slice(2, 4), 16),
            b: parseInt(clean.slice(4, 6), 16),
        };
    }

    function rgbToHex(r, g, b) {
        const h = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
        return `#${h(r)}${h(g)}${h(b)}`;
    }

    function rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const d = max - min;
        let h = 0;
        const s = max === 0 ? 0 : d / max;
        const v = max;
        if (d !== 0) {
            if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
            else if (max === g) h = ((b - r) / d + 2) / 6;
            else h = ((r - g) / d + 4) / 6;
        }
        return { h, s, v };
    }

    function hsvToRgb(h, s, v) {
        h = h - Math.floor(h);
        const i = Math.floor(h * 6);
        const f = h * 6 - i;
        const p = v * (1 - s);
        const q = v * (1 - f * s);
        const t = v * (1 - (1 - f) * s);
        let r, g, b;
        switch (i % 6) {
            case 0: r = v; g = t; b = p; break;
            case 1: r = q; g = v; b = p; break;
            case 2: r = p; g = v; b = t; break;
            case 3: r = p; g = q; b = v; break;
            case 4: r = t; g = p; b = v; break;
            default: r = v; g = p; b = q; break;
        }
        return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
    }

    function lightenHex(hex, amount) {
        const rgb = hexToRgb(hex) || { r: 232, g: 116, b: 84 };
        return rgbToHex(
            rgb.r + (255 - rgb.r) * amount,
            rgb.g + (255 - rgb.g) * amount,
            rgb.b + (255 - rgb.b) * amount
        );
    }

    // =========================================================================
    // State & DOM Refs
    // =========================================================================
    let modules = createInitialModules();
    let activeTab = 'Combat';
    let searchQuery = '';
    let bindingModuleId = null;
    let guiOpen = true;
    let hudEditing = false;
    let openDropdownKey = null;
    let accentPopOpen = false;
    let selectedConfigIcon = CONFIG_ICONS[0];
    let chromaRaf = null;
    let hsv = { h: 0.036, s: 0.64, v: 0.91 };

    const $ = (id) => document.getElementById(id);
    const els = {
        tabs: $('os-tabs'),
        tabPill: $('os-tab-pill'),
        sectionIcon: $('os-section-icon'),
        sectionTitle: $('os-section-title'),
        sectionCount: $('os-section-count'),
        search: $('os-search'),
        searchClear: $('os-search-clear'),
        colLeft: $('os-col-left'),
        colRight: $('os-col-right'),
        empty: $('os-empty'),
        viewport: $('os-viewport'),
        window: $('os-window'),
        railTooltip: $('os-rail-tooltip'),
        descTooltip: $('os-desc-tooltip'),
        descTitle: $('os-desc-title'),
        descBody: $('os-desc-body'),
        accentBtn: $('os-accent-btn'),
        accentOrb: $('os-accent-orb'),
        accentPop: $('os-accent-popover'),
        popHexReadout: $('os-pop-hex-readout'),
        chromaPill: $('os-chroma-pill'),
        swatchRow: $('os-swatch-row'),
        svBox: $('os-sv-box'),
        svReticle: $('os-sv-reticle'),
        hueBar: $('os-hue-bar'),
        hueThumb: $('os-hue-thumb'),
        hexInput: $('os-hex-input'),
        accentReset: $('os-accent-reset'),
        hudBtn: $('os-hud-btn'),
        hudEditorBar: $('os-hud-editor-bar'),
        editorDone: $('os-editor-done'),
        hudKeystrokes: $('hud-keystrokes'),
        hudArraylist: $('hud-arraylist'),
        toggleGui: $('os-toggle-gui'),
        quickTheme: $('os-quick-theme'),
        quickThemeLabel: $('os-quick-theme-label'),
        configBtn: $('os-config-btn'),
        configBackdrop: $('os-config-backdrop'),
        configClose: $('os-config-close'),
        configName: $('os-config-name'),
        configSave: $('os-config-save'),
        configList: $('os-config-list'),
        configStatus: $('os-config-status'),
        iconPickBtn: $('os-icon-pick-btn'),
        iconPicker: $('os-icon-picker'),
    };

    function getModule(id) {
        return modules.find((m) => m.id === id);
    }

    function guiMod() {
        return getModule('ClickGUI');
    }

    // =========================================================================
    // Theme / Accent Application
    // =========================================================================
    function getTargetAccentHex() {
        const g = guiMod();
        const mode = g.settings.accentMode.value;
        if (mode === 'Rainbow') {
            const hue = (Date.now() % 4000) / 4000;
            const c = hsvToRgb(hue, 0.72, 0.96);
            return rgbToHex(c.r, c.g, c.b);
        }
        if (mode === 'Custom') {
            return g.settings.customAccent.value.toUpperCase();
        }
        const preset = PRESET_COLORS.find((c) => c.name === g.settings.accentColor.value) || PRESET_COLORS[0];
        return preset.hex;
    }

    function applyAccentHex(hex) {
        const rgb = hexToRgb(hex) || { r: 232, g: 116, b: 84 };
        const cleanHex = rgbToHex(rgb.r, rgb.g, rgb.b);
        const light = lightenHex(cleanHex, 0.25);
        document.documentElement.style.setProperty('--accent', cleanHex);
        document.documentElement.style.setProperty('--accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
        document.documentElement.style.setProperty('--accent-light', light);
        els.popHexReadout.textContent = cleanHex;
        if (document.activeElement !== els.hexInput) {
            els.hexInput.value = cleanHex;
        }
    }

    function syncThemeFromClickGui() {
        const g = guiMod();
        const isHades = g.settings.uiTheme.value === 'Hades';
        document.body.classList.toggle('theme-hades', isHades);
        document.body.classList.toggle('theme-osiris', !isHades);
        document.body.classList.toggle('has-glass', Boolean(g.settings.glass.value));
        document.body.classList.toggle('has-shadow', Boolean(g.settings.shadow.value));
        document.body.dataset.font = FONT_CSS_MAP[g.settings.font.value] || 'product-sans';
        els.quickThemeLabel.textContent = `Theme: ${g.settings.uiTheme.value}`;

        const rainbow = g.settings.accentMode.value === 'Rainbow';
        document.body.classList.toggle('is-chroma', rainbow);
        els.chromaPill.setAttribute('aria-pressed', String(rainbow));

        if (rainbow) {
            if (!chromaRaf) {
                const tick = () => {
                    if (guiMod().settings.accentMode.value !== 'Rainbow') {
                        chromaRaf = null;
                        return;
                    }
                    applyAccentHex(getTargetAccentHex());
                    chromaRaf = requestAnimationFrame(tick);
                };
                chromaRaf = requestAnimationFrame(tick);
            }
        } else {
            if (chromaRaf) {
                cancelAnimationFrame(chromaRaf);
                chromaRaf = null;
            }
            const hex = getTargetAccentHex();
            applyAccentHex(hex);
            const rgb = hexToRgb(hex);
            if (rgb) hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
            updatePickerUI();
        }

        updateSwatchesUI();
        updateTabPill();
        renderHud();
        persistStateIfEnabled();
    }

    function updateSwatchesUI() {
        const g = guiMod();
        const isPreset = g.settings.accentMode.value === 'Preset';
        const activeName = g.settings.accentColor.value;
        els.swatchRow.querySelectorAll('.os-swatch').forEach((btn) => {
            btn.classList.toggle('is-selected', isPreset && btn.dataset.name === activeName);
        });
    }

    function updatePickerUI() {
        const pure = hsvToRgb(hsv.h, 1, 1);
        els.svBox.style.background = rgbToHex(pure.r, pure.g, pure.b);
        els.svReticle.style.left = `${clamp(hsv.s, 0, 1) * 100}%`;
        els.svReticle.style.top = `${(1 - clamp(hsv.v, 0, 1)) * 100}%`;
        els.hueThumb.style.left = `${clamp(hsv.h, 0, 1) * 100}%`;
    }

    // =========================================================================
    // Tooltip Helpers
    // =========================================================================
    function showDescTooltip(title, body, clientX, clientY) {
        if (!title || accentPopOpen) return;
        els.descTitle.textContent = title;
        els.descBody.textContent = body || '';
        els.descBody.hidden = !body;
        els.descTooltip.hidden = false;
        const rect = els.descTooltip.getBoundingClientRect();
        const x = clamp(clientX + 14, 10, window.innerWidth - rect.width - 10);
        const y = clamp(clientY + 14, 10, window.innerHeight - rect.height - 10);
        els.descTooltip.style.left = `${x}px`;
        els.descTooltip.style.top = `${y}px`;
    }

    function hideDescTooltip() {
        els.descTooltip.hidden = true;
    }

    function showRailTooltip(el, text) {
        if (document.body.classList.contains('theme-hades') || accentPopOpen) return;
        const winRect = els.window.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        els.railTooltip.textContent = text;
        els.railTooltip.hidden = false;
        els.railTooltip.style.left = `${elRect.right - winRect.left + 12}px`;
        els.railTooltip.style.top = `${elRect.top - winRect.top + elRect.height / 2 - 11}px`;
    }

    function hideRailTooltip() {
        els.railTooltip.hidden = true;
    }

    // =========================================================================
    // Tabs & Section Header
    // =========================================================================
    function renderTabs() {
        els.tabs.querySelectorAll('.os-tab-btn').forEach((n) => n.remove());
        TABS.forEach((tab) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'os-tab-btn' + (tab.id === activeTab && !searchQuery ? ' is-active' : '');
            btn.dataset.tab = tab.id;
            btn.setAttribute('aria-label', tab.id);
            btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${tab.icon}</svg><span class="os-tab-label">${tab.id}</span>`;
            btn.addEventListener('click', () => {
                activeTab = tab.id;
                searchQuery = '';
                els.search.value = '';
                els.searchClear.hidden = true;
                openDropdownKey = null;
                bindingModuleId = null;
                renderTabs();
                renderModules();
                els.viewport.scrollTop = 0;
                persistStateIfEnabled();
            });
            btn.addEventListener('mouseenter', () => showRailTooltip(btn, tab.id));
            btn.addEventListener('mouseleave', hideRailTooltip);
            els.tabs.appendChild(btn);
        });
        updateTabPill();
    }

    function updateTabPill() {
        const idx = Math.max(0, TABS.findIndex((t) => t.id === activeTab));
        els.tabPill.style.transform = `translateY(${idx * 34}px)`;
    }

    function getFilteredModules() {
        const q = searchQuery.trim().toLowerCase();
        return modules
            .filter((m) => {
                if (q) return `${m.name} ${m.desc}`.toLowerCase().includes(q);
                return m.tab === activeTab;
            })
            .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    }

    // =========================================================================
    // Module Cards & Setting Controls
    // =========================================================================
    function formatSettingValue(s) {
        if (s.unit === '%') return `${Math.round(s.value)}%`;
        if (s.unit === 'ms') return `${Math.round(s.value)}ms`;
        if (Number.isInteger(s.step)) return String(Math.round(s.value));
        const decimals = s.step < 0.1 ? 2 : 1;
        return Number(s.value).toFixed(decimals);
    }

    function renderControl(mod, key, s) {
        if (s.type === 'bool') {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'os-ctrl-bool' + (s.value ? ' is-checked' : '');
            btn.innerHTML = `<span>${s.name}</span><span class="os-checkbox" aria-hidden="true"></span>`;
            btn.addEventListener('click', () => {
                s.value = !s.value;
                if (mod.id === 'ClickGUI') syncThemeFromClickGui();
                renderModules();
                renderHud();
            });
            btn.addEventListener('mousemove', (e) => showDescTooltip(s.name, s.desc, e.clientX, e.clientY));
            btn.addEventListener('mouseleave', hideDescTooltip);
            return btn;
        }

        if (s.type === 'slider') {
            const wrap = document.createElement('div');
            wrap.className = 'os-ctrl-slider';
            const pct = s.max > s.min ? ((s.value - s.min) / (s.max - s.min)) * 100 : 0;
            wrap.innerHTML = `
                <div class="os-slider-top">
                    <span>${s.name}</span>
                    <span class="os-slider-val">${formatSettingValue(s)}</span>
                </div>
                <input class="os-slider-input" type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.value}" style="--pct:${pct}%">
            `;
            const input = wrap.querySelector('input');
            const valEl = wrap.querySelector('.os-slider-val');
            input.addEventListener('input', () => {
                s.value = Number(input.value);
                const p = s.max > s.min ? ((s.value - s.min) / (s.max - s.min)) * 100 : 0;
                input.style.setProperty('--pct', `${p}%`);
                valEl.textContent = formatSettingValue(s);
                renderHud();
                persistStateIfEnabled();
            });
            wrap.addEventListener('mousemove', (e) => showDescTooltip(s.name, s.desc, e.clientX, e.clientY));
            wrap.addEventListener('mouseleave', hideDescTooltip);
            return wrap;
        }

        if (s.type === 'mode') {
            const dropKey = `${mod.id}.${key}`;
            const wrap = document.createElement('div');
            wrap.className = 'os-ctrl-mode';
            const row = document.createElement('div');
            row.className = 'os-mode-row';
            row.innerHTML = `<span>${s.name}</span>`;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'os-mode-btn';
            btn.textContent = s.value;
            btn.addEventListener('click', () => {
                openDropdownKey = openDropdownKey === dropKey ? null : dropKey;
                renderModules();
            });
            row.appendChild(btn);
            row.addEventListener('mousemove', (e) => showDescTooltip(s.name, s.desc, e.clientX, e.clientY));
            row.addEventListener('mouseleave', hideDescTooltip);
            wrap.appendChild(row);

            if (openDropdownKey === dropKey) {
                const menu = document.createElement('div');
                menu.className = 'os-mode-menu';
                s.options.forEach((opt) => {
                    const ob = document.createElement('button');
                    ob.type = 'button';
                    ob.className = 'os-mode-opt' + (opt === s.value ? ' is-active' : '');
                    ob.textContent = opt;
                    ob.addEventListener('click', () => {
                        s.value = opt;
                        openDropdownKey = null;
                        if (mod.id === 'ClickGUI') {
                            if (key === 'accentColor') gSetPreset(opt);
                            else syncThemeFromClickGui();
                        }
                        renderModules();
                        renderHud();
                    });
                    menu.appendChild(ob);
                });
                wrap.appendChild(menu);
            }
            return wrap;
        }

        if (s.type === 'color') {
            const wrap = document.createElement('div');
            wrap.className = 'os-ctrl-color';
            wrap.innerHTML = `
                <span>${s.name}</span>
                <div class="os-color-wrap">
                    <span class="os-color-hex">${s.value.toUpperCase()}</span>
                    <input class="os-color-input" type="color" value="${s.value}" aria-label="${s.name}">
                </div>
            `;
            const input = wrap.querySelector('input');
            const hexEl = wrap.querySelector('.os-color-hex');
            input.addEventListener('input', () => {
                s.value = input.value.toUpperCase();
                hexEl.textContent = s.value;
                if (mod.id === 'ClickGUI' && key === 'customAccent') {
                    mod.settings.accentMode.value = 'Custom';
                    syncThemeFromClickGui();
                }
            });
            wrap.addEventListener('mousemove', (e) => showDescTooltip(s.name, s.desc, e.clientX, e.clientY));
            wrap.addEventListener('mouseleave', hideDescTooltip);
            return wrap;
        }

        return document.createElement('div');
    }

    function gSetPreset(name) {
        const g = guiMod();
        g.settings.accentColor.value = name;
        g.settings.accentMode.value = 'Preset';
        syncThemeFromClickGui();
    }

    function buildCard(mod) {
        const card = document.createElement('article');
        card.className = 'os-card'
            + (mod.enabled ? ' is-enabled' : '')
            + (mod.expanded ? ' is-expanded' : '');
        card.dataset.module = mod.id;

        const hasSettings = Object.keys(mod.settings || {}).length > 0;
        const head = document.createElement('div');
        head.className = 'os-card-head';

        const nameEl = document.createElement('span');
        nameEl.className = 'os-card-name';
        nameEl.textContent = mod.name;
        head.appendChild(nameEl);

        if (hasSettings) {
            const dot = document.createElement('span');
            dot.className = 'os-card-expand-dot';
            dot.title = 'Right-click to expand settings';
            head.appendChild(dot);
        }

        const bindModeBtn = document.createElement('button');
        bindModeBtn.type = 'button';
        bindModeBtn.className = 'os-bind-mode' + (mod.holdBind ? ' is-hold' : '');
        bindModeBtn.textContent = mod.holdBind ? 'H' : 'T';
        bindModeBtn.setAttribute('aria-label', `Bind mode: ${mod.holdBind ? 'Hold' : 'Toggle'}`);
        bindModeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            mod.holdBind = !mod.holdBind;
            renderModules();
            persistStateIfEnabled();
        });
        bindModeBtn.addEventListener('mousemove', (e) => {
            e.stopPropagation();
            showDescTooltip(
                `Bind Mode: ${mod.holdBind ? 'Hold' : 'Toggle'}`,
                'Click to switch this module between Toggle (press on/off) and Hold (active while key is held).',
                e.clientX, e.clientY
            );
        });
        bindModeBtn.addEventListener('mouseleave', hideDescTooltip);
        head.appendChild(bindModeBtn);

        const isBinding = bindingModuleId === mod.id;
        const keyBadge = document.createElement('button');
        keyBadge.type = 'button';
        keyBadge.className = 'os-key-badge'
            + (mod.key ? ' is-bound' : '')
            + (isBinding ? ' is-binding' : '');
        keyBadge.textContent = isBinding ? '...' : (mod.key || '-');
        keyBadge.addEventListener('click', (e) => {
            e.stopPropagation();
            bindingModuleId = isBinding ? null : mod.id;
            renderModules();
        });
        head.appendChild(keyBadge);

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'os-switch';
        toggle.setAttribute('aria-label', `Toggle ${mod.name}`);
        toggle.setAttribute('aria-pressed', String(mod.enabled));
        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            mod.enabled = !mod.enabled;
            renderModules();
            renderHud();
            persistStateIfEnabled();
        });
        head.appendChild(toggle);

        head.addEventListener('click', () => {
            mod.enabled = !mod.enabled;
            renderModules();
            renderHud();
            persistStateIfEnabled();
        });
        head.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (!hasSettings) return;
            mod.expanded = !mod.expanded;
            renderModules();
            persistStateIfEnabled();
        });
        head.addEventListener('mousemove', (e) => {
            if (e.target === bindModeBtn || e.target === keyBadge) return;
            showDescTooltip(mod.name, mod.desc, e.clientX, e.clientY);
        });
        head.addEventListener('mouseleave', hideDescTooltip);
        card.appendChild(head);

        if (hasSettings) {
            const body = document.createElement('div');
            body.className = 'os-card-body';
            Object.entries(mod.settings).forEach(([k, s]) => {
                if (typeof s.when === 'function' && !s.when(mod.settings)) return;
                body.appendChild(renderControl(mod, k, s));
            });
            card.appendChild(body);
        }

        return card;
    }

    function renderModules() {
        const list = getFilteredModules();
        const isSearching = Boolean(searchQuery.trim());
        const tabObj = TABS.find((t) => t.id === activeTab) || TABS[0];

        els.sectionTitle.textContent = isSearching ? 'Search Results' : activeTab;
        els.sectionCount.textContent = String(list.length);
        els.sectionIcon.innerHTML = isSearching
            ? '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>'
            : `<svg viewBox="0 0 24 24">${tabObj.icon}</svg>`;

        els.colLeft.innerHTML = '';
        els.colRight.innerHTML = '';
        els.empty.hidden = list.length > 0;

        list.forEach((mod, i) => {
            const target = i % 2 === 0 ? els.colLeft : els.colRight;
            target.appendChild(buildCard(mod));
        });
    }

    // =========================================================================
    // Live HUD Layer (Keystrokes, ArrayList, FPS) & HUD Editor
    // =========================================================================
    function renderHud() {
        const ks = getModule('Keystrokes');
        els.hudKeystrokes.classList.toggle('is-hidden', !ks || !ks.enabled);

        const hud = getModule('HUD');
        const showAl = hud && hud.enabled;
        els.hudArraylist.classList.toggle('is-hidden', !showAl);
        if (!showAl) return;

        const showSuffix = hud.settings.suffixes.value;
        const lower = hud.settings.lowerCase.value;
        const active = modules
            .filter((m) => m.enabled && m.id !== 'ClickGUI' && m.id !== 'HUD')
            .sort((a, b) => b.name.length - a.name.length);

        els.hudArraylist.innerHTML = active.map((m) => {
            const suf = showSuffix && typeof m.suffix === 'function' ? m.suffix(m) : '';
            const n = lower ? m.name.toLowerCase() : m.name;
            const s = lower ? suf.toLowerCase() : suf;
            return `<div class="os-al-entry"><span>${n}</span>${s ? `<span class="os-al-suffix">${s}</span>` : ''}</div>`;
        }).join('');
    }

    function setHudEditor(on) {
        hudEditing = on;
        document.body.classList.toggle('hud-editing', on);
        els.hudEditorBar.hidden = !on;
        if (on) {
            guiOpen = false;
            document.body.classList.add('gui-closed');
            setAccentPopover(false);
        } else {
            guiOpen = true;
            document.body.classList.remove('gui-closed');
        }
    }

    document.querySelectorAll('.os-hud-item').forEach((item) => {
        let dragging = false, ox = 0, oy = 0;
        item.addEventListener('pointerdown', (e) => {
            if (!hudEditing) return;
            dragging = true;
            const r = item.getBoundingClientRect();
            ox = e.clientX - r.left;
            oy = e.clientY - r.top;
            item.style.right = 'auto';
            item.style.transform = 'none';
            item.setPointerCapture(e.pointerId);
        });
        item.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            item.style.left = `${clamp(e.clientX - ox, 8, window.innerWidth - 60)}px`;
            item.style.top = `${clamp(e.clientY - oy, 8, window.innerHeight - 40)}px`;
        });
        item.addEventListener('pointerup', () => { dragging = false; });
    });

    // =========================================================================
    // Accent Changer Popover
    // =========================================================================
    function buildSwatches() {
        els.swatchRow.innerHTML = '';
        PRESET_COLORS.forEach((c) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'os-swatch';
            btn.dataset.name = c.name;
            btn.title = c.name;
            btn.style.background = c.hex;
            btn.addEventListener('click', () => {
                gSetPreset(c.name);
                if (activeTab === 'Misc') renderModules();
            });
            els.swatchRow.appendChild(btn);
        });
    }

    function setAccentPopover(open) {
        accentPopOpen = open;
        els.accentPop.hidden = !open;
        els.accentBtn.setAttribute('aria-expanded', String(open));
        if (open) {
            hideRailTooltip();
            hideDescTooltip();
            updatePickerUI();
            updateSwatchesUI();
        }
    }

    function applyCustomHsv() {
        const c = hsvToRgb(hsv.h, hsv.s, hsv.v);
        const hex = rgbToHex(c.r, c.g, c.b);
        const g = guiMod();
        g.settings.customAccent.value = hex;
        g.settings.accentMode.value = 'Custom';
        updatePickerUI();
        syncThemeFromClickGui();
        if (activeTab === 'Misc') renderModules();
    }

    function bindDrag(el, onMove) {
        let down = false;
        const handle = (e) => {
            const r = el.getBoundingClientRect();
            onMove(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
        };
        el.addEventListener('pointerdown', (e) => { down = true; el.setPointerCapture(e.pointerId); handle(e); });
        el.addEventListener('pointermove', (e) => { if (down) handle(e); });
        el.addEventListener('pointerup', () => { down = false; });
    }

    bindDrag(els.svBox, (x, y) => { hsv.s = x; hsv.v = 1 - y; applyCustomHsv(); });
    bindDrag(els.hueBar, (x) => { hsv.h = x; applyCustomHsv(); });

    els.chromaPill.addEventListener('click', () => {
        const g = guiMod();
        g.settings.accentMode.value = g.settings.accentMode.value === 'Rainbow' ? 'Preset' : 'Rainbow';
        syncThemeFromClickGui();
        if (activeTab === 'Misc') renderModules();
    });

    els.hexInput.addEventListener('input', () => {
        const rgb = hexToRgb(els.hexInput.value);
        if (!rgb) return;
        hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
        applyCustomHsv();
    });

    els.accentReset.addEventListener('click', () => {
        gSetPreset('Coral');
        if (activeTab === 'Misc') renderModules();
    });

    // =========================================================================
    // Osiris Config Menu (localStorage)
    // =========================================================================
    function loadConfigs() {
        try {
            const parsed = JSON.parse(localStorage.getItem(STORAGE_CONFIGS) || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch { return []; }
    }

    function saveConfigs(list) {
        try { localStorage.setItem(STORAGE_CONFIGS, JSON.stringify(list)); } catch { /* ignore */ }
    }

    function serializeCurrent() {
        const data = {};
        modules.forEach((m) => {
            const settings = {};
            Object.entries(m.settings || {}).forEach(([k, s]) => { settings[k] = s.value; });
            data[m.id] = { enabled: m.enabled, key: m.key, holdBind: m.holdBind, settings };
        });
        return data;
    }

    function applySnapshot(snapshot) {
        if (!snapshot || typeof snapshot !== 'object') return;
        modules.forEach((m) => {
            const saved = snapshot[m.id];
            if (!saved) return;
            if (typeof saved.enabled === 'boolean') m.enabled = saved.enabled;
            if (typeof saved.key === 'string') m.key = saved.key;
            if (typeof saved.holdBind === 'boolean') m.holdBind = saved.holdBind;
            if (saved.settings && typeof saved.settings === 'object') {
                Object.entries(saved.settings).forEach(([k, v]) => {
                    if (m.settings[k]) m.settings[k].value = v;
                });
            }
        });
        syncThemeFromClickGui();
        renderTabs();
        renderModules();
        renderHud();
    }

    function setConfigStatus(msg) {
        els.configStatus.textContent = msg;
        clearTimeout(setConfigStatus._t);
        setConfigStatus._t = setTimeout(() => { els.configStatus.textContent = ''; }, 2400);
    }

    function renderIconPicker() {
        els.iconPickBtn.textContent = selectedConfigIcon;
        els.iconPicker.innerHTML = '';
        CONFIG_ICONS.forEach((icon) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'os-icon-opt' + (icon === selectedConfigIcon ? ' is-active' : '');
            b.textContent = icon;
            b.addEventListener('click', () => {
                selectedConfigIcon = icon;
                els.iconPickBtn.textContent = icon;
                els.iconPicker.hidden = true;
            });
            els.iconPicker.appendChild(b);
        });
    }

    function renderConfigList() {
        const list = loadConfigs();
        els.configList.innerHTML = '';
        if (!list.length) {
            els.configList.innerHTML = '<div class="os-empty" style="padding:26px 10px">No saved configs yet — enter a name above and press Save.</div>';
            return;
        }
        list.forEach((cfg, idx) => {
            const row = document.createElement('div');
            row.className = 'os-cfg-row';
            row.innerHTML = `
                <span class="os-cfg-icon">${cfg.icon || '💎'}</span>
                <div class="os-cfg-meta">
                    <div class="os-cfg-name">${cfg.name}</div>
                    <div class="os-cfg-sub">${cfg.updatedAt || 'Local profile'}</div>
                </div>
                <div class="os-cfg-actions">
                    <button class="os-cfg-btn" data-act="load" type="button">Load</button>
                    <button class="os-cfg-btn is-danger" data-act="del" type="button">Delete</button>
                </div>
            `;
            row.querySelector('[data-act="load"]').addEventListener('click', () => {
                applySnapshot(cfg.data);
                setConfigStatus(`Loaded "${cfg.name}"`);
            });
            row.querySelector('[data-act="del"]').addEventListener('click', () => {
                const next = loadConfigs().filter((_, i) => i !== idx);
                saveConfigs(next);
                renderConfigList();
                setConfigStatus(`Deleted "${cfg.name}"`);
            });
            els.configList.appendChild(row);
        });
    }

    function persistStateIfEnabled() {
        try {
            if (!guiMod().settings.saveGuiState.value) return;
            localStorage.setItem(STORAGE_STATE, JSON.stringify({ activeTab, snapshot: serializeCurrent() }));
        } catch { /* ignore */ }
    }

    function restorePersistedState() {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_STATE) || 'null');
            if (!raw) return;
            if (typeof raw.activeTab === 'string' && TABS.some((t) => t.id === raw.activeTab)) {
                activeTab = raw.activeTab;
            }
            if (raw.snapshot) applySnapshot(raw.snapshot);
        } catch { /* ignore */ }
    }

    // =========================================================================
    // Event Wiring
    // =========================================================================
    els.search.addEventListener('input', () => {
        searchQuery = els.search.value;
        els.searchClear.hidden = !searchQuery;
        renderTabs();
        renderModules();
    });
    els.searchClear.addEventListener('click', () => {
        searchQuery = '';
        els.search.value = '';
        els.searchClear.hidden = true;
        renderTabs();
        renderModules();
    });

    els.accentBtn.addEventListener('click', () => setAccentPopover(!accentPopOpen));
    els.accentBtn.addEventListener('mouseenter', () => showRailTooltip(els.accentBtn, 'Accent'));
    els.accentBtn.addEventListener('mouseleave', hideRailTooltip);

    els.hudBtn.addEventListener('click', () => setHudEditor(true));
    els.hudBtn.addEventListener('mouseenter', () => showRailTooltip(els.hudBtn, 'HUD Editor'));
    els.hudBtn.addEventListener('mouseleave', hideRailTooltip);
    els.editorDone.addEventListener('click', () => setHudEditor(false));

    els.configBtn.addEventListener('click', () => {
        setAccentPopover(false);
        renderIconPicker();
        renderConfigList();
        els.configBackdrop.hidden = false;
    });
    els.configBtn.addEventListener('mouseenter', () => showRailTooltip(els.configBtn, 'Configs'));
    els.configBtn.addEventListener('mouseleave', hideRailTooltip);
    els.configClose.addEventListener('click', () => { els.configBackdrop.hidden = true; });
    els.configBackdrop.addEventListener('click', (e) => {
        if (e.target === els.configBackdrop) els.configBackdrop.hidden = true;
    });
    els.iconPickBtn.addEventListener('click', () => {
        renderIconPicker();
        els.iconPicker.hidden = !els.iconPicker.hidden;
    });
    els.configSave.addEventListener('click', () => {
        const name = els.configName.value.trim();
        if (!name) { setConfigStatus('Enter a config name'); return; }
        const list = loadConfigs().filter((c) => c.name.toLowerCase() !== name.toLowerCase());
        list.unshift({ name, icon: selectedConfigIcon, updatedAt: new Date().toLocaleDateString(), data: serializeCurrent() });
        saveConfigs(list);
        els.configName.value = '';
        renderConfigList();
        setConfigStatus(`Saved "${name}"`);
    });

    els.toggleGui.addEventListener('click', () => {
        if (hudEditing) { setHudEditor(false); return; }
        guiOpen = !guiOpen;
        document.body.classList.toggle('gui-closed', !guiOpen);
        if (!guiOpen) setAccentPopover(false);
    });

    els.quickTheme.addEventListener('click', () => {
        const g = guiMod();
        g.settings.uiTheme.value = g.settings.uiTheme.value === 'Osiris' ? 'Hades' : 'Osiris';
        syncThemeFromClickGui();
        if (activeTab === 'Misc') renderModules();
    });

    document.addEventListener('click', (e) => {
        if (accentPopOpen && !els.accentPop.contains(e.target) && !els.accentBtn.contains(e.target)) {
            setAccentPopover(false);
        }
        if (openDropdownKey && !e.target.closest('.os-ctrl-mode')) {
            openDropdownKey = null;
            renderModules();
        }
    });

    window.addEventListener('keydown', (e) => {
        if (e.target.matches('input, textarea')) return;

        // Keybind assignment capture
        if (bindingModuleId) {
            e.preventDefault();
            const mod = getModule(bindingModuleId);
            if (mod) {
                if (e.key === 'Escape') {
                    bindingModuleId = null;
                } else if (e.key === 'Backspace' || e.key === 'Delete') {
                    mod.key = '';
                    bindingModuleId = null;
                } else {
                    mod.key = e.code === 'ShiftRight' ? 'RSHIFT'
                        : e.code === 'ShiftLeft' ? 'LSHIFT'
                        : e.key.length === 1 ? e.key.toUpperCase()
                        : e.code.replace('Key', '').toUpperCase().slice(0, 6);
                    bindingModuleId = null;
                }
                renderModules();
                persistStateIfEnabled();
            }
            return;
        }

        // Live Keystrokes feedback
        const ksEl = document.querySelector(`.os-key[data-key="${e.code}"]`);
        if (ksEl) ksEl.classList.add('is-down');

        if (e.code === 'ShiftRight') {
            if (hudEditing) setHudEditor(false);
            else {
                guiOpen = !guiOpen;
                document.body.classList.toggle('gui-closed', !guiOpen);
            }
            return;
        }

        if (e.key === 'Escape') {
            if (!els.configBackdrop.hidden) { els.configBackdrop.hidden = true; return; }
            if (accentPopOpen) { setAccentPopover(false); return; }
            if (hudEditing) { setHudEditor(false); return; }
            guiOpen = !guiOpen;
            document.body.classList.toggle('gui-closed', !guiOpen);
        }
    });

    window.addEventListener('keyup', (e) => {
        const ksEl = document.querySelector(`.os-key[data-key="${e.code}"]`);
        if (ksEl) ksEl.classList.remove('is-down');
    });

    window.addEventListener('pointerdown', (e) => {
        const el = e.button === 2 ? $('ks-rmb') : e.button === 0 ? $('ks-lmb') : null;
        if (el) el.classList.add('is-down');
    });
    window.addEventListener('pointerup', (e) => {
        const el = e.button === 2 ? $('ks-rmb') : e.button === 0 ? $('ks-lmb') : null;
        if (el) el.classList.remove('is-down');
    });

    // Init
    buildSwatches();
    restorePersistedState();
    syncThemeFromClickGui();
    renderTabs();
    renderModules();
    renderHud();
})();
