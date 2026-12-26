// Osiris V1.0 interactive UI preview — recreates the Hades ClickGUI, Accent
// Changer, Configs menu, HUD Editor, and in-game HUD overlays from README screenshots.
// Interaction: Left-click toggles modules / interacts with settings; Right-click opens
// or closes a module's settings dropdown menu.

const CONFIGS_KEY = 'osiris-preview-configs-v1';
const DEFAULT_ACCENT = '#D9A452';
const PRESETS = ['#E87454', '#5CA8F5', '#7AD69B', '#F07A62', '#B86BFF', '#FFDD57', '#FF6B9D', '#45F5DB', '#FFFFFF'];

const ICONS = {
    Combat: '<svg viewBox="0 0 24 24"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M3 21l5-5"/></svg>',
    Movement: '<svg viewBox="0 0 24 24"><path d="m7 7 5 5-5 5M13 7l5 5-5 5"/></svg>',
    Player: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
    Render: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    Misc: '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
};

const CATEGORIES = [
    { id: 'Combat', count: 19 },
    { id: 'Movement', count: 12 },
    { id: 'Player', count: 18 },
    { id: 'Render', count: 35 },
    { id: 'Misc', count: 10 },
];

const INITIAL_MODULES = [
    // Render (default open, matches clickgui-hades.png)
    {
        id: 'PlayerESP', name: 'PlayerESP', cat: 'Render', on: true, bind: '-', expanded: true, modeKey: 'mode',
        settings: [
            { id: 'mode', type: 'select', label: 'Mode', options: ['3D', '2D', 'Box'], value: '3D' },
            { id: 'healthbar', type: 'checkbox', label: 'Health Bar', value: true },
            { id: 'hbcolor', type: 'select', label: 'Health Bar Color', options: ['Dynamic', 'Accent', 'Green'], value: 'Dynamic' },
            { id: 'tracers', type: 'checkbox', label: 'Tracers', value: false },
            { id: 'colormode', type: 'select', label: 'Color Mode', options: ['Team', 'Accent', 'Health', 'White'], value: 'Team' },
        ],
    },
    {
        id: 'ItemESP', name: 'ItemESP', cat: 'Render', on: false, bind: '-', expanded: true,
        settings: [
            { id: 'opacity', type: 'slider', label: 'Opacity', min: 0, max: 100, value: 25, suffix: '%' },
            { id: 'outline', type: 'checkbox', label: 'Outline', value: false },
            { id: 'count', type: 'checkbox', label: 'Item Count', value: true },
            { id: 'autoscale', type: 'checkbox', label: 'Auto Scale', value: true },
            { id: 'all', type: 'checkbox', label: 'All Items', value: false },
            { id: 'colormode', type: 'select', label: 'Color Mode', options: ['Auto', 'Accent', 'White'], value: 'Auto' },
            { id: 'items', type: 'multi', label: 'Items', options: ['Iron', 'Gold', 'Diamond', 'Emerald', 'Obsidian'], value: ['Iron', 'Gold', 'Diamond', 'Emerald'] },
        ],
    },
    {
        id: 'InventoryHUD', name: 'InventoryHUD', cat: 'Render', on: false, bind: '-', expanded: false,
        settings: [
            { id: 'scale', type: 'slider', label: 'Scale', min: 50, max: 150, value: 100, suffix: '%' },
            { id: 'bg', type: 'checkbox', label: 'Background', value: true },
        ],
    },
    {
        id: 'Keystrokes', name: 'Keystrokes', cat: 'Render', on: true, bind: '-', expanded: false,
        settings: [
            { id: 'cps', type: 'checkbox', label: 'Show CPS', value: true },
            { id: 'space', type: 'checkbox', label: 'Spacebar', value: true },
        ],
    },
    {
        id: 'ItemPhysics', name: 'ItemPhysics', cat: 'Render', on: false, bind: '-', expanded: false,
        settings: [
            { id: 'speed', type: 'slider', label: 'Spin Speed', min: 0, max: 100, value: 45, suffix: '%' },
        ],
    },
    {
        id: 'Notifications', name: 'Notifications', cat: 'Render', on: true, bind: '-', expanded: false,
        settings: [
            { id: 'duration', type: 'slider', label: 'Duration', min: 1, max: 5, value: 2, suffix: 's' },
        ],
    },
    {
        id: 'NameTags', name: 'NameTags', cat: 'Render', on: false, bind: '-', expanded: false,
        settings: [
            { id: 'health', type: 'checkbox', label: 'Show Health', value: true },
            { id: 'armor', type: 'checkbox', label: 'Show Armor', value: true },
        ],
    },
    {
        id: 'NoHurtCam', name: 'NoHurtCam', cat: 'Render', on: false, bind: '-', expanded: false,
        settings: [
            { id: 'strength', type: 'slider', label: 'Shake Multiplier', min: 0, max: 100, value: 0, suffix: '%' },
        ],
    },
    {
        id: 'NoCameraClip', name: 'NoCameraClip', cat: 'Render', on: false, bind: '-', expanded: false,
        settings: [],
    },
    {
        id: 'Animations', name: 'Animations', cat: 'Render', on: true, bind: '-', expanded: false, modeKey: 'style',
        settings: [
            { id: 'style', type: 'select', label: 'Blockhit Style', options: ['Vanilla', '1.7', 'Slide', 'Sigma'], value: 'Vanilla' },
        ],
    },
    {
        id: 'HitGlow', name: 'HitGlow', cat: 'Render', on: true, bind: '-', expanded: false,
        settings: [
            { id: 'radius', type: 'slider', label: 'Glow Radius', min: 10, max: 100, value: 65, suffix: '%' },
        ],
    },
    {
        id: 'Crosshair', name: 'Crosshair', cat: 'Render', on: true, bind: '-', expanded: false,
        settings: [
            { id: 'dynamic', type: 'checkbox', label: 'Dynamic Gap', value: true },
        ],
    },
    {
        id: 'BlockOverlay', name: 'BlockOverlay', cat: 'Render', on: true, bind: '-', expanded: false,
        settings: [
            { id: 'fill', type: 'checkbox', label: 'Fill Face', value: true },
        ],
    },
    {
        id: 'FPSCounter', name: 'FPSCounter', cat: 'Render', on: true, bind: '-', expanded: false,
        settings: [],
    },
    // Combat
    {
        id: 'AutoClicker', name: 'AutoClicker', cat: 'Combat', on: true, bind: '-', expanded: false, suffix: '8-12',
        settings: [
            { id: 'mincps', type: 'slider', label: 'Min CPS', min: 1, max: 20, value: 8, suffix: '' },
            { id: 'maxcps', type: 'slider', label: 'Max CPS', min: 1, max: 20, value: 12, suffix: '' },
            { id: 'blockhit', type: 'checkbox', label: 'BlockHit', value: false },
        ],
    },
    {
        id: 'AimAssist', name: 'AimAssist', cat: 'Combat', on: false, bind: 'R', expanded: false,
        settings: [
            { id: 'speed', type: 'slider', label: 'Speed', min: 1, max: 100, value: 42, suffix: '%' },
            { id: 'fov', type: 'slider', label: 'FOV', min: 15, max: 180, value: 90, suffix: '°' },
        ],
    },
    {
        id: 'Reach', name: 'Reach', cat: 'Combat', on: false, bind: '-', expanded: false,
        settings: [
            { id: 'dist', type: 'slider', label: 'Max Range', min: 30, max: 35, value: 31, suffix: '' },
        ],
    },
    {
        id: 'WTap', name: 'WTap', cat: 'Combat', on: false, bind: '-', expanded: false,
        settings: [
            { id: 'chance', type: 'slider', label: 'Chance', min: 0, max: 100, value: 85, suffix: '%' },
        ],
    },
    // Movement
    {
        id: 'Sprint', name: 'Sprint', cat: 'Movement', on: false, bind: '-', expanded: false,
        settings: [{ id: 'omni', type: 'checkbox', label: 'KeepSprint', value: false }],
    },
    {
        id: 'SafeWalk', name: 'SafeWalk', cat: 'Movement', on: false, bind: '-', expanded: false,
        settings: [{ id: 'sneak', type: 'checkbox', label: 'Sneak on Edge', value: true }],
    },
    {
        id: 'Eagle', name: 'Eagle', cat: 'Movement', on: false, bind: 'G', expanded: false,
        settings: [{ id: 'blocks', type: 'checkbox', label: 'Only Blocks', value: true }],
    },
    {
        id: 'Jump45', name: 'Jump45', cat: 'Movement', on: false, bind: '-', expanded: false,
        settings: [{ id: 'hud', type: 'checkbox', label: 'HUD Indicator', value: true }],
    },
    // Player
    {
        id: 'AutoTool', name: 'AutoTool', cat: 'Player', on: false, bind: '-', expanded: false,
        settings: [{ id: 'swapback', type: 'checkbox', label: 'Swap Back', value: true }],
    },
    {
        id: 'BedNuker', name: 'BedNuker', cat: 'Player', on: false, bind: '-', expanded: false,
        settings: [{ id: 'range', type: 'slider', label: 'Range', min: 3, max: 6, value: 4, suffix: 'b' }],
    },
    {
        id: 'ChestStealer', name: 'ChestStealer', cat: 'Player', on: false, bind: '-', expanded: false,
        settings: [{ id: 'delay', type: 'slider', label: 'Delay', min: 0, max: 250, value: 80, suffix: 'ms' }],
    },
    {
        id: 'FastPlace', name: 'FastPlace', cat: 'Player', on: false, bind: '-', expanded: false,
        settings: [{ id: 'blocks', type: 'checkbox', label: 'Blocks Only', value: true }],
    },
    // Misc
    {
        id: 'DummyPlayer', name: 'DummyPlayer', cat: 'Misc', on: true, bind: '-', expanded: false,
        settings: [{ id: 'armor', type: 'checkbox', label: 'Diamond Armor', value: false }],
    },
    {
        id: 'ClientSpoofer', name: 'ClientSpoofer', cat: 'Misc', on: false, bind: '-', expanded: false, modeKey: 'brand',
        settings: [{ id: 'brand', type: 'select', label: 'Brand', options: ['Vanilla', 'Lunar', 'Badlion'], value: 'Lunar' }],
    },
    {
        id: 'BedwarUtils', name: 'BedwarUtils', cat: 'Misc', on: false, bind: '-', expanded: false,
        settings: [{ id: 'alerts', type: 'checkbox', label: 'Defense Alert', value: true }],
    },
    {
        id: 'NickHider', name: 'NickHider', cat: 'Misc', on: false, bind: '-', expanded: false,
        settings: [],
    },
];

const state = {
    category: 'Render',
    search: '',
    guiOpen: true,
    hudEditing: false,
    accentOpen: false,
    chroma: false,
    hsv: { h: 37, s: 0.62, v: 0.85 },
    modules: structuredClone(INITIAL_MODULES),
    openSelect: null, // `${modId}:${settingId}`
    listeningBind: null,
    configs: loadConfigs(),
    lmbClicks: [],
    rmbClicks: [],
};

const $ = id => document.getElementById(id);
const els = {
    cats: $('os-cats'),
    catIcon: $('os-cat-pill-icon'),
    catName: $('os-cat-pill-name'),
    catCount: $('os-cat-pill-count'),
    search: $('os-search-input'),
    grid: $('os-modules-grid'),
    guiWrap: $('os-gui-wrap'),
    toggleGui: $('os-toggle-gui'),
    arrayList: $('os-hud-layer').querySelector('#hud-arraylist'),
    fpsPill: $('hud-fps'),
    keystrokes: $('hud-keystrokes'),
    hudEditorBar: $('os-hud-editor-bar'),
    accentPop: $('os-accent-pop'),
    openAccent: $('os-open-accent'),
    sideSwatch: $('os-side-swatch'),
    swatches: $('os-swatches'),
    svBox: $('os-sv-box'),
    svHandle: $('os-sv-handle'),
    hueSlider: $('os-hue-slider'),
    hexMini: $('os-accent-hex-mini'),
    hexSwatch: $('os-hex-swatch'),
    hexInput: $('os-hex-input'),
    chromaBtn: $('os-chroma-btn'),
    configsDialog: $('os-configs-dialog'),
    configList: $('os-config-list'),
    configForm: $('os-config-form'),
    configName: $('os-config-name'),
    toast: $('os-toast'),
};

// Color utilities
function hsvToRgb(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}
function hexToHsv(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d !== 0) {
        if (max === r) h = 60 * (((g - b) / d) % 6);
        else if (max === g) h = 60 * ((b - r) / d + 2);
        else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    return { h, s: max === 0 ? 0 : d / max, v: max };
}

function applyAccentFromHsv() {
    const { h, s, v } = state.hsv;
    const [r, g, b] = hsvToRgb(((h % 360) + 360) % 360, s, v);
    const hex = rgbToHex(r, g, b);
    const root = document.documentElement.style;
    root.setProperty('--os-accent', hex);
    root.setProperty('--os-accent-rgb', `${r}, ${g}, ${b}`);
    els.hexMini.textContent = hex;
    els.hexInput.value = hex;
    els.hexSwatch.style.background = hex;
    els.sideSwatch.classList.toggle('is-chroma', state.chroma);
    els.chromaBtn.classList.toggle('is-active', state.chroma);
    els.chromaBtn.setAttribute('aria-pressed', String(state.chroma));
    els.svBox.style.background = `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${Math.round(h)}, 100%, 50%))`;
    els.svHandle.style.left = `${(s * 100).toFixed(1)}%`;
    els.svHandle.style.top = `${((1 - v) * 100).toFixed(1)}%`;
    els.hueSlider.value = String(Math.round(((h % 360) + 360) % 360));
    els.swatches.querySelectorAll('.os-swatch-dot').forEach(btn => {
        btn.classList.toggle('is-active', !state.chroma && btn.dataset.hex.toUpperCase() === hex);
    });
}

let chromaRaf = null;
function tickChroma() {
    if (!state.chroma) { chromaRaf = null; return; }
    state.hsv.h = (state.hsv.h + 1.2) % 360;
    applyAccentFromHsv();
    chromaRaf = requestAnimationFrame(tickChroma);
}
function setChroma(enabled) {
    state.chroma = enabled;
    if (enabled && !chromaRaf) chromaRaf = requestAnimationFrame(tickChroma);
    applyAccentFromHsv();
}

// Toast helper
let toastTimer = null;
function toast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2200);
}

// Config persistence
function loadConfigs() {
    try {
        const saved = JSON.parse(localStorage.getItem(CONFIGS_KEY));
        if (Array.isArray(saved) && saved.length) return saved;
    } catch {}
    return [{
        name: 'bedwars',
        file: 'bedwars.json',
        accent: DEFAULT_ACCENT,
        enabled: INITIAL_MODULES.filter(m => m.on).map(m => m.id),
    }];
}
function persistConfigs() {
    try { localStorage.setItem(CONFIGS_KEY, JSON.stringify(state.configs)); } catch {}
}

// Render Categories
function renderCategories() {
    const frag = document.createDocumentFragment();
    for (const cat of CATEGORIES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `os-cat-btn${cat.id === state.category ? ' is-active' : ''}`;
        btn.innerHTML = `${ICONS[cat.id]}<span>${cat.id}</span>`;
        btn.addEventListener('click', () => {
            state.category = cat.id;
            state.openSelect = null;
            renderCategories();
            renderModules();
        });
        frag.append(btn);
    }
    els.cats.replaceChildren(frag);
    const activeCat = CATEGORIES.find(c => c.id === state.category) || CATEGORIES[0];
    els.catIcon.innerHTML = ICONS[activeCat.id];
    els.catName.textContent = activeCat.id;
    els.catCount.textContent = String(activeCat.count);
}

// Render ArrayList HUD (top-right)
function renderArrayList() {
    const active = state.modules.filter(m => m.on);
    const frag = document.createDocumentFragment();
    for (const mod of active) {
        const div = document.createElement('div');
        div.className = 'os-arr-item';
        const modeSetting = mod.modeKey ? mod.settings.find(s => s.id === mod.modeKey) : null;
        const suffix = modeSetting ? modeSetting.value : (mod.suffix || '');
        div.textContent = mod.name;
        if (suffix) {
            const s = document.createElement('span');
            s.textContent = suffix;
            div.append(s);
        }
        frag.append(div);
    }
    els.arrayList.replaceChildren(frag);
}

// Build setting controls inside right-click dropdown menu
function buildSettingControl(mod, s) {
    const wrap = document.createElement('div');
    wrap.className = 'os-setting-row';

    if (s.type === 'checkbox') {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'os-setting-inline';
        const label = document.createElement('span');
        label.className = 'os-setting-label';
        label.textContent = s.label;
        const box = document.createElement('span');
        box.className = `os-check${s.value ? ' is-checked' : ''}`;
        row.append(label, box);
        row.addEventListener('click', e => {
            e.stopPropagation();
            s.value = !s.value;
            box.classList.toggle('is-checked', s.value);
            toast(`${mod.name} · ${s.label}: ${s.value ? 'ON' : 'OFF'}`);
        });
        wrap.append(row);
        return wrap;
    }

    if (s.type === 'slider') {
        const top = document.createElement('div');
        top.className = 'os-setting-label-row';
        const lbl = document.createElement('span');
        lbl.className = 'os-setting-label';
        lbl.textContent = s.label;
        const val = document.createElement('span');
        val.className = 'os-setting-meta';
        val.textContent = `${s.value}${s.suffix}`;
        top.append(lbl, val);

        const inp = document.createElement('input');
        inp.type = 'range';
        inp.className = 'os-slider';
        inp.min = String(s.min);
        inp.max = String(s.max);
        inp.value = String(s.value);
        const setPct = v => inp.style.setProperty('--pct', `${((v - s.min) / (s.max - s.min)) * 100}%`);
        setPct(s.value);
        inp.addEventListener('click', e => e.stopPropagation());
        inp.addEventListener('input', e => {
            e.stopPropagation();
            s.value = Number(inp.value);
            val.textContent = `${s.value}${s.suffix}`;
            setPct(s.value);
        });
        wrap.append(top, inp);
        return wrap;
    }

    if (s.type === 'select' || s.type === 'multi') {
        const key = `${mod.id}:${s.id}`;
        const top = document.createElement('div');
        top.className = 'os-setting-label-row';
        const lbl = document.createElement('span');
        lbl.className = 'os-setting-label';
        lbl.textContent = s.label;
        const meta = document.createElement('span');
        meta.className = 'os-setting-meta';
        meta.textContent = s.type === 'select'
            ? `${s.options.indexOf(s.value) + 1}/${s.options.length}`
            : `${s.value.length} selected`;
        top.append(lbl, meta);

        const selWrap = document.createElement('div');
        selWrap.className = 'os-select-wrap';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `os-select-btn${mod.on && s.type === 'select' ? ' is-accent' : ''}`;
        const isOpen = state.openSelect === key;
        btn.setAttribute('aria-expanded', String(isOpen));
        btn.innerHTML = `<span>${s.type === 'select' ? s.value : `${s.value.length} selected`}</span><svg viewBox="0 0 12 12"><path d="M2.5 4.2 6 7.8l3.5-3.6z"/></svg>`;

        const menu = document.createElement('div');
        menu.className = 'os-select-menu';
        menu.hidden = !isOpen;
        for (const opt of s.options) {
            const ob = document.createElement('button');
            ob.type = 'button';
            const selected = s.type === 'select' ? s.value === opt : s.value.includes(opt);
            ob.className = `os-select-opt${selected ? ' is-selected' : ''}`;
            ob.innerHTML = `<span>${opt}</span>${selected ? '<span>✓</span>' : ''}`;
            ob.addEventListener('click', e => {
                e.stopPropagation();
                if (s.type === 'select') {
                    s.value = opt;
                    state.openSelect = null;
                    renderArrayList();
                } else {
                    if (s.value.includes(opt)) s.value = s.value.filter(v => v !== opt);
                    else s.value = [...s.value, opt];
                }
                renderModules();
            });
            menu.append(ob);
        }

        btn.addEventListener('click', e => {
            e.stopPropagation();
            state.openSelect = state.openSelect === key ? null : key;
            renderModules();
        });

        selWrap.append(btn, menu);
        wrap.append(top, selWrap);
        return wrap;
    }

    return wrap;
}

// Render 2-column modules grid
function renderModules() {
    const q = state.search.trim().toLowerCase();
    const list = state.modules.filter(m => q ? m.name.toLowerCase().includes(q) : m.cat === state.category);
    if (!list.length) {
        els.grid.innerHTML = '<div class="os-empty">No matching modules.</div>';
        return;
    }

    const colL = document.createElement('div'); colL.className = 'os-col';
    const colR = document.createElement('div'); colR.className = 'os-col';

    list.forEach((mod, i) => {
        const card = document.createElement('article');
        card.className = `os-mod${mod.on ? ' is-on' : ''}`;
        card.dataset.modId = mod.id;

        const head = document.createElement('div');
        head.className = 'os-mod-head';
        head.title = 'Left-click to toggle · Right-click for settings dropdown';

        const title = document.createElement('span');
        title.className = 'os-mod-title';
        title.textContent = mod.name;

        const bind = document.createElement('button');
        bind.type = 'button';
        bind.className = `os-bind-btn${state.listeningBind === mod.id ? ' is-listening' : ''}`;
        bind.textContent = state.listeningBind === mod.id ? '...' : mod.bind;
        bind.title = 'Click to bind key';
        bind.addEventListener('click', e => {
            e.stopPropagation();
            state.listeningBind = state.listeningBind === mod.id ? null : mod.id;
            renderModules();
        });

        const sw = document.createElement('button');
        sw.type = 'button';
        sw.className = 'os-switch';
        sw.setAttribute('aria-label', `Toggle ${mod.name}`);
        sw.setAttribute('aria-pressed', String(mod.on));

        const toggleMod = () => {
            mod.on = !mod.on;
            renderModules();
            renderArrayList();
            toast(`${mod.name} ${mod.on ? 'enabled' : 'disabled'}`);
        };
        sw.addEventListener('click', e => { e.stopPropagation(); toggleMod(); });
        head.addEventListener('click', toggleMod);

        // Right-click opens / closes the module dropdown menu
        card.addEventListener('contextmenu', e => {
            e.preventDefault();
            if (!mod.settings.length) {
                toast(`${mod.name} has no extra settings`);
                return;
            }
            mod.expanded = !mod.expanded;
            if (!mod.expanded) state.openSelect = null;
            renderModules();
        });

        head.append(title, bind, sw);
        card.append(head);

        if (mod.settings.length) {
            const body = document.createElement('div');
            body.className = 'os-mod-body';
            body.hidden = !mod.expanded;
            for (const s of mod.settings) body.append(buildSettingControl(mod, s));
            card.append(body);
        }

        (i % 2 === 0 ? colL : colR).append(card);
    });

    els.grid.replaceChildren(colL, colR);
}

// Render preset color swatches
function renderSwatches() {
    const frag = document.createDocumentFragment();
    for (const hex of PRESETS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'os-swatch-dot';
        b.dataset.hex = hex;
        b.style.background = hex;
        b.setAttribute('aria-label', `Accent ${hex}`);
        b.addEventListener('click', () => {
            state.chroma = false;
            const parsed = hexToHsv(hex);
            if (parsed) state.hsv = parsed;
            applyAccentFromHsv();
        });
        frag.append(b);
    }
    els.swatches.replaceChildren(frag);
}

// Render Configs list
function renderConfigs() {
    const frag = document.createDocumentFragment();
    state.configs.forEach((cfg, idx) => {
        const li = document.createElement('li');
        li.className = 'os-config-card';
        li.innerHTML = `
            <span class="os-bed-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="24" height="24">
                    <rect x="2" y="12" width="20" height="5" rx="1" fill="#c93636"/>
                    <rect x="3" y="9" width="6" height="4" rx="1" fill="#f3f3f6"/>
                    <rect x="2" y="16" width="3" height="5" fill="#7a5230"/>
                    <rect x="19" y="16" width="3" height="5" fill="#7a5230"/>
                </svg>
            </span>`;
        const meta = document.createElement('div');
        meta.className = 'os-config-meta';
        meta.innerHTML = `<div class="os-config-title"></div><div class="os-config-file"></div>`;
        meta.querySelector('.os-config-title').textContent = cfg.name;
        meta.querySelector('.os-config-file').textContent = cfg.file;

        const actions = document.createElement('div');
        actions.className = 'os-config-actions';

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'os-cfg-btn';
        saveBtn.textContent = 'Save';
        saveBtn.addEventListener('click', () => {
            cfg.enabled = state.modules.filter(m => m.on).map(m => m.id);
            cfg.accent = els.hexInput.value;
            persistConfigs();
            toast(`Saved ${cfg.file}`);
        });

        const loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.className = 'os-cfg-btn os-cfg-load';
        loadBtn.textContent = 'Load';
        loadBtn.addEventListener('click', () => {
            const set = new Set(cfg.enabled || []);
            state.modules.forEach(m => { m.on = set.has(m.id); });
            if (cfg.accent) {
                const parsed = hexToHsv(cfg.accent);
                if (parsed) { state.chroma = false; state.hsv = parsed; applyAccentFromHsv(); }
            }
            renderModules();
            renderArrayList();
            toast(`Loaded ${cfg.name}`);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'os-cfg-btn os-cfg-del';
        delBtn.textContent = 'X';
        delBtn.setAttribute('aria-label', `Delete ${cfg.name}`);
        delBtn.addEventListener('click', () => {
            state.configs.splice(idx, 1);
            persistConfigs();
            renderConfigs();
            toast(`Deleted ${cfg.name}`);
        });

        actions.append(saveBtn, loadBtn, delBtn);
        li.append(meta, actions);
        frag.append(li);
    });
    els.configList.replaceChildren(frag);
}

// Drag logic for SV picker
function pickSV(e) {
    const r = els.svBox.getBoundingClientRect();
    state.chroma = false;
    state.hsv.s = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    state.hsv.v = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
    applyAccentFromHsv();
}
let draggingSV = false;
els.svBox.addEventListener('pointerdown', e => {
    draggingSV = true;
    els.svBox.setPointerCapture(e.pointerId);
    pickSV(e);
});
els.svBox.addEventListener('pointermove', e => { if (draggingSV) pickSV(e); });
els.svBox.addEventListener('pointerup', () => { draggingSV = false; });

els.hueSlider.addEventListener('input', () => {
    state.chroma = false;
    state.hsv.h = Number(els.hueSlider.value);
    applyAccentFromHsv();
});
els.hexInput.addEventListener('input', () => {
    const parsed = hexToHsv(els.hexInput.value);
    if (parsed) { state.chroma = false; state.hsv = parsed; applyAccentFromHsv(); }
});
$('os-accent-reset').addEventListener('click', () => {
    state.chroma = false;
    state.hsv = hexToHsv(DEFAULT_ACCENT);
    applyAccentFromHsv();
});
els.chromaBtn.addEventListener('click', () => setChroma(!state.chroma));

// Toggle panels
function setAccentOpen(open) {
    state.accentOpen = open;
    els.accentPop.hidden = !open;
    els.openAccent.setAttribute('aria-expanded', String(open));
}
function setGuiOpen(open) {
    state.guiOpen = open;
    els.guiWrap.hidden = !open;
    document.body.classList.toggle('gui-hidden', !open);
    if (!open) setAccentOpen(false);
    toast(`ClickGUI ${open ? 'enabled' : 'disabled'}`);
}
function setHudEditing(on) {
    state.hudEditing = on;
    document.body.classList.toggle('hud-editing', on);
    els.hudEditorBar.hidden = !on;
    els.guiWrap.hidden = on || !state.guiOpen;
    if (on) setAccentOpen(false);
}

els.openAccent.addEventListener('click', () => setAccentOpen(!state.accentOpen));
els.toggleGui.addEventListener('click', () => {
    if (state.hudEditing) setHudEditing(false);
    setGuiOpen(!state.guiOpen);
});
$('os-open-hud-editor').addEventListener('click', () => setHudEditing(true));
$('os-editor-done').addEventListener('click', () => setHudEditing(false));
$('os-open-configs').addEventListener('click', () => {
    setAccentOpen(false);
    renderConfigs();
    els.configsDialog.showModal();
});
$('os-configs-close').addEventListener('click', () => els.configsDialog.close());
els.configsDialog.addEventListener('click', e => {
    if (e.target === els.configsDialog) els.configsDialog.close();
});
els.configForm.addEventListener('submit', e => {
    e.preventDefault();
    const raw = els.configName.value.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!raw) return;
    const existing = state.configs.find(c => c.name.toLowerCase() === raw.toLowerCase());
    const entry = {
        name: raw,
        file: `${raw}.json`,
        accent: els.hexInput.value,
        enabled: state.modules.filter(m => m.on).map(m => m.id),
    };
    if (existing) Object.assign(existing, entry);
    else state.configs.unshift(entry);
    els.configName.value = '';
    persistConfigs();
    renderConfigs();
    toast(`Saved ${raw}.json`);
});

els.search.addEventListener('input', () => {
    state.search = els.search.value;
    state.openSelect = null;
    renderModules();
});

// Dismiss popovers on outside click
document.addEventListener('pointerdown', e => {
    if (state.openSelect && !e.target.closest('.os-select-wrap')) {
        state.openSelect = null;
        renderModules();
    }
    if (state.accentOpen && !e.target.closest('#os-accent-pop, #os-open-accent')) {
        setAccentOpen(false);
    }
});

// Draggable HUD items in HUD Editor mode
document.querySelectorAll('.os-hud-item').forEach(item => {
    let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    item.addEventListener('pointerdown', e => {
        if (!state.hudEditing) return;
        dragging = true;
        item.setPointerCapture(e.pointerId);
        const r = item.getBoundingClientRect();
        item.style.right = 'auto';
        item.style.transform = 'none';
        item.style.left = `${r.left}px`;
        item.style.top = `${r.top}px`;
        sx = e.clientX; sy = e.clientY;
        ox = r.left; oy = r.top;
    });
    item.addEventListener('pointermove', e => {
        if (!dragging) return;
        item.style.left = `${Math.max(0, Math.min(window.innerWidth - 40, ox + e.clientX - sx))}px`;
        item.style.top = `${Math.max(0, Math.min(window.innerHeight - 40, oy + e.clientY - sy))}px`;
    });
    item.addEventListener('pointerup', () => { dragging = false; });
});

// Live Keystrokes + CPS + Right Shift GUI toggle + Keybind capture
function updateCps() {
    const now = performance.now();
    state.lmbClicks = state.lmbClicks.filter(t => now - t < 1000);
    state.rmbClicks = state.rmbClicks.filter(t => now - t < 1000);
    $('ks-lmb-label').textContent = state.lmbClicks.length ? `${state.lmbClicks.length}` : 'LMB';
    $('ks-rmb-label').textContent = state.rmbClicks.length ? `${state.rmbClicks.length}` : 'RMB';
}
window.addEventListener('keydown', e => {
    if (state.listeningBind) {
        const mod = state.modules.find(m => m.id === state.listeningBind);
        if (mod) {
            mod.bind = (e.key === 'Escape' || e.key === 'Backspace') ? '-' : e.key.toUpperCase().slice(0, 4);
            toast(`${mod.name} bind: ${mod.bind}`);
        }
        state.listeningBind = null;
        renderModules();
        return;
    }
    if (e.code === 'ShiftRight') {
        if (state.hudEditing) setHudEditing(false);
        setGuiOpen(!state.guiOpen);
        return;
    }
    if (e.key === 'Escape') {
        if (state.hudEditing) { setHudEditing(false); return; }
        if (state.accentOpen) { setAccentOpen(false); return; }
        if (state.openSelect) { state.openSelect = null; renderModules(); return; }
    }
    if (e.target.closest('input, textarea')) return;
    const keyEl = els.keystrokes.querySelector(`[data-key="${e.code}"]`);
    if (keyEl) keyEl.classList.add('is-down');
});
window.addEventListener('keyup', e => {
    const keyEl = els.keystrokes.querySelector(`[data-key="${e.code}"]`);
    if (keyEl) keyEl.classList.remove('is-down');
});
window.addEventListener('pointerdown', e => {
    if (e.button === 0) {
        state.lmbClicks.push(performance.now());
        $('ks-lmb').classList.add('is-down');
    } else if (e.button === 2) {
        state.rmbClicks.push(performance.now());
        $('ks-rmb').classList.add('is-down');
    }
    updateCps();
});
window.addEventListener('pointerup', e => {
    if (e.button === 0) $('ks-lmb').classList.remove('is-down');
    else if (e.button === 2) $('ks-rmb').classList.remove('is-down');
});
setInterval(updateCps, 250);

// Live FPS pill
let fpsFrames = 0, fpsLast = performance.now();
function countFps(now) {
    fpsFrames++;
    if (now - fpsLast >= 600) {
        const fps = Math.round((fpsFrames * 1000) / (now - fpsLast));
        els.fpsPill.textContent = `FPS ${fps}`;
        fpsFrames = 0;
        fpsLast = now;
    }
    requestAnimationFrame(countFps);
}
requestAnimationFrame(countFps);

// Initial mount
renderSwatches();
applyAccentFromHsv();
renderCategories();
renderModules();
renderArrayList();
