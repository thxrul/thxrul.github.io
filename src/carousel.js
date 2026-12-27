// Liquid repository field: blobs drift on their own and swell in place under the pointer.
export function mountCarousel(projects, container, openProject) {
    const toggle = document.getElementById('projects-layout-toggle');
    if (!toggle || !container) return;
    if (typeof container._cleanupCarousel === 'function') container._cleanupCarousel();
    const ac = new AbortController();
    const { signal } = ac;

    let controls = toggle.parentElement;
    if (!controls || !controls.classList.contains('project-view-controls')) {
        controls = document.createElement('div');
        controls.className = 'project-view-controls';
        toggle.before(controls);
        controls.append(toggle);
    }
    document.getElementById('repository-carousel')?.remove();
    const stage = document.createElement('div'); stage.className = 'repository-carousel'; stage.id = 'repository-carousel';
    toggle.setAttribute('aria-controls', 'project-list repository-carousel');
    stage.setAttribute('role', 'region'); stage.setAttribute('aria-label', 'Projects');
    const field = document.createElement('div'); field.className = 'repository-field';
    const states = [];
    projects.forEach((project, index) => {
        const source = container.querySelector(`[data-project-id="${CSS.escape(project.id)}"]`);
        if (!source) return;
        const blob = source.cloneNode(true);
        blob.removeAttribute('id');
        blob.classList.add('repository-tile');
        blob.removeAttribute('aria-expanded');
        field.append(blob);
        const state = {
            el: blob, x: 0, y: 0, vx: 0, vy: 0,
            phase: index * 1.73 + .6,
            wander: .18 + ((index * 29) % 8) / 100,
            open: false, empty: false,
        };
        states.push(state);
        blob.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') expand(state); }, { signal });
        blob.addEventListener('pointerleave', () => { if (state.open) collapse(state); }, { signal });
        blob.style.setProperty('--blob-morph', `${(9.5 + (index % 4) * 1.6).toFixed(1)}s`);
        blob.style.animationDelay = `${(-index * 2.3).toFixed(1)}s`;
    });
    // Passive filler blobs sit in the gaps between projects so the field feels lush and alive.
    const empties = [];
    const emptyCount = Math.min(18, Math.max(10, Math.round(states.length * 2.5)));
    for (let i = 0; i < emptyCount; i += 1) {
        const el = document.createElement('div');
        el.className = 'repository-tile is-empty';
        el.setAttribute('aria-hidden', 'true');
        const radius = 18 + ((i * 19 + 11) % 34);
        el.style.setProperty('--blob-size', `${radius * 2}px`);
        el.style.setProperty('--blob-morph', `${(11 + (i % 4) * 2.1).toFixed(1)}s`);
        el.style.animationDelay = `${(-i * 2.7).toFixed(1)}s`;
        el.style.opacity = `${(0.32 + ((i * 13) % 4) * 0.1).toFixed(2)}`;
        field.append(el);
        empties.push({
            el, x: 0, y: 0, vx: 0, vy: 0,
            phase: i * 2.11 + 4, wander: .13 + ((i * 31) % 7) / 100,
            open: false, empty: true, r: radius + 6, d: radius * 2,
        });
    }
    const all = states.concat(empties);
    const activeDwell = new Map();
    stage.append(field);
    container.before(stage);

    let view = 'icons', selected = null, W = 0, H = 0, lastWidth = 0, seeded = false;
    let running = false, frame = 0, lastTime = 0, inView = false, observer = null;
    const reduced = () => document.documentElement.classList.contains('motion-reduced') || document.body.classList.contains('motion-reduced');
    const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));
    const hoverCapable = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
    // All narrow-layout and physics decisions derive from the actually rendered blob sizes and
    // the viewport, so the band between the CSS mobile breakpoint and 700px stays consistent.
    const blobRestSize = () => {
        const tile = states[0] && states[0].el;
        if (tile) {
            const s = getComputedStyle(tile).getPropertyValue('--blob-size').trim();
            if (s) { const n = parseFloat(s); if (!isNaN(n) && n > 0) return n; }
        }
        return 128;
    };
    const blobHoverScale = 1.55;
    const restHalf = () => blobRestSize() / 2;
    const hoverHalf = () => blobRestSize() / 2 * blobHoverScale;
    const isNarrow = () => window.matchMedia('(max-width: 700px)').matches;
    const touchLayout = () => isNarrow() && !hoverCapable();
    const narrowLayout = () => isNarrow();
    // Resting blobs keep enough clearance that a hover swell fits the stage, except on narrow
    // touch layouts where nothing can hover and the field can sit tight against the edges.
    const boundOf = state => {
        if (state.empty) return state.r + 10;
        return touchLayout() ? restHalf() + 12 : hoverHalf() + 8;
    };
    const columnsFor = width => Math.max(2, Math.min(states.length || 2, 5, Math.floor(width / (blobRestSize() * 1.78))));
    function sizeEmpties() {
        const narrow = narrowLayout();
        for (const state of empties) {
            const size = narrow ? Math.round(state.d * .72) : Math.round(state.d);
            state.el.style.setProperty('--blob-size', `${size}px`);
            state.r = Math.round(size / 2) + 4;
        }
    }

    function measure() {
        const width = field.clientWidth || stage.clientWidth || 0;
        const height = field.clientHeight || stage.clientHeight || 0;
        if (!width || !height) return;
        W = width; H = height;
    }
    function place(state) {
        state.el.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) translate(-50%, -50%)`;
    }
    function layout() {
        const width = stage.clientWidth;
        if (!width) return;
        lastWidth = width;
        sizeEmpties();
        const columns = columnsFor(width);
        const rows = Math.ceil(Math.max(1, states.length) / columns);
        const narrow = narrowLayout();
        const restH = restHalf();
        // Row pitch and vertical padding scale with the rendered blob diameter so the field height
        // tracks the actual tiles instead of hardcoded desktop/narrow numbers.
        const rowHeight = narrow ? (touchLayout() ? Math.round(restH * 2.54) : Math.round(restH * 2.92)) : Math.round(restH * 2.81);
        const padding = narrow ? Math.round(restH * 2.35) : Math.round(restH * 2.75);
        const floor = narrow ? (touchLayout() ? Math.round(restH * 5.58) : Math.round(restH * 6.92)) : Math.round(restH * 6.88);
        stage.style.height = `${clamp(rows * rowHeight + padding, floor, 1150)}px`;
        measure();
    }
    function seed() {
        measure();
        if (!W || !H) return;
        seeded = true;
        const columns = columnsFor(W);
        const rows = Math.ceil(Math.max(1, states.length) / columns);
        const padBase = touchLayout() ? restHalf() + 12 : hoverHalf() + 8;
        const insetX = Math.min(W / 2 - 1, padBase);
        const insetY = Math.min(H / 2 - 1, padBase);
        const innerW = Math.max(1, W - insetX * 2), innerH = Math.max(1, H - insetY * 2);
        states.forEach((state, index) => {
            const column = index % columns, row = Math.floor(index / columns);
            const jitterX = (((index * 37) % 11) / 10 - .5) * (W / (columns + 1)) * .22;
            const jitterY = (((index * 53) % 7) / 6 - .5) * (H / (rows + 1)) * .25;
            state.x = insetX + (column + .5) * innerW / columns + jitterX;
            state.y = insetY + (row + .5) * innerH / rows + jitterY;
            state.vx = Math.cos(index * 2.1) * 7;
            state.vy = Math.sin(index * 1.37) * 7;
            constrain(state);
            place(state);
        });
        empties.forEach((state, index) => {
            const pad = state.r + 12;
            const gx = (index * .61803398875 + .21) % 1;
            const gy = (index * .75487766625 + .37) % 1;
            state.x = pad + gx * Math.max(1, W - pad * 2);
            state.y = pad + gy * Math.max(1, H - pad * 2);
            state.vx = Math.cos(index * 1.9) * 5;
            state.vy = Math.sin(index * 2.3) * 5;
            constrain(state);
            place(state);
        });
    }
    function constrain(state) {
        const bound = boundOf(state);
        const minX = Math.min(W / 2, bound), maxX = Math.max(W / 2, W - bound);
        const minY = Math.min(H / 2, bound), maxY = Math.max(H / 2, H - bound);
        state.x = clamp(state.x, minX, maxX);
        state.y = clamp(state.y, minY, maxY);
    }
    function expand(state) {
        if (!hoverCapable() || selected === state) return;
        if (selected) collapse(selected);
        selected = state; state.open = true;
        state.el.classList.add('is-expanded');
    }
    function collapse(state) {
        if (!state) return;
        state.open = false;
        if (selected === state) selected = null;
        state.el.classList.remove('is-expanded');
        state.vx += (Math.random() - .5) * 7;
        state.vy += (Math.random() - .5) * 7;
        if (running) place(state);
    }
    function step(now) {
        if (!running) { frame = 0; return; }
        frame = requestAnimationFrame(step);
        if (!W || !H) return;
        if (!lastTime) lastTime = now;
        const dt = Math.min(48, now - lastTime) / 1000;
        lastTime = now;
        if (dt <= 0) return;
        const drag = Math.exp(-1.15 * dt);
        for (const state of all) {
            if (state.open) continue;
            state.phase += dt * state.wander;
            const ax = Math.cos(state.phase * 1.61 + 1.2) * 22 + Math.cos(state.phase * .61 + 3.1) * 14 + Math.cos(state.phase * 2.41 + .7) * 7;
            const ay = Math.sin(state.phase * 1.27 + 2.4) * 18 + Math.sin(state.phase * .49 + .8) * 12 + Math.sin(state.phase * 2.63 + 1.9) * 7;
            state.vx = (state.vx + ax * dt) * drag;
            state.vy = (state.vy + ay * dt) * drag;
            const speed = Math.hypot(state.vx, state.vy);
            if (speed > 34) { state.vx *= 34 / speed; state.vy *= 34 / speed; }
            state.x += state.vx * dt;
            state.y += state.vy * dt;
        }
        // Radial soft separation keeps all liquid blobs distinct without box-snap jitter.
        const raLookup = state => state.open ? hoverHalf() : (state.empty ? state.r : restHalf());
        for (let i = 0; i < all.length; i += 1) {
            const a = all[i];
            const ra = raLookup(a);
            for (let j = i + 1; j < all.length; j += 1) {
                const b = all[j];
                if (a.open && b.open) continue;
                const rb = raLookup(b);
                const minDist = ra + rb + (a.empty || b.empty ? 10 : 28);
                let dx = b.x - a.x, dy = b.y - a.y;
                let dist = Math.hypot(dx, dy);
                if (dist < 0.01) { dx = Math.cos((i + 1) * 2.1 + j); dy = Math.sin((i + 1) * 2.1 + j); dist = 1; }
                if (dist < minDist) {
                    const nx = dx / dist, ny = dy / dist;
                    const overlap = minDist - dist;
                    const push = Math.min(overlap * 0.45, a.empty || b.empty ? 2.6 : 4.2);
                    if (a.open) { b.x += nx * push * 2; b.y += ny * push * 2; }
                    else if (b.open) { a.x -= nx * push * 2; a.y -= ny * push * 2; }
                    else {
                        const wa = a.empty ? 0.72 : (b.empty ? 0.28 : 0.5);
                        const wb = 1 - wa;
                        a.x -= nx * push * wa * 2; a.y -= ny * push * wa * 2;
                        b.x += nx * push * wb * 2; b.y += ny * push * wb * 2;
                    }
                    // Also nudge velocities apart so blobs glide away instead of scraping.
                    const velPush = (a.empty || b.empty ? 18 : 34) * dt;
                    if (!a.open) { a.vx -= nx * velPush; a.vy -= ny * velPush; }
                    if (!b.open) { b.vx += nx * velPush; b.vy += ny * velPush; }
                }
            }
        }
        // Active-to-active personal-space repulsion + dwell escalation so real project blobs never linger together.
        const comfortDist = Math.min(Math.max(W * 0.3, restHalf() * 2 + 120), restHalf() * 2 + 240);
        for (let i = 0; i < states.length; i += 1) {
            const a = states[i];
            for (let j = i + 1; j < states.length; j += 1) {
                const b = states[j];
                const key = `${i}:${j}`;
                let dx = b.x - a.x, dy = b.y - a.y;
                let dist = Math.hypot(dx, dy);
                if (dist < 0.01) { dx = Math.cos(i * 1.9 + j); dy = Math.sin(i * 1.9 + j); dist = 1; }
                if (dist < comfortDist) {
                    const dwell = (activeDwell.get(key) || 0) + dt;
                    activeDwell.set(key, dwell);
                    const closeness = 1 - dist / comfortDist;
                    // Escalate strongly once two active blobs stay near each other longer than ~1.1s.
                    const dwellBoost = dwell > 1.1 ? 1 + Math.min(3.5, (dwell - 1.1) * 1.35) : 1;
                    const nx = dx / dist, ny = dy / dist;
                    const force = (30 * closeness + 14) * dwellBoost * dt;
                    if (!a.open) { a.vx -= nx * force; a.vy -= ny * force; }
                    if (!b.open) { b.vx += nx * force; b.vy += ny * force; }
                    if (dwell > 1.6) {
                        // Gentle tangential swirl breaks deadlocks along stage edges.
                        const tx = -ny * 10 * dt, ty = nx * 10 * dt;
                        if (!a.open) { a.vx += tx; a.vy += ty; }
                        if (!b.open) { b.vx -= tx; b.vy -= ty; }
                    }
                } else {
                    const prev = activeDwell.get(key);
                    if (prev) {
                        const next = prev - dt * 1.6;
                        if (next <= 0) activeDwell.delete(key);
                        else activeDwell.set(key, next);
                    }
                }
            }
        }
        for (const state of all) {
            if (state.open) continue;
            const bound = boundOf(state);
            const minX = Math.min(W / 2, bound), maxX = Math.max(W / 2, W - bound);
            const minY = Math.min(H / 2, bound), maxY = Math.max(H / 2, H - bound);
            if (state.x < minX) { state.x = minX; state.vx = Math.abs(state.vx) * .5; }
            if (state.x > maxX) { state.x = maxX; state.vx = -Math.abs(state.vx) * .5; }
            if (state.y < minY) { state.y = minY; state.vy = Math.abs(state.vy) * .5; }
            if (state.y > maxY) { state.y = maxY; state.vy = -Math.abs(state.vy) * .5; }
            place(state);
        }
    }
    function canRun() {
        return view === 'icons' && inView && !document.hidden && !reduced() && all.length > 0
            && !document.body.classList.contains('project-dialog-open');
    }
    function sync() {
        const next = canRun();
        if (next === running) return;
        running = next;
        lastTime = 0;
        if (next) { if (!frame) frame = requestAnimationFrame(step); }
        else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    }
    function setView(next, persist = true) {
        if (selected) collapse(selected);
        view = next; stage.hidden = view !== 'icons'; container.hidden = view === 'icons';
        document.documentElement.dataset.projectView = view;
        container.classList.toggle('is-grid', view === 'grid'); toggle.dataset.view = view;
        const target = { icons: 'list', list: 'grid', grid: 'icons' }[view];
        toggle.setAttribute('aria-label', `Use ${target} layout`); toggle.title = `Use ${target} layout`; toggle.setAttribute('aria-pressed', String(view !== 'icons'));
        if (persist) { try { localStorage.setItem('project-view-v2', view); } catch {} }
        if (view === 'icons') {
            layout();
            if (!seeded) seed();
            else for (const state of all) { constrain(state); place(state); }
        }
        sync();
    }
    stage.addEventListener('click', event => {
        const button = event.target.closest('[data-project-id]');
        const project = button && projects.find(item => item.id === button.dataset.projectId);
        if (project) void openProject(project, button);
    }, { signal });
    stage.addEventListener('pointerleave', () => { if (selected) collapse(selected); }, { signal });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && selected && !document.body.classList.contains('project-dialog-open')) collapse(selected);
    }, { signal });
    toggle.addEventListener('click', () => setView({ icons: 'list', list: 'grid', grid: 'icons' }[view]), { signal });
    window.addEventListener('motionchange', () => { if (selected) collapse(selected); sync(); }, { signal });
    window.addEventListener('dialogchange', () => { if (selected) collapse(selected); sync(); }, { signal });
    window.addEventListener('scroll', () => { if (selected) collapse(selected); }, { passive: true, signal });
    window.addEventListener('resize', () => {
        if (selected) collapse(selected);
        if (view !== 'icons') return;
        const nextWidth = stage.clientWidth;
        if (!nextWidth || nextWidth === lastWidth) return;
        layout();
        if (!seeded) seed();
        else for (const state of all) { constrain(state); place(state); }
    }, { signal });
    document.addEventListener('visibilitychange', sync, { signal });
    let initial = 'icons';
    try {
        const saved = localStorage.getItem('project-view-v2');
        if (saved === 'carousel' || ['icons', 'list', 'grid'].includes(saved)) initial = saved === 'carousel' ? 'icons' : saved;
    } catch {}
    container.showProjectList = () => setView('list', false);
    if (!('IntersectionObserver' in window)) inView = true;
    layout(); seed(); setView(initial, false); toggle.hidden = false; sync();
    if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(entries => {
            inView = entries.some(entry => entry.isIntersecting);
            sync();
        }, { threshold: .05 });
        observer.observe(stage);
    }
    container._cleanupCarousel = () => {
        running = false;
        if (frame) { cancelAnimationFrame(frame); frame = 0; }
        activeDwell.clear();
        observer?.disconnect();
        ac.abort();
        stage.remove();
        delete container._cleanupCarousel;
    };
}
