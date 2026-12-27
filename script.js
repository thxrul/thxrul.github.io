const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionToggle = document.getElementById('motion-toggle');
let motionEnabled = !reducedMotion.matches;
function updateMotion() {
    document.body.classList.toggle('motion-reduced', !motionEnabled);
    document.documentElement.classList.toggle('motion-reduced', !motionEnabled);
    motionToggle.textContent = motionEnabled ? 'Animations on' : 'Animations off';
    motionToggle.setAttribute('aria-pressed', String(motionEnabled));
}
motionToggle.addEventListener('click', () => {
    motionEnabled = !motionEnabled;
    updateMotion();
    window.dispatchEvent(new Event('motionchange'));
});
function listenToPreference(query, callback) {
    if (query.addEventListener) query.addEventListener('change', callback);
    else query.addListener(callback);
}
listenToPreference(reducedMotion, () => {
    motionEnabled = !reducedMotion.matches;
    updateMotion();
    window.dispatchEvent(new Event('motionchange'));
});
updateMotion();
motionToggle.hidden = false;

const portrait = document.getElementById('pfp');
portrait.addEventListener('error', () => { portrait.hidden = true; });
if (portrait.complete && portrait.naturalWidth === 0) portrait.hidden = true;

// Character springs run only during typing: no blur or permanent character layers.
function prepareBouncyText(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    let index = 0;
    nodes.forEach(node => {
        const fragment = document.createDocumentFragment();
        for (const character of node.textContent) {
            const letter = document.createElement('span');
            letter.className = 'type-letter'; letter.textContent = character;
            letter.style.setProperty('--letter-delay', `${index++ * 115}ms`);
            fragment.append(letter);
        }
        node.replaceWith(fragment);
    });
}
// One clipping reveal per line, with short transform springs as each letter appears.
const greeting = document.querySelector('.greeting');
const greetingLines = [...greeting.querySelectorAll('.greeting-line')];
let greetingDelay = 300;
greetingLines.forEach(line => {
    const length = line.textContent.trim().length;
    prepareBouncyText(line);
    line.style.setProperty('--type-duration', `${length * 115}ms`);
    line.style.setProperty('--type-steps', String(length));
    line.style.setProperty('--type-delay', `${greetingDelay}ms`);
    greetingDelay += length * 115;
});
if (motionEnabled) document.body.classList.add('intro-animating');
const finishIntro = () => document.body.classList.remove('intro-animating');
greeting.addEventListener('animationend', event => {
    if (event.target === greetingLines[greetingLines.length - 1] && event.animationName === 'type-line') setTimeout(finishIntro, 420);
});
window.addEventListener('motionchange', () => { if (!motionEnabled) finishIntro(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) finishIntro(); });

if ('IntersectionObserver' in window) {
    document.body.classList.add('motion-enabled');
    const revealTargets = [...document.querySelectorAll('.social-content, .reveal-item')];
    function showContent(target) {
        target.classList.remove('reveal-pending');
        target.classList.add('is-visible');
        target.addEventListener('animationend', event => {
            if (event.target === target && event.animationName === 'morph-in') target.classList.remove('is-visible');
        });
    }
    const reveal = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                showContent(entry.target);
                reveal.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });
    revealTargets.forEach(target => {
        // Content in view stays readable; offscreen items morph in on approach.
        if (motionEnabled && target.getBoundingClientRect().top >= window.innerHeight - 32) {
            target.classList.add('reveal-pending');
        }
        reveal.observe(target);
    });
    document.addEventListener('focusin', event => {
        const target = event.target.closest('.reveal-pending');
        if (target) { showContent(target); reveal.unobserve(target); }
    });
    window.addEventListener('motionchange', () => {
        if (!motionEnabled) {
            revealTargets.forEach(showContent);
            reveal.disconnect();
        }
    });
}


// Type each section heading once when it reaches the viewport.
const typedHeadings = [...document.querySelectorAll('h2')];
typedHeadings.forEach(heading => {
    const length = heading.textContent.trim().length;
    heading.setAttribute('aria-label', heading.textContent.trim());
    heading.querySelectorAll('a').forEach(link => link.setAttribute('aria-label', link.textContent.trim()));
    heading.classList.add('type-heading');
    heading.style.setProperty('--type-duration', `${length * 115}ms`);
    heading.style.setProperty('--type-steps', String(length));
    const reveal = document.createElement('span'); reveal.className = 'heading-reveal';
    reveal.append(...heading.childNodes); heading.append(reveal);
    prepareBouncyText(reveal);
    heading.addEventListener('animationend', event => {
        if (event.target === reveal && event.animationName === 'type-line') setTimeout(() => heading.classList.remove('is-typing'), 420);
    });
});
function completeHeading(heading) {
    heading.classList.add('is-typed');
    heading.classList.remove('is-typing');
}
if ('IntersectionObserver' in window && motionEnabled) {
    const headingObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-typed', 'is-typing');
            headingObserver.unobserve(entry.target);
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -24px 0px' });
    typedHeadings.forEach(heading => headingObserver.observe(heading));
    window.addEventListener('motionchange', () => {
        if (!motionEnabled) { typedHeadings.forEach(completeHeading); headingObserver.disconnect(); }
    });
    document.addEventListener('focusin', event => {
        const heading = event.target.closest('.type-heading');
        if (heading) { completeHeading(heading); headingObserver.unobserve(heading); }
    });
} else typedHeadings.forEach(completeHeading);

// Read progress directly from scroll position, batching updates to one per frame.
const progressTrack = document.getElementById('scroll-progress');
let progressFrame = null;
const siteHeader = document.querySelector('.site-header');
let previousScrollY = window.scrollY, headerTravel = 0;
function setHeaderCollapsed(collapsed) {
    if (siteHeader.classList.contains('header-hidden') === collapsed) return;
    siteHeader.classList.toggle('header-hidden', collapsed);
    window.dispatchEvent(new Event('headerchange'));
}
function updateScrollProgress() {
    progressFrame = null;
    const range = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
    progressTrack.style.setProperty('--scroll-progress', String(progress));
    const delta = window.scrollY - previousScrollY;
    if (delta && Math.sign(delta) !== Math.sign(headerTravel)) headerTravel = 0;
    headerTravel += delta;
    const keyboardFocus = siteHeader.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    if (window.scrollY < 24 || headerTravel < -32 || keyboardFocus) setHeaderCollapsed(false);
    else if (window.scrollY > 100 && headerTravel > 24) setHeaderCollapsed(true);
    previousScrollY = window.scrollY;
}
function requestProgressUpdate() {
    if (progressFrame === null) progressFrame = requestAnimationFrame(updateScrollProgress);
}
progressTrack.hidden = false;
window.addEventListener('scroll', requestProgressUpdate, { passive: true });
window.addEventListener('resize', requestProgressUpdate, { passive: true });
window.addEventListener('load', requestProgressUpdate);
if ('ResizeObserver' in window) new ResizeObserver(requestProgressUpdate).observe(document.body);
updateScrollProgress();
siteHeader.addEventListener('focusin', () => {
    if (document.activeElement.matches(':focus-visible')) setHeaderCollapsed(false);
});

const projectsLayoutToggle = document.getElementById('projects-layout-toggle');
const projectList = document.getElementById('project-list');
let alternateTheme = false;

// A spring only advances while a visible effect is changing.
function spring(dot, x, y, animate) {
    if (!animate) { dot.dx = x; dot.dy = y; dot.vx = dot.vy = 0; return; }
    dot.vx = (dot.vx + (x - dot.dx) * 0.075) * 0.76;
    dot.vy = (dot.vy + (y - dot.dy) * 0.075) * 0.76;
    dot.dx += dot.vx;
    dot.dy += dot.vy;
}

const canvas = document.getElementById('dot-matrix');
const context = canvas.getContext('2d');
const cursor = document.getElementById('cursor');
function startCanvasDotField() {
    if (!context) return;
    const spacing = 24 / Math.sqrt(5), pointerRadius = 190;
    const pointer = { x: 0, y: 0, active: false, pressed: false, pressedAt: 0, touch: false };
    const position = { x: 0, y: 0 };
    // Only this small opaque patch changes; the full-screen dot field is cached.
    const patch = document.createElement('canvas');
    patch.id = 'dot-interaction'; patch.setAttribute('aria-hidden', 'true');
    canvas.after(patch);
    const patchContext = patch.getContext('2d', { alpha: false });
    document.documentElement.classList.add('custom-cursor-ready');
    const activeDots = new Map();
    const buckets = Array.from({ length: 8 }, () => []);
    let width = 0, height = 0, columns = 0, rows = 0;
    let frame = null, resizeFrame = null, lastScroll = -Infinity, lastDraw = 0;
    let ripple = null, clickTimer;
    let ink = '235,235,230';
    let patchWidth = 0, patchHeight = 0, pixelScale = 1, background = '#111113';
    function addCircle(ctx, x, y, radius) {
        ctx.moveTo(x + radius, y); ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
    function paintStatic() {
        context.clearRect(0, 0, width, height);
        context.fillStyle = `rgba(${ink},.48)`; context.beginPath();
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < columns; col++) addCircle(context, 12 + col * spacing, 12 + row * spacing, 0.85);
        }
        context.fill();
    }
    function paintPatch() {
        const left = Math.max(0, Math.min(width - patchWidth, Math.floor((position.x - patchWidth / 2) / spacing) * spacing));
        const top = Math.max(0, Math.min(height - patchHeight, Math.floor((position.y - patchHeight / 2) / spacing) * spacing));
        patchContext.setTransform(pixelScale, 0, 0, pixelScale, -left * pixelScale, -top * pixelScale);
        patchContext.fillStyle = background; patchContext.fillRect(left, top, patchWidth, patchHeight);
        // Drop old points outside the interaction patch; the static field is intact below it.
        activeDots.forEach((dot, key) => {
            if (dot.x < left + 2 || dot.x > left + patchWidth - 2 || dot.y < top + 2 || dot.y > top + patchHeight - 2) activeDots.delete(key);
        });
        patchContext.fillStyle = `rgba(${ink},.264)`; patchContext.beginPath();
        const minCol = Math.max(0, Math.floor((left - 12) / spacing));
        const maxCol = Math.min(columns - 1, Math.ceil((left + patchWidth - 12) / spacing));
        const minRow = Math.max(0, Math.floor((top - 12) / spacing));
        const maxRow = Math.min(rows - 1, Math.ceil((top + patchHeight - 12) / spacing));
        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                if (!activeDots.has(row * columns + col)) addCircle(patchContext, 12 + col * spacing, 12 + row * spacing, 0.85);
            }
        }
        patchContext.fill();
        buckets.forEach((bucket, level) => {
            if (!bucket.length) return;
            const influence = level / 7;
            patchContext.fillStyle = `rgba(${ink},${(0.48 + influence * 0.38) * 0.55})`;
            patchContext.beginPath();
            bucket.forEach(dot => { if (activeDots.has(dot.key)) addCircle(patchContext, dot.x + dot.dx, dot.y + dot.dy, 0.85 + influence * 0.7); });
            patchContext.fill();
        });
        patch.style.transform = `translate3d(${left}px, ${top}px, 0)`; patch.hidden = false;
    }
    function reset() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        pointer.active = pointer.pressed = false; pointer.pressedAt = 0;
        ripple = null; lastDraw = 0;
        document.body.classList.remove('matrix-holding');
        cursor.style.opacity = '0';
        activeDots.clear();
        patch.hidden = true;
    }
    function resize() {
        resizeFrame = null;
        const nextWidth = window.innerWidth, nextHeight = window.innerHeight;
        const scale = Math.min(window.devicePixelRatio || 1, 1.5);
        if (nextWidth === width && nextHeight === height && canvas.width === Math.round(width * scale)) return;
        reset(); width = nextWidth; height = nextHeight;
        canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
        context.setTransform(scale, 0, 0, scale, 0, 0);
        columns = Math.ceil((width - 12) / spacing); rows = Math.ceil((height - 12) / spacing);
        pixelScale = scale;
        patchWidth = Math.min(480, width); patchHeight = Math.min(480, height);
        patch.width = Math.round(patchWidth * scale); patch.height = Math.round(patchHeight * scale);
        patch.style.width = `${patchWidth}px`; patch.style.height = `${patchHeight}px`;
        background = getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
        paintStatic();
    }
    function requestDraw() {
        if (frame === null && motionEnabled && !document.hidden && !document.body.classList.contains('project-dialog-open')) frame = requestAnimationFrame(draw);
    }
    function draw(time) {
        frame = null;
        // Fixed 60 Hz spring integration with interpolation keeps the original hold
        // response consistent on 60/120 Hz displays and after an occasional slow frame.
        const elapsed = lastDraw ? Math.min(50, time - lastDraw) : 1000 / 60;
        const steps = elapsed / (1000 / 60);
        lastDraw = time;
        const simulationSteps = [];
        for (let remaining = steps; remaining > 0; remaining -= 1) {
            const step = Math.min(1, remaining);
            simulationSteps.push({ step, spring: 0.075 * step, damping: Math.pow(0.76, step) });
        }
        const active = motionEnabled && pointer.active;
        const follow = 1 - Math.pow(0.82, steps);
        position.x += (pointer.x - position.x) * follow;
        position.y += (pointer.y - position.y) * follow;

        if (active) {
            const minCol = Math.max(0, Math.floor((position.x - pointerRadius - 12) / spacing));
            const maxCol = Math.min(columns - 1, Math.ceil((position.x + pointerRadius - 12) / spacing));
            const minRow = Math.max(0, Math.floor((position.y - pointerRadius - 12) / spacing));
            const maxRow = Math.min(rows - 1, Math.ceil((position.y + pointerRadius - 12) / spacing));
            for (let row = minRow; row <= maxRow; row++) {
                for (let col = minCol; col <= maxCol; col++) {
                    const key = row * columns + col;
                    const x = 12 + col * spacing, y = 12 + row * spacing;
                    if ((x - position.x) ** 2 + (y - position.y) ** 2 > pointerRadius ** 2) continue;
                    if (!activeDots.has(key)) activeDots.set(key, { key, x, y, dx: 0, dy: 0, vx: 0, vy: 0 });
                }
            }
        }
        const heldFor = pointer.pressed ? Math.max(0, time - pointer.pressedAt - 250) : 0;
        const concentration = 1 - Math.exp(-heldFor / 2500);
        let unsettled = active && (Math.abs(pointer.x - position.x) + Math.abs(pointer.y - position.y) > 0.05);
        buckets.forEach(bucket => { bucket.length = 0; });
        activeDots.forEach((dot, key) => {
            const px = position.x - dot.x, py = position.y - dot.y;
            const distance = Math.sqrt(px * px + py * py);
            const influence = active ? Math.max(0, 1 - distance / pointerRadius) : 0;
            const gentle = influence * influence * (pointer.pressed ? 0.55 : -0.3);
            const pull = concentration ? gentle + ((1 - Math.exp(-influence * 3)) * 0.88 - gentle) * concentration : gentle;
            let tx = px * pull, ty = py * pull;
            // A short click launches a bounded outward wave; holding never changes.
            if (ripple) {
                const rx = dot.x - ripple.x, ry = dot.y - ripple.y;
                const rd = Math.hypot(rx, ry) || 1;
                const age = (time - ripple.at) / 1000;
                const wave = Math.exp(-Math.pow((rd - age * 620) / 28, 2)) * 24 * Math.max(0, 1 - age / 0.45);
                tx += rx / rd * wave; ty += ry / rd * wave;
            }
            // Fractional steps interpolate the same damped spring, rather than
            // speeding it up on high-refresh screens or drawing on a 30 Hz timer.
            for (const { step, spring: stiffness, damping } of simulationSteps) {
                dot.vx = (dot.vx + (tx - dot.dx) * stiffness) * damping;
                dot.vy = (dot.vy + (ty - dot.dy) * stiffness) * damping;
                dot.dx += dot.vx * step; dot.dy += dot.vy * step;
            }
            const moving = Math.abs(dot.dx - tx) + Math.abs(dot.dy - ty) + Math.abs(dot.vx) + Math.abs(dot.vy) > 0.025;
            if (!moving) { dot.dx = tx; dot.dy = ty; dot.vx = dot.vy = 0; }
            unsettled ||= moving;
            if (!influence && !moving) { activeDots.delete(key); return; }
            const level = Math.round(influence * 7);
            buckets[level].push(dot);
        });
        if (activeDots.size) paintPatch();
        else patch.hidden = true;
        if (ripple && time - ripple.at > 450) ripple = null;
        if (unsettled || ripple || pointer.pressed && concentration < 0.995) requestDraw();
        else lastDraw = 0;
    }
    window.addEventListener('pointermove', event => {
        if (!motionEnabled || performance.now() - lastScroll < 100 || document.body.classList.contains('project-dialog-open')) return;
        pointer.touch = event.pointerType === 'touch';
        if (pointer.touch && !pointer.pressed) return;
        if (!pointer.active) { position.x = event.clientX; position.y = event.clientY; }
        pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
        requestDraw();
    }, { passive: true });
    window.addEventListener('pointerdown', event => {
        if (!motionEnabled || event.button !== 0 || document.body.classList.contains('project-dialog-open')) return;
        pointer.touch = event.pointerType === 'touch';
        pointer.x = event.clientX; pointer.y = event.clientY;
        if (!pointer.active) { position.x = pointer.x; position.y = pointer.y; }
        pointer.active = true;
        pointer.pressed = !event.target.closest('a, button, input, textarea, select');
        pointer.pressedAt = pointer.pressed ? performance.now() : 0;
        document.body.classList.toggle('matrix-holding', pointer.pressed);
        requestDraw();
    }, { passive: true });
    function release() {
        if (pointer.pressed && performance.now() - pointer.pressedAt < 250) {
            ripple = { x: pointer.x, y: pointer.y, at: performance.now() };
            cursor.style.transform = `translate3d(${pointer.x-9}px,${pointer.y-9}px,0)`;
            cursor.style.opacity = pointer.touch ? '0' : '1'; clearTimeout(clickTimer);
            clickTimer = setTimeout(() => { cursor.style.opacity = '0'; }, 480);
            cursor.classList.remove('cursor-click'); void cursor.offsetWidth;
            cursor.classList.add('cursor-click');
        }
        pointer.pressed = false; pointer.pressedAt = 0;
        document.body.classList.remove('matrix-holding');
        if (pointer.touch) pointer.active = false;
        requestDraw();
    }
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', reset, { passive: true });
    window.addEventListener('contextmenu', event => { if (pointer.pressed) event.preventDefault(); });
    document.documentElement.addEventListener('pointerleave', reset);
    window.addEventListener('blur', reset);
    window.addEventListener('scroll', () => { lastScroll = performance.now(); if (activeDots.size || frame !== null) reset(); }, { passive: true });
    window.addEventListener('resize', () => { if (resizeFrame === null) resizeFrame = requestAnimationFrame(resize); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
    window.addEventListener('motionchange', () => { if (!motionEnabled) reset(); });
    window.addEventListener('dialogchange', () => { if (document.body.classList.contains('project-dialog-open')) reset(); });
    window.addEventListener('themechange', () => {
        reset(); ink = alternateTheme ? '245,178,207' : '235,235,230';
        background = getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
        paintStatic();
    });
    resize();
}

if (!window.startAcceleratedDotField?.(canvas, { motion: () => motionEnabled, alternate: () => alternateTheme, cursor, fallback: startCanvasDotField })) startCanvasDotField();

// The browser reveals the new palette from the native pointer, without a JS frame loop.
let themePointer = null, themeTransition = null;
function rememberThemePointer(event) { themePointer = { x: event.clientX, y: event.clientY }; }
window.addEventListener('pointermove', rememberThemePointer, { passive: true });
window.addEventListener('pointerdown', rememberThemePointer, { passive: true });
function revealTheme() {
    themeTransition?.skipTransition();
    const applyTheme = () => {
        document.documentElement.classList.toggle('theme-tuffest', alternateTheme);
        document.querySelector('meta[name="theme-color"]').content = alternateTheme ? '#19171b' : '#111113';
        themeStatus.textContent = alternateTheme ? 'Pink theme activated.' : 'Original theme restored.';
        window.dispatchEvent(new Event('themechange'));
    };
    if (!motionEnabled || document.hidden || !document.startViewTransition) { applyTheme(); return; }
    const x = Math.max(0, Math.min(innerWidth, themePointer?.x ?? innerWidth / 2));
    const y = Math.max(0, Math.min(innerHeight, themePointer?.y ?? innerHeight / 2));
    const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
    const transition = document.startViewTransition(applyTheme);
    themeTransition = transition;
    transition.ready.then(() => {
        if (!motionEnabled) { transition.skipTransition(); return; }
        document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, {
            duration: 720, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)'
        });
    }).catch(() => {});
    transition.finished.finally(() => { if (themeTransition === transition) themeTransition = null; }).catch(() => {});
}
window.addEventListener('motionchange', () => { if (!motionEnabled) themeTransition?.skipTransition(); });

// Match the secret locally; never persist or transmit the typed characters.
let secretKeys = '', lastSecretKey = 0;
const themeStatus = document.getElementById('theme-status');
window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.repeat || event.key.length !== 1 || event.target.closest('input, textarea, select, [contenteditable], dialog')) return;
    if (performance.now() - lastSecretKey > 4000) secretKeys = '';
    lastSecretKey = performance.now();
    secretKeys = (secretKeys + event.key.toLowerCase()).slice(-12);
    if (secretKeys !== 'tuffestcolor') return;
    secretKeys = ''; alternateTheme = !alternateTheme;
    revealTheme();
});

// All pointer decoration shares one frame. Geometry is cached until scrolling,
// resizing or changing dialogs, and every measurement precedes every style write.
const spotlightSelector = '.project-card, .roadmap-block, .project-warning, .avatar, #motion-toggle, #projects-layout-toggle, .contact-button, .project-dialog-panel';
let pointerEffectFrame = null, pointerEffectEvent = null, geometryVersion = 0;
let previousSpot = null;
const geometryCache = new WeakMap();
function cachedRect(element) {
    const cached = geometryCache.get(element);
    if (cached?.version === geometryVersion) return cached.rect;
    const rect = element.getBoundingClientRect();
    geometryCache.set(element, { version: geometryVersion, rect });
    return rect;
}
function paintPointerEffects() {
    pointerEffectFrame = null;
    if (!pointerEffectEvent) return;
    const { spot, link, clientX, clientY } = pointerEffectEvent;
    const spotRect = spot ? cachedRect(spot) : null;
    const linkRect = link ? cachedRect(link) : null;
    if (previousSpot && previousSpot !== spot) {
        previousSpot.style.removeProperty('--spot-x'); previousSpot.style.removeProperty('--spot-y');
    }
    if (spotRect) {
        spot.style.setProperty('--spot-x', `${clientX - spotRect.left}px`);
        spot.style.setProperty('--spot-y', `${clientY - spotRect.top}px`);
    }
    if (linkRect) link.style.setProperty('--link-x', `${Math.max(0, Math.min(linkRect.width - 2, clientX - linkRect.left))}px`);
    previousSpot = spot;
}
function queuePointerEffects(event) {
    if (event.pointerType === 'touch') return;
    const spot = motionEnabled && !document.documentElement.classList.contains('performance-lite') ? event.target.closest(spotlightSelector) : null;
    const link = event.target.closest('a:not(.skip-link):not(.contact-button)');
    if (!spot && !link && !previousSpot) return;
    pointerEffectEvent = { spot, link, clientX: event.clientX, clientY: event.clientY };
    if (pointerEffectFrame === null) pointerEffectFrame = requestAnimationFrame(paintPointerEffects);
}
document.addEventListener('pointermove', queuePointerEffects, { passive: true });
document.addEventListener('pointerover', queuePointerEffects, { passive: true });
window.addEventListener('scroll', () => { geometryVersion++; }, { passive: true });
window.addEventListener('resize', () => { geometryVersion++; }, { passive: true });
window.addEventListener('dialogchange', () => {
    geometryVersion++;
    pointerEffectEvent = null;
    if (pointerEffectFrame !== null) cancelAnimationFrame(pointerEffectFrame);
    pointerEffectFrame = null; previousSpot = null;
});
document.addEventListener('animationend', () => { geometryVersion++; });
siteHeader.addEventListener('transitionend', () => { geometryVersion++; });
document.addEventListener('focusin', event => {
    const link = event.target.closest('a:not(.skip-link):not(.contact-button)');
    if (link?.matches(':focus-visible')) link.style.setProperty('--link-x', `${cachedRect(link).width / 2}px`);
});

// The projects menu builds from the bundled projects and the live GitHub list;
// keep one cached import so the click handler can await it only when it has not run yet.
let projectModulePromise;
function loadProjectDialogs() {
    if (!projectModulePromise) projectModulePromise = import('./assets/projects.js?v=20261226-5').then(module => module.projectsReady).catch(error => {
        projectModulePromise = null;
        throw error;
    });
    return projectModulePromise;
}

projectList.addEventListener('click', async event => {
    const fallback = event.target.closest('a[data-project-id]');
    if (!fallback || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const id = fallback.dataset.projectId, url = fallback.href;
    try {
        await loadProjectDialogs();
        projectList.querySelector(`button[data-project-id="${CSS.escape(id)}"]`)?.click();
    } catch { window.location.assign(url); }
});

void loadProjectDialogs().catch(() => {});
