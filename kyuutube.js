// kYuutube frontend preview: a browser-only music player with customization.
// No backend, no uploads: tracks come from the site's audio library and every
// preference is stored in localStorage on this device only.
const PREFS_KEY = 'kyuutube-prefs-v1';
const PRESETS = {
    midnight: { label: 'Midnight', bg: '#111113', panel: '#18181c', panel2: '#202026', text: '#eeeeea', muted: '#b0b0aa', line: '#ffffff26', accent: '#c6c6da' },
    tuffest: { label: 'Tuffest Pink', bg: '#19171b', panel: '#29252d', panel2: '#332d36', text: '#f5b2cf', muted: '#c39dac', line: '#f5b2cf38', accent: '#f5b2cf' },
    ember: { label: 'Ember', bg: '#141110', panel: '#211a17', panel2: '#2b221d', text: '#f6e7d8', muted: '#c2a894', line: '#f6e7d833', accent: '#f4ac61' },
    mint: { label: 'Mint', bg: '#0e1514', panel: '#16211f', panel2: '#1d2b28', text: '#e3f3ee', muted: '#9dbbb3', line: '#e3f3ee2b', accent: '#64d995' }
};
const DEFAULTS = { preset: 'midnight', accent: '', visualizer: true, vizStyle: 'bars', dots: true, art: true };
const DEFAULT_ART = 'audio/default-cover.svg';
// The alternate theme track lives outside audio/library.json, so it is added here.
const EXTRA_TRACKS = [{ src: 'media/tuffestcolor.mp3', title: 'Feeling yummy x righteously', artist: 'Ayesha', album: 'Alternate theme track', artwork: DEFAULT_ART }];
const FALLBACK_TRACKS = [
    { src: 'audio/ice-zertal.mp3?v=21f203323fe30c95', title: 'ice', artist: 'ZERTAL', album: 'phase', artwork: DEFAULT_ART },
    ...EXTRA_TRACKS
];

const $ = id => document.getElementById(id);
const audio = $('kt-audio');
const els = {
    art: $('kt-art'), title: $('kt-now-title'), meta: $('kt-now-meta'), elapsed: $('kt-elapsed'), duration: $('kt-duration'),
    seek: $('kt-seek'), play: $('kt-play'), prev: $('kt-prev'), next: $('kt-next'), shuffle: $('kt-shuffle'), repeat: $('kt-repeat'),
    volume: $('kt-volume'), volumeOut: $('kt-volume-out'), queue: $('kt-queue'), presets: $('kt-presets'), accent: $('kt-accent'),
    accentReset: $('kt-accent-reset'), vizStyle: $('kt-viz-style'), optViz: $('kt-opt-viz'), optDots: $('kt-opt-dots'), optArt: $('kt-opt-art'),
    reset: $('kt-reset'), viz: $('kt-viz'), live: $('kt-live')
};
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let tracks = [];
let current = 0;
let shuffle = false;
let repeat = 'off'; // 'off' | 'all' | 'one'
let prefs = loadPrefs();
let audioCtx = null, analyser = null, freq = null, wave = null, vizFrame = 0, seekHeld = false;

function loadPrefs() {
    let saved = {};
    try {
        const parsed = JSON.parse(localStorage.getItem(PREFS_KEY));
        if (parsed && typeof parsed === 'object') saved = parsed;
    } catch {}
    const merged = { ...DEFAULTS };
    if (typeof saved.preset === 'string' && PRESETS[saved.preset]) merged.preset = saved.preset;
    if (typeof saved.accent === 'string' && /^#[0-9a-f]{6}$/i.test(saved.accent)) merged.accent = saved.accent;
    for (const key of ['visualizer', 'dots', 'art']) if (typeof saved[key] === 'boolean') merged[key] = saved[key];
    if (saved.vizStyle === 'bars' || saved.vizStyle === 'wave') merged.vizStyle = saved.vizStyle;
    return merged;
}
function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {} }

function luminance(hex) {
    const channel = value => { const n = parseInt(value, 16) / 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * channel(hex.slice(1, 3)) + 0.7152 * channel(hex.slice(3, 5)) + 0.0722 * channel(hex.slice(5, 7));
}
function applyPrefs() {
    const preset = PRESETS[prefs.preset] || PRESETS.midnight;
    const accent = /^#[0-9a-f]{6}$/i.test(prefs.accent) ? prefs.accent : preset.accent;
    const root = document.documentElement.style;
    root.setProperty('--kt-bg', preset.bg); root.setProperty('--kt-panel', preset.panel); root.setProperty('--kt-panel-2', preset.panel2);
    root.setProperty('--kt-text', preset.text); root.setProperty('--kt-muted', preset.muted); root.setProperty('--kt-line', preset.line);
    root.setProperty('--kt-accent', accent); root.setProperty('--kt-on-accent', luminance(accent) > 0.34 ? '#111113' : '#ffffff');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.content = preset.bg;
    document.body.classList.toggle('kt-dots', prefs.dots);
    document.body.classList.toggle('kt-show-art', prefs.art);
    els.viz.hidden = !prefs.visualizer;
    els.accent.value = accent;
    els.accentReset.hidden = !prefs.accent;
    els.vizStyle.value = prefs.vizStyle;
    els.vizStyle.disabled = !prefs.visualizer;
    els.optViz.checked = prefs.visualizer; els.optDots.checked = prefs.dots; els.optArt.checked = prefs.art;
    for (const button of els.presets.children) button.setAttribute('aria-pressed', String(button.dataset.preset === prefs.preset));
    resizeViz();
}
function updatePrefs(patch) { prefs = { ...prefs, ...patch }; savePrefs(); applyPrefs(); }

function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) return '0:00';
    const total = Math.floor(seconds);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
function trackLabel(track) { return track.artist ? `${track.title} — ${track.artist}` : track.title; }

function renderQueue() {
    els.queue.replaceChildren(...tracks.map((track, index) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button'; button.dataset.index = String(index);
        if (index === current) button.setAttribute('aria-current', 'true');
        const number = document.createElement('span'); number.className = 'kt-queue-index'; number.setAttribute('aria-hidden', 'true');
        number.textContent = index === current ? '▶' : String(index + 1).padStart(2, '0');
        const copy = document.createElement('span');
        const title = document.createElement('span'); title.className = 'kt-queue-title'; title.textContent = track.title;
        const artist = document.createElement('span'); artist.className = 'kt-queue-artist'; artist.textContent = track.artist || 'Unknown artist';
        copy.append(title, artist);
        button.append(number, copy);
        button.setAttribute('aria-label', `Play ${trackLabel(track)}`);
        item.append(button);
        return item;
    }));
}

// --- Playback -----------------------------------------------------------------
function syncPlayButton() {
    const playing = !audio.paused && !audio.ended;
    els.play.classList.toggle('is-playing', playing);
    els.play.setAttribute('aria-pressed', String(playing));
    els.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    els.play.title = playing ? 'Pause' : 'Play';
}
function syncTransport() {
    els.shuffle.setAttribute('aria-pressed', String(shuffle));
    const repeatLabel = repeat === 'off' ? 'Repeat: off' : repeat === 'all' ? 'Repeat: all' : 'Repeat: one';
    els.repeat.setAttribute('aria-pressed', String(repeat !== 'off'));
    els.repeat.dataset.mode = repeat;
    els.repeat.setAttribute('aria-label', `${repeatLabel} (click to change)`);
    els.repeat.title = repeatLabel;
}
function loadTrack(index, play = false) {
    if (!tracks.length) return;
    current = (index + tracks.length) % tracks.length;
    const track = tracks[current];
    audio.src = track.src;
    els.title.textContent = track.title;
    els.meta.textContent = [track.artist, track.album].filter(Boolean).join(' · ');
    els.art.src = track.artwork || DEFAULT_ART;
    els.art.alt = `${track.title} artwork`;
    els.seek.value = '0'; els.elapsed.textContent = '0:00'; els.duration.textContent = '0:00';
    document.title = `${track.title} — kYuutube`;
    renderQueue();
    if (play) void playTrack();
}
async function ensureGraph() {
    if (audioCtx) { if (audioCtx.state === 'suspended') await audioCtx.resume().catch(() => {}); return; }
    const Engine = window.AudioContext || window.webkitAudioContext;
    if (!Engine) return;
    try {
        audioCtx = new Engine();
        const source = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.78;
        freq = new Uint8Array(analyser.frequencyBinCount);
        wave = new Uint8Array(analyser.fftSize);
        source.connect(analyser); analyser.connect(audioCtx.destination);
        if (audioCtx.state === 'suspended') await audioCtx.resume().catch(() => {});
    } catch { analyser = null; }
}
async function playTrack() {
    try {
        await ensureGraph();
        await audio.play();
    } catch (error) {
        els.live.textContent = error?.name === 'NotAllowedError'
            ? 'Your browser blocked playback. Press play to listen.'
            : 'This track could not be played. Press play to retry.';
    }
}
function stepTrack(direction, auto = false) {
    if (!tracks.length) return;
    const wraps = repeat === 'off' && !shuffle;
    if (auto && wraps && current + direction < 0) { audio.currentTime = 0; syncPlayButton(); return; }
    if (auto && wraps && current + direction >= tracks.length) {
        audio.pause(); audio.currentTime = 0; syncPlayButton(); els.live.textContent = 'Queue finished.';
        return;
    }
    let next;
    if (shuffle && tracks.length > 1) {
        do { next = Math.floor(Math.random() * tracks.length); } while (next === current);
    } else next = (current + direction + tracks.length) % tracks.length;
    loadTrack(next, true);
}

audio.addEventListener('play', () => { syncPlayButton(); syncViz(); });
audio.addEventListener('pause', () => { syncPlayButton(); syncViz(); });
audio.addEventListener('ended', () => { syncPlayButton(); stepTrack(1, true); });
audio.addEventListener('error', () => { els.live.textContent = 'This track could not be loaded.'; syncPlayButton(); });
audio.addEventListener('loadedmetadata', () => {
    els.duration.textContent = formatTime(audio.duration);
    els.seek.max = String(isFinite(audio.duration) ? Math.max(1, audio.duration) : 1);
});
audio.addEventListener('timeupdate', () => {
    if (seekHeld) return;
    els.seek.value = String(audio.currentTime || 0);
    els.elapsed.textContent = formatTime(audio.currentTime);
});
audio.addEventListener('volumechange', () => {
    const percent = Math.round(audio.volume * 100);
    els.volume.value = String(percent); els.volumeOut.textContent = `${percent}%`;
});
els.art.addEventListener('error', () => { if (els.art.getAttribute('src') !== DEFAULT_ART) els.art.src = DEFAULT_ART; });
els.play.addEventListener('click', () => { if (audio.paused || audio.ended) void playTrack(); else audio.pause(); });
els.prev.addEventListener('click', () => { if (audio.currentTime > 3) { audio.currentTime = 0; return; } stepTrack(-1); });
els.next.addEventListener('click', () => stepTrack(1));
els.shuffle.addEventListener('click', () => { shuffle = !shuffle; syncTransport(); els.live.textContent = shuffle ? 'Shuffle on.' : 'Shuffle off.'; });
els.repeat.addEventListener('click', () => {
    repeat = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off';
    audio.loop = repeat === 'one';
    syncTransport(); els.live.textContent = `Repeat ${repeat}.`;
});
els.queue.addEventListener('click', event => {
    const button = event.target.closest('button[data-index]');
    if (!button) return;
    const index = Number(button.dataset.index);
    if (index === current) { if (audio.paused) void playTrack(); else audio.pause(); return; }
    loadTrack(index, true);
});
els.seek.addEventListener('pointerdown', () => { seekHeld = true; });
els.seek.addEventListener('input', () => {
    const value = Number(els.seek.value);
    els.elapsed.textContent = formatTime(value);
    if (!seekHeld && isFinite(audio.duration)) audio.currentTime = value;
});
function releaseSeek() {
    if (!seekHeld) return;
    seekHeld = false;
    if (isFinite(audio.duration)) audio.currentTime = Number(els.seek.value);
}
window.addEventListener('pointerup', releaseSeek);
window.addEventListener('pointercancel', releaseSeek);
els.seek.addEventListener('change', () => { if (seekHeld) releaseSeek(); });
els.volume.addEventListener('input', () => { audio.volume = Math.min(1, Math.max(0, Number(els.volume.value) / 100)); });
window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest('input, select, textarea, button, a')) return;
    if (event.key === ' ') { event.preventDefault(); els.play.click(); }
    else if (event.key === 'ArrowRight' && isFinite(audio.duration)) { audio.currentTime = Math.min(audio.duration, audio.currentTime + 5); }
    else if (event.key === 'ArrowLeft' && isFinite(audio.duration)) { audio.currentTime = Math.max(0, audio.currentTime - 5); }
});

// --- Visualizer ---------------------------------------------------------------
// The animation loop only runs while audio is playing, the canvas is visible and
// motion is allowed; otherwise a single idle frame is painted and the loop stops.
function vizActive() {
    return !!analyser && !els.viz.hidden && !audio.paused && !audio.ended && !document.hidden && !reducedMotion.matches;
}
function resizeViz() {
    if (!els.viz) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round((els.viz.clientWidth || 300) * dpr));
    const height = Math.max(1, Math.round((els.viz.clientHeight || 72) * dpr));
    if (els.viz.width !== width || els.viz.height !== height) { els.viz.width = width; els.viz.height = height; }
    els.viz.dataset.dpr = String(dpr);
    drawViz();
}
function drawViz() {
    const canvas = els.viz, context = canvas.getContext('2d');
    if (!context || els.viz.hidden) return;
    const dpr = Number(canvas.dataset.dpr) || 1, width = canvas.width, height = canvas.height;
    context.clearRect(0, 0, width, height);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--kt-accent').trim() || '#c6c6da';
    const active = !!analyser && !audio.paused && !audio.ended;
    if (active && prefs.vizStyle === 'wave') {
        analyser.getByteTimeDomainData(wave);
        context.lineWidth = 2 * dpr; context.strokeStyle = accent; context.lineJoin = 'round'; context.beginPath();
        const total = 140;
        for (let i = 0; i <= total; i += 1) {
            const sample = wave[Math.min(wave.length - 1, Math.floor(i / total * (wave.length - 1)))];
            const x = (i / total) * width, y = height / 2 + ((sample - 128) / 128) * height * 0.42;
            if (i === 0) context.moveTo(x, y); else context.lineTo(x, y);
        }
        context.stroke();
        return;
    }
    const bars = 36, gap = Math.max(2 * dpr, width * 0.007), barWidth = (width - gap * (bars - 1)) / bars;
    if (active) analyser.getByteFrequencyData(freq);
    context.fillStyle = accent;
    for (let i = 0; i < bars; i += 1) {
        const value = active ? freq[Math.floor((i / bars) ** 1.6 * freq.length * 0.72)] / 255 : 0;
        const barHeight = Math.max(3 * dpr, value * height * 0.92);
        const x = i * (barWidth + gap), y = height - barHeight, radius = Math.min(barWidth / 2, 3 * dpr);
        context.globalAlpha = active ? 0.55 + value * 0.45 : 0.3;
        context.beginPath();
        if (context.roundRect) context.roundRect(x, y, barWidth, barHeight, [radius, radius, 0, 0]);
        else context.rect(x, y, barWidth, barHeight);
        context.fill();
    }
    context.globalAlpha = 1;
}
function vizLoop() {
    vizFrame = 0;
    if (!vizActive()) { drawViz(); return; }
    drawViz();
    vizFrame = requestAnimationFrame(vizLoop);
}
function syncViz() {
    if (vizFrame) { cancelAnimationFrame(vizFrame); vizFrame = 0; }
    if (vizActive()) vizFrame = requestAnimationFrame(vizLoop);
    else drawViz();
}
document.addEventListener('visibilitychange', syncViz);
window.addEventListener('resize', resizeViz, { passive: true });
reducedMotion.addEventListener?.('change', syncViz);
if ('ResizeObserver' in window) new ResizeObserver(resizeViz).observe(els.viz.parentElement);

// --- Customization controls ---------------------------------------------------
for (const [key, preset] of Object.entries(PRESETS)) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'kt-preset'; button.dataset.preset = key;
    button.setAttribute('aria-pressed', 'false');
    const swatch = document.createElement('span'); swatch.className = 'kt-swatch'; swatch.setAttribute('aria-hidden', 'true');
    swatch.style.background = `linear-gradient(135deg, ${preset.bg} 0 48%, ${preset.accent} 48%)`;
    button.append(swatch, document.createTextNode(preset.label));
    button.addEventListener('click', () => { updatePrefs({ preset: key, accent: '' }); els.live.textContent = `${preset.label} theme applied.`; });
    els.presets.append(button);
}
els.accent.addEventListener('input', () => updatePrefs({ accent: els.accent.value }));
els.accentReset.addEventListener('click', () => updatePrefs({ accent: '' }));
els.vizStyle.addEventListener('change', () => { updatePrefs({ vizStyle: els.vizStyle.value }); syncViz(); });
els.optViz.addEventListener('change', () => { updatePrefs({ visualizer: els.optViz.checked }); syncViz(); });
els.optDots.addEventListener('change', () => updatePrefs({ dots: els.optDots.checked }));
els.optArt.addEventListener('change', () => updatePrefs({ art: els.optArt.checked }));
els.reset.addEventListener('click', () => { prefs = { ...DEFAULTS }; savePrefs(); applyPrefs(); syncViz(); els.live.textContent = 'Customization reset to defaults.'; });

// --- Boot ---------------------------------------------------------------------
async function loadLibrary() {
    try {
        const response = await fetch('audio/library.json', { cache: 'no-store' });
        if (!response.ok) throw new Error('Library unavailable');
        const library = await response.json();
        const listed = Array.isArray(library.tracks) ? library.tracks.filter(track =>
            track && typeof track.src === 'string' && track.src.startsWith('audio/') && typeof track.title === 'string') : [];
        if (!listed.length) return FALLBACK_TRACKS;
        return [...listed, ...EXTRA_TRACKS];
    } catch { return FALLBACK_TRACKS; }
}

function isEmbedded() {
    try { return window.self !== window.top; } catch { return true; }
}

async function start() {
    if (isEmbedded()) {
        document.body.classList.add('kt-embedded');
        for (const link of document.querySelectorAll('a[href^="index.html"]')) {
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
        }
    }
    audio.volume = 0.6;
    applyPrefs(); syncTransport(); syncPlayButton();
    tracks = await loadLibrary();
    audio.loop = false;
    loadTrack(0);
    resizeViz();
}
void start();
