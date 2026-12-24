// kYuutube UI Mockup: reproduces the opened playlist, fullscreen player, and
// fullscreen player + queue views using the site's two included tracks.
const DEFAULT_ART = 'audio/artwork/ice-zertal.jpg';
const TRACKS = [
    {
        id: 'ice',
        src: 'audio/ice-zertal.mp3?v=21f203323fe30c95',
        title: 'ice',
        artist: 'ZERTAL',
        album: 'phase',
        artwork: 'audio/artwork/ice-zertal.jpg',
        duration: 131.64,
        theme: {
            bg: '#121118',
            accent: '#c2b8ff',
            accentInk: '#1b133d',
            maroon: '#3a2a75',
            maroonStrong: '#533ca3',
            maroonSoft: 'rgba(83, 60, 163, 0.38)',
            border: 'rgba(194, 184, 255, 0.44)',
            glow: 'rgba(145, 130, 255, 0.5)',
            glow1: 'rgba(98, 72, 224, 0.3)',
            glow2: 'rgba(58, 92, 196, 0.24)',
        },
        lyrics: [
            { t: 0, text: 'Instrumental intro' },
            { t: 18, text: 'Cold neon lights drift past the window' },
            { t: 36, text: 'Sub-bass echoing through the static' },
            { t: 54, text: 'Frozen reflections in the glass' },
            { t: 74, text: 'Lost inside the midnight phase' },
            { t: 94, text: 'Everything slows down to the beat' },
            { t: 112, text: 'Fading out into the blue' },
        ],
    },
    {
        id: 'tuffestcolor',
        src: 'media/tuffestcolor.mp3',
        title: 'Feeling yummy x righteously',
        artist: 'Ayesha',
        album: 'Alternate theme track',
        artwork: 'audio/artwork/tuffestcolor.jpg',
        duration: 165,
        theme: {
            bg: '#181016',
            accent: '#f5b2cf',
            accentInk: '#360d22',
            maroon: '#6c1c42',
            maroonStrong: '#96255a',
            maroonSoft: 'rgba(150, 37, 90, 0.38)',
            border: 'rgba(245, 178, 207, 0.45)',
            glow: 'rgba(245, 150, 196, 0.52)',
            glow1: 'rgba(218, 62, 140, 0.28)',
            glow2: 'rgba(148, 38, 110, 0.24)',
        },
        lyrics: [
            { t: 0, text: 'Preview mashup starting' },
            { t: 22, text: 'Pink lights flashing on the floor' },
            { t: 48, text: 'Turn the speakers all the way up' },
            { t: 74, text: 'Synced lyrics mockup preview' },
            { t: 102, text: 'Energy rising through the chorus' },
            { t: 128, text: 'Late night drive on repeat' },
            { t: 150, text: 'Outro fade' },
        ],
    },
];

const $ = id => document.getElementById(id);
const audio = $('ku-audio');
const els = {
    backdropImg: $('ku-backdrop-img'),
    playlistView: $('ku-playlist-view'),
    fsView: $('ku-fs-view'),
    fsGrid: $('ku-fs-grid'),
    fsQueue: $('ku-fs-queue'),
    trackCount: $('ku-track-count'),
    trackList: $('ku-track-list'),
    queueList: $('ku-queue-list'),
    queueCount: $('ku-queue-count'),
    lyricsList: $('ku-lyrics-list'),
    floatingBadge: $('ku-floating-open'),
    floatingArt: $('ku-floating-art'),
    quickPopover: $('ku-quick-popover'),
    githubDialog: $('ku-github-dialog'),
    ghBody: $('ku-gh-body'),
    barArt: $('ku-bar-art'),
    barTitle: $('ku-bar-title'),
    barArtist: $('ku-bar-artist'),
    barLike: $('ku-bar-like'),
    fsArt: $('ku-fs-art'),
    fsTitle: $('ku-fs-title'),
    fsArtist: $('ku-fs-artist'),
    fsLike: $('ku-fs-like'),
    play: $('ku-play'),
    fsPlay: $('ku-fs-play'),
    shuffle: $('ku-shuffle'),
    fsShuffle: $('ku-fs-shuffle'),
    qShuffle: $('ku-q-shuffle'),
    repeat: $('ku-repeat'),
    fsRepeat: $('ku-fs-repeat'),
    qRepeat: $('ku-q-repeat'),
    seek: $('ku-seek'),
    fsSeek: $('ku-fs-seek'),
    elapsed: $('ku-elapsed'),
    duration: $('ku-duration'),
    fsElapsed: $('ku-fs-elapsed'),
    fsDuration: $('ku-fs-duration'),
    volume: $('ku-volume'),
    fsVolume: $('ku-fs-volume'),
    fsLyricsToggle: $('ku-fs-lyrics-toggle'),
    fsQueueToggle: $('ku-fs-queue-toggle'),
    pinBtn: $('ku-pin-btn'),
    live: $('ku-live'),
};

const state = {
    queue: TRACKS.map(t => t.id),
    index: 0,
    shuffle: false,
    repeat: false,
    liked: new Set(['ice', 'tuffestcolor']),
    fullscreen: false,
    queueOpen: false,
    quickOpen: false,
    pinned: false,
    lastVol: 0.7,
    seeking: false,
};

const trackById = id => TRACKS.find(t => t.id === id) || TRACKS[0];
const currentTrack = () => trackById(state.queue[state.index] || TRACKS[0].id);

function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
}

function announce(msg) {
    if (els.live) els.live.textContent = msg;
}

function applyTheme(track) {
    const t = track.theme;
    if (!t) return;
    const root = document.documentElement.style;
    root.setProperty('--ku-bg', t.bg);
    root.setProperty('--ku-pink', t.accent);
    root.setProperty('--ku-pink-ink', t.accentInk);
    root.setProperty('--ku-maroon', t.maroon);
    root.setProperty('--ku-maroon-strong', t.maroonStrong);
    root.setProperty('--ku-maroon-soft', t.maroonSoft);
    root.setProperty('--ku-accent-border', t.border);
    root.setProperty('--ku-accent-glow', t.glow);
    root.setProperty('--ku-glow-1', t.glow1);
    root.setProperty('--ku-glow-2', t.glow2);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.bg);
}

function setSliderFill(input, value, max) {
    const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
    input.style.setProperty('--pct', `${pct.toFixed(2)}%`);
}

function syncVolume(v) {
    const clamped = Math.max(0, Math.min(1, v));
    audio.volume = clamped;
    audio.muted = clamped === 0;
    els.volume.value = String(clamped);
    els.fsVolume.value = String(clamped);
    setSliderFill(els.volume, clamped, 1);
    setSliderFill(els.fsVolume, clamped, 1);
}

function syncToggles() {
    for (const btn of [els.shuffle, els.fsShuffle, els.qShuffle]) {
        btn.classList.toggle('is-active', state.shuffle);
        btn.setAttribute('aria-pressed', String(state.shuffle));
    }
    for (const btn of [els.repeat, els.fsRepeat, els.qRepeat]) {
        btn.classList.toggle('is-active', state.repeat);
        btn.setAttribute('aria-pressed', String(state.repeat));
    }
    const liked = state.liked.has(currentTrack().id);
    for (const btn of [els.barLike, els.fsLike]) {
        btn.classList.toggle('is-liked', liked);
        btn.setAttribute('aria-pressed', String(liked));
    }
    const playing = !audio.paused && !audio.ended;
    for (const btn of [els.play, els.fsPlay]) {
        btn.classList.toggle('is-playing', playing);
        btn.setAttribute('aria-pressed', String(playing));
        btn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }
}

function setQuickPopover(open) {
    state.quickOpen = open;
    els.quickPopover.hidden = !open;
    els.floatingBadge.setAttribute('aria-expanded', String(open));
}

function openGithubDialog(featureName) {
    els.ghBody.textContent = featureName
        ? `${featureName} is available in the full desktop app. Download via GitHub to use it.`
        : 'Download via GitHub to use this feature.';
    if (typeof els.githubDialog.showModal === 'function') {
        if (!els.githubDialog.open) els.githubDialog.showModal();
    } else {
        els.githubDialog.setAttribute('open', '');
    }
}

function closeGithubDialog() {
    if (typeof els.githubDialog.close === 'function' && els.githubDialog.open) {
        els.githubDialog.close();
    } else {
        els.githubDialog.removeAttribute('open');
    }
}

function syncView() {
    document.body.classList.toggle('is-fullscreen', state.fullscreen);
    els.playlistView.hidden = state.fullscreen;
    els.fsView.hidden = !state.fullscreen;
    els.fsQueue.hidden = !state.queueOpen;
    els.fsGrid.classList.toggle('has-queue', state.queueOpen);
    els.fsQueueToggle.classList.toggle('is-active', state.queueOpen);
    els.fsQueueToggle.setAttribute('aria-pressed', String(state.queueOpen));
    els.fsLyricsToggle.classList.toggle('is-active', true);
    if (state.fullscreen) setQuickPopover(false);
}

function openFullscreen(withQueue = false) {
    state.fullscreen = true;
    state.queueOpen = withQueue;
    syncView();
}

function closeFullscreen() {
    state.fullscreen = false;
    syncView();
}

function renderLyrics() {
    const track = currentTrack();
    const frag = document.createDocumentFragment();
    track.lyrics.forEach((line, i) => {
        const div = document.createElement('div');
        div.className = 'ku-lyric-line';
        div.dataset.idx = String(i);
        div.dataset.time = String(line.t);
        div.textContent = line.text;
        div.addEventListener('click', () => {
            audio.currentTime = Math.min(line.t, audio.duration || track.duration);
            updateProgress();
            void playCurrent();
        });
        frag.append(div);
    });
    els.lyricsList.replaceChildren(frag);
    highlightActiveLyric(audio.currentTime || 0);
}

function highlightActiveLyric(time) {
    const track = currentTrack();
    let active = 0;
    for (let i = 0; i < track.lyrics.length; i++) {
        if (time >= track.lyrics[i].t) active = i;
    }
    const nodes = els.lyricsList.children;
    for (let i = 0; i < nodes.length; i++) {
        const dist = Math.abs(i - active);
        nodes[i].classList.toggle('is-active', dist === 0);
        nodes[i].classList.toggle('is-near', dist === 1);
        nodes[i].classList.toggle('is-far', dist >= 3);
    }
}

function renderTrackList() {
    const activeId = currentTrack().id;
    els.trackCount.textContent = `${TRACKS.length} ${TRACKS.length === 1 ? 'track' : 'tracks'}`;
    const frag = document.createDocumentFragment();
    for (const track of TRACKS) {
        const li = document.createElement('li');
        li.className = `ku-track-row${track.id === activeId ? ' is-active' : ''}`;

        const main = document.createElement('button');
        main.type = 'button';
        main.className = 'ku-track-main';
        main.innerHTML = `<img class="ku-track-thumb" src="${track.artwork}" alt="${track.title} cover">`;
        const copy = document.createElement('span');
        copy.className = 'ku-track-copy';
        const title = document.createElement('span');
        title.className = 'ku-track-title';
        title.textContent = track.title;
        const sub = document.createElement('span');
        sub.className = 'ku-track-sub';
        sub.textContent = `${track.artist} · ${track.album} · ${formatTime(track.duration)}`;
        copy.append(title, sub);
        main.append(copy);
        main.addEventListener('click', () => {
            const qIdx = state.queue.indexOf(track.id);
            if (qIdx >= 0) {
                loadTrack(qIdx, true);
            } else {
                state.queue.push(track.id);
                loadTrack(state.queue.length - 1, true);
            }
        });

        const actions = document.createElement('div');
        actions.className = 'ku-track-actions';

        const playNextBtn = document.createElement('button');
        playNextBtn.type = 'button';
        playNextBtn.className = 'ku-row-btn';
        playNextBtn.title = 'Play next';
        playNextBtn.setAttribute('aria-label', `Play ${track.title} next`);
        playNextBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 9 6-9 6z" fill="currentColor" stroke="none"/><path d="M18 6v12"/></svg>';
        playNextBtn.addEventListener('click', () => {
            state.queue.splice(state.index + 1, 0, track.id);
            renderQueue();
            announce(`Added ${track.title} to play next`);
        });

        const addQBtn = document.createElement('button');
        addQBtn.type = 'button';
        addQBtn.className = 'ku-row-btn';
        addQBtn.title = 'Add to queue';
        addQBtn.setAttribute('aria-label', `Add ${track.title} to queue`);
        addQBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h12M4 12h12M4 18h8M19 15v6M16 18h6"/></svg>';
        addQBtn.addEventListener('click', () => {
            state.queue.push(track.id);
            renderQueue();
            announce(`Added ${track.title} to queue`);
        });

        actions.append(playNextBtn, addQBtn);
        li.append(main, actions);
        frag.append(li);
    }
    els.trackList.replaceChildren(frag);
}

function renderQueue() {
    els.queueCount.textContent = `${state.queue.length} ${state.queue.length === 1 ? 'track' : 'tracks'} in queue`;
    const frag = document.createDocumentFragment();
    state.queue.forEach((id, i) => {
        const track = trackById(id);
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ku-queue-item${i === state.index ? ' is-active' : ''}`;
        btn.innerHTML = `<span class="ku-queue-handle" aria-hidden="true"></span><img src="${track.artwork}" alt="">`;
        const copy = document.createElement('span');
        copy.className = 'ku-queue-item-copy';
        const title = document.createElement('span');
        title.className = 'ku-queue-item-title';
        title.textContent = track.title;
        const meta = document.createElement('span');
        meta.className = 'ku-queue-item-meta';
        meta.textContent = `${formatTime(track.duration)} · ${track.artist}`;
        copy.append(title, meta);
        btn.append(copy);
        btn.addEventListener('click', () => loadTrack(i, true));
        li.append(btn);
        frag.append(li);
    });
    els.queueList.replaceChildren(frag);
}

function updateTrackUI() {
    const track = currentTrack();
    const art = track.artwork || DEFAULT_ART;
    applyTheme(track);
    els.barArt.src = art;
    els.fsArt.src = art;
    els.floatingArt.src = art;
    els.backdropImg.style.backgroundImage = `url('${art}')`;
    els.barTitle.textContent = track.title;
    els.barArtist.textContent = track.artist;
    els.fsTitle.textContent = track.title;
    els.fsArtist.textContent = track.artist;
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : track.duration;
    els.duration.textContent = formatTime(dur);
    els.fsDuration.textContent = formatTime(dur);
    renderTrackList();
    renderQueue();
    renderLyrics();
    syncToggles();
}

function loadTrack(queueIndex, autoPlay = false) {
    state.index = ((queueIndex % state.queue.length) + state.queue.length) % state.queue.length;
    const track = currentTrack();
    if (audio.src !== new URL(track.src, document.baseURI).href) {
        audio.src = track.src;
        audio.load();
    } else if (autoPlay) {
        audio.currentTime = 0;
    }
    updateTrackUI();
    updateProgress();
    if (autoPlay) void playCurrent();
}

async function playCurrent() {
    try {
        await audio.play();
    } catch {
        // Browser autoplay or missing gesture; keep UI honest.
    }
    syncToggles();
}

function togglePlay() {
    if (audio.paused) void playCurrent();
    else audio.pause();
    syncToggles();
}

function stepTrack(delta) {
    if (state.queue.length === 0) return;
    if (state.shuffle && state.queue.length > 1) {
        let next = state.index;
        while (next === state.index) next = Math.floor(Math.random() * state.queue.length);
        loadTrack(next, true);
        return;
    }
    loadTrack(state.index + delta, true);
}

function updateProgress() {
    if (state.seeking) return;
    const track = currentTrack();
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : track.duration;
    const cur = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
    els.seek.value = String(pct);
    els.fsSeek.value = String(pct);
    setSliderFill(els.seek, pct, 100);
    setSliderFill(els.fsSeek, pct, 100);
    els.elapsed.textContent = formatTime(cur);
    els.fsElapsed.textContent = formatTime(cur);
    els.duration.textContent = formatTime(dur);
    els.fsDuration.textContent = formatTime(dur);
    highlightActiveLyric(cur);
}

function wireSeek(input) {
    input.addEventListener('input', () => {
        state.seeking = true;
        const pct = Number(input.value);
        setSliderFill(els.seek, pct, 100);
        setSliderFill(els.fsSeek, pct, 100);
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : currentTrack().duration;
        const t = (pct / 100) * dur;
        els.elapsed.textContent = formatTime(t);
        els.fsElapsed.textContent = formatTime(t);
        highlightActiveLyric(t);
    });
    input.addEventListener('change', () => {
        const pct = Number(input.value);
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : currentTrack().duration;
        audio.currentTime = (pct / 100) * dur;
        state.seeking = false;
        updateProgress();
    });
}

function wireLike(btn) {
    btn.addEventListener('click', () => {
        const id = currentTrack().id;
        if (state.liked.has(id)) state.liked.delete(id);
        else state.liked.add(id);
        syncToggles();
    });
}

function toggleShuffle() { state.shuffle = !state.shuffle; syncToggles(); }
function toggleRepeat() { state.repeat = !state.repeat; syncToggles(); }
function toggleMute() {
    if (audio.muted || audio.volume === 0) syncVolume(state.lastVol || 0.7);
    else { state.lastVol = audio.volume; syncVolume(0); }
}

// Close button: close the page completely (with safe fallback if browser blocks window.close)
$('ku-win-close').addEventListener('click', () => {
    window.close();
    setTimeout(() => {
        if (!window.closed) {
            if (window.history.length > 1) window.history.back();
            else window.location.href = 'index.html';
        }
    }, 120);
});

// Sidebar icons other than Home open "Download via GitHub"
document.querySelectorAll('[data-github-feature]').forEach(btn => {
    btn.addEventListener('click', () => openGithubDialog(btn.dataset.githubFeature));
});
$('ku-gh-close').addEventListener('click', closeGithubDialog);
$('ku-gh-ok').addEventListener('click', closeGithubDialog);
els.githubDialog.addEventListener('click', e => {
    if (e.target === els.githubDialog) closeGithubDialog();
});

// Right-side Quick Access blob toggles the non-intrusive explanation popover
els.floatingBadge.addEventListener('click', () => setQuickPopover(!state.quickOpen));
$('ku-quick-close').addEventListener('click', () => setQuickPopover(false));
$('ku-quick-ok').addEventListener('click', () => setQuickPopover(false));
document.addEventListener('pointerdown', e => {
    if (!state.quickOpen) return;
    if (e.target.closest('#ku-quick-popover, #ku-floating-open')) return;
    setQuickPopover(false);
});

// Playback event bindings
els.play.addEventListener('click', togglePlay);
els.fsPlay.addEventListener('click', togglePlay);
$('ku-prev').addEventListener('click', () => stepTrack(-1));
$('ku-fs-prev').addEventListener('click', () => stepTrack(-1));
$('ku-next').addEventListener('click', () => stepTrack(1));
$('ku-fs-next').addEventListener('click', () => stepTrack(1));
[els.shuffle, els.fsShuffle, els.qShuffle].forEach(b => b.addEventListener('click', toggleShuffle));
[els.repeat, els.fsRepeat, els.qRepeat].forEach(b => b.addEventListener('click', toggleRepeat));
[$('ku-mute'), $('ku-fs-mute')].forEach(b => b.addEventListener('click', toggleMute));
[els.volume, els.fsVolume].forEach(inp => inp.addEventListener('input', () => {
    const v = Number(inp.value);
    if (v > 0) state.lastVol = v;
    syncVolume(v);
}));
wireSeek(els.seek);
wireSeek(els.fsSeek);
wireLike(els.barLike);
wireLike(els.fsLike);

// View transitions (Playlist -> Fullscreen -> Fullscreen + Queue)
$('ku-open-fs-art').addEventListener('click', () => openFullscreen(false));
$('ku-open-lyrics').addEventListener('click', () => openFullscreen(false));
$('ku-open-queue').addEventListener('click', () => openFullscreen(true));
$('ku-fs-close').addEventListener('click', closeFullscreen);
els.fsQueueToggle.addEventListener('click', () => {
    state.queueOpen = !state.queueOpen;
    syncView();
});
els.fsLyricsToggle.addEventListener('click', () => {
    if (state.queueOpen) { state.queueOpen = false; syncView(); }
});

// Playlist hero buttons
$('ku-play-all').addEventListener('click', () => {
    state.queue = TRACKS.map(t => t.id);
    loadTrack(0, true);
});
$('ku-shuffle-all').addEventListener('click', () => {
    state.shuffle = true;
    state.queue = [...TRACKS.map(t => t.id)].sort(() => Math.random() - 0.5);
    loadTrack(0, true);
});
$('ku-add-all').addEventListener('click', () => {
    state.queue.push(...TRACKS.map(t => t.id));
    renderQueue();
    announce('Added all tracks to queue');
});
els.pinBtn.addEventListener('click', () => {
    state.pinned = !state.pinned;
    els.pinBtn.classList.toggle('is-active', state.pinned);
    els.pinBtn.setAttribute('aria-pressed', String(state.pinned));
});
$('ku-q-clear').addEventListener('click', () => {
    state.queue = TRACKS.map(t => t.id);
    state.index = 0;
    loadTrack(0, false);
});

// Audio lifecycle
audio.addEventListener('play', syncToggles);
audio.addEventListener('pause', syncToggles);
audio.addEventListener('timeupdate', updateProgress);
audio.addEventListener('loadedmetadata', () => {
    const track = currentTrack();
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
        track.duration = audio.duration;
        renderTrackList();
        renderQueue();
    }
    updateProgress();
});
audio.addEventListener('ended', () => {
    if (state.repeat) { audio.currentTime = 0; void playCurrent(); }
    else stepTrack(1);
});

// Keyboard shortcuts
window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        if (state.quickOpen) { setQuickPopover(false); return; }
        if (state.fullscreen) { closeFullscreen(); return; }
    }
    if (e.target.closest('input, button, a, dialog')) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
});

// Initial mount
syncVolume(0.7);
loadTrack(0, false);
syncView();
