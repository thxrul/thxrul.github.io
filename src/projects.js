/* Motion Primitives Basic Two interaction, implemented with native dialog and
 * compositor animations. Spring: mass 1, stiffness 200, damping 24.
 * No framework, projection engine, or permanent animation loop is needed.
 */
import fallbackProjects from '../projects.json';
import { mountCarousel } from './carousel.js';
import { publicProjects } from './repositories.js';

const reduced = () => document.body.classList.contains('motion-reduced');
const springSteps = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24 * 0.5;
    const progress = i === 24 ? 1 : 1 - Math.exp(-12 * t) * (Math.cos(Math.sqrt(56) * t) + 12 / Math.sqrt(56) * Math.sin(Math.sqrt(56) * t));
    return { offset: i / 24, progress };
});
function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}
function safeRelativePath(value) {
    return typeof value === 'string' &&
        value.length > 0 &&
        !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value) &&
        !value.startsWith('/') &&
        !value.split(/[\\/]/).includes('..');
}
function validDownload(value) {
    return value && typeof value === 'object' &&
        typeof value.url === 'string' && /^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\//.test(value.url) &&
        typeof value.label === 'string' && value.label.trim().length > 0;
}
function validProjects(data) {
    return Array.isArray(data) && data.length > 0 && data.every(project => {
        if (!project || typeof project !== 'object') return false;
        if (!['id', 'name', 'language', 'symbol'].every(key => typeof project[key] === 'string' && project[key].trim().length > 0)) return false;
        if (project.featured !== undefined && typeof project.featured !== 'boolean') return false;
        if (project.wip !== undefined && typeof project.wip !== 'boolean') return false;
        if (project.mobilePreview !== undefined && typeof project.mobilePreview !== 'boolean') return false;
        if (project.local !== undefined && typeof project.local !== 'boolean') return false;
        if (project.status !== undefined && typeof project.status !== 'string') return false;
        if (project.preview !== undefined && !safeRelativePath(project.preview)) return false;
        if (project.icon !== undefined && !safeRelativePath(project.icon)) return false;
        if (project.download !== undefined && !validDownload(project.download)) return false;
        const validDescription = typeof project.description === 'string' ||
            (Array.isArray(project.description) && project.description.every(p => typeof p === 'string'));
        if (!validDescription) return false;
        if (project.local) return safeRelativePath(project.preview);
        return typeof project.url === 'string' && /^https:\/\/github\.com\//.test(project.url);
    }) && new Set(data.map(project => project.id)).size === data.length;
}
function isMobileBrowser() {
    return window.matchMedia('(max-width: 768px), (pointer: coarse)').matches ||
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}
function showDesktopPreviewDialog(previewUrl, projectName) {
    const notice = element('dialog', 'desktop-only-dialog');
    notice.setAttribute('aria-labelledby', 'desktop-only-title');
    const panel = element('div', 'desktop-only-panel');
    const title = element('h3', 'desktop-only-title', 'Use a desktop to preview');
    title.id = 'desktop-only-title';
    const body = element('p', 'desktop-only-body', 'This desktop app UI mockup is designed for larger screens with mouse controls.');
    const dismiss = () => {
        if (notice.open) notice.close();
        notice.remove();
    };
    const actionsRow = element('div', 'desktop-only-actions');
    const btn = element('button', 'desktop-only-close', 'Got it');
    btn.type = 'button';
    btn.addEventListener('click', dismiss);
    actionsRow.append(btn);
    if (safeRelativePath(previewUrl)) {
        const anyway = element('a', 'desktop-only-anyway', 'View anyway');
        anyway.href = previewUrl;
        anyway.target = '_blank';
        anyway.rel = 'noopener noreferrer';
        anyway.setAttribute('aria-label', `View ${projectName || 'preview'} anyway`);
        anyway.addEventListener('click', dismiss);
        actionsRow.append(anyway);
    }
    notice.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
    notice.addEventListener('pointerdown', e => { if (e.target === notice) dismiss(); });
    panel.append(title, body, actionsRow);
    notice.append(panel);
    document.body.append(notice);
    notice.showModal();
    btn.focus({ preventScroll: true });
}
function renderSymbol(project, large = false) {
    const cls = large ? 'project-symbol project-symbol-large' : 'project-symbol';
    const hasIcon = safeRelativePath(project.icon);
    const node = element('span', hasIcon ? `${cls} has-icon` : cls, hasIcon ? undefined : project.symbol);
    node.setAttribute('aria-hidden', 'true');
    if (hasIcon) {
        const isCover = /\.(jpe?g|webp)$/i.test(project.icon);
        const img = element('img', isCover ? 'project-symbol-icon is-cover' : 'project-symbol-icon');
        img.src = project.icon;
        img.alt = '';
        img.decoding = 'async';
        node.append(img);
    }
    return node;
}
function metadata(project) { return project.language + (project.status ? ` · ${project.status}` : ''); }
function safeId(value) { return String(value).replace(/[^a-zA-Z0-9_-]/g, '-'); }

// Apple physics: rubber-banding resistance for edge overshoot
function rubberband(overshoot, dimension = 500, constant = 0.55) {
    return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

// Apple physics: exponential momentum projection (WWDC 2018)
function projectMomentum(initialVelocity, decelerationRate = 0.998) {
    return (initialVelocity / 1000) * decelerationRate / (1 - decelerationRate);
}

let currentDialog = null;
function expandRadius(part) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return ['0px', '0px', '0px', '0px'];
    if (tokens.length === 1) return [tokens[0], tokens[0], tokens[0], tokens[0]];
    if (tokens.length === 2) return [tokens[0], tokens[1], tokens[0], tokens[1]];
    if (tokens.length === 3) return [tokens[0], tokens[1], tokens[2], tokens[1]];
    return tokens.slice(0, 4);
}
function toPct(token, size) {
    const num = parseFloat(token);
    if (!Number.isFinite(num) || !size) return 0;
    if (token.endsWith('%')) return num;
    return (num / size) * 100;
}
function parseBorderRadiusPct(raw, rect) {
    if (!raw || !rect.width || !rect.height) return { h: [0, 0, 0, 0], v: [0, 0, 0, 0] };
    const [hPart, vPart] = raw.split('/');
    const hTokens = expandRadius(hPart);
    const vTokens = expandRadius(vPart ?? hPart);
    return {
        h: hTokens.map(tok => Math.min(65, Math.max(0, toPct(tok, rect.width)))),
        v: vTokens.map(tok => Math.min(65, Math.max(0, toPct(tok, rect.height)))),
    };
}
function formatRadiusPct(fromR, toR, p) {
    const lerp = (a, b) => (a + (b - a) * p).toFixed(2);
    const h = fromR.h.map((v, i) => `${lerp(toR.h[i], v)}%`).join(' ');
    const v = fromR.v.map((val, i) => `${lerp(toR.v[i], val)}%`).join(' ');
    return `${h} / ${v}`;
}
function morphFrames(from, to, closing = false, fromRadius = null, toRadius = null) {
    const dx = from.x + from.width / 2 - to.x - to.width / 2;
    const dy = from.y + from.height / 2 - to.y - to.height / 2;
    const sx = from.width / to.width, sy = from.height / to.height;
    return springSteps.map(({ offset, progress }) => {
        const p = closing ? progress : 1 - progress;
        const frame = {
            offset,
            transform: `translate3d(${dx * p}px, ${dy * p}px, 0) scale(${1 + (sx - 1) * p}, ${1 + (sy - 1) * p})`,
        };
        if (fromRadius && toRadius) {
            frame.borderRadius = formatRadiusPct(fromRadius, toRadius, Math.max(0, Math.min(1, p)));
        }
        return frame;
    });
}
function animateMorph(trigger, panel, dialog, closing, overrideSourceRect = null, overrideSourceRadius = null) {
    if (reduced() || !panel.animate) return Promise.resolve();
    const isBlob = trigger.classList.contains('repository-tile');
    const animations = [], clones = [], hidden = [];
    const sourceRect = overrideSourceRect || trigger.getBoundingClientRect();
    const targetRect = panel.getBoundingClientRect();
    const sourceRadiusRaw = overrideSourceRadius || getComputedStyle(trigger).borderRadius;
    const targetRadiusRaw = getComputedStyle(panel).borderRadius;
    const sourceRadius = parseBorderRadiusPct(sourceRadiusRaw, sourceRect);
    const targetRadius = parseBorderRadiusPct(targetRadiusRaw, targetRect);
    const prevOverflow = panel.style.overflow;
    panel.style.overflow = 'hidden';
    // Read all shared geometry before changing any styles.
    const shared = [
        ['.project-symbol', '.project-symbol'],
        ['.project-trigger-name', '.project-dialog-title'],
        ['.project-trigger-meta', '.project-dialog-meta'],
    ].map(([source, target]) => {
        const from = trigger.querySelector(source), to = panel.querySelector(target);
        if (!from || !to) return null;
        return { from, to, fromRect: from.getBoundingClientRect(), toRect: to.getBoundingClientRect() };
    }).filter(Boolean);
    const clonedTargets = new Set();
    for (const { from, to, fromRect, toRect } of shared) {
        if (!fromRect.width || !fromRect.height || !toRect.width || !toRect.height) continue;
        clonedTargets.add(to);
        const clone = to.cloneNode(true);
        clone.removeAttribute('id'); clone.setAttribute('aria-hidden', 'true');
        clone.classList.add('project-morph-clone');
        Object.assign(clone.style, { position: 'fixed', margin: '0', left: `${toRect.x}px`, top: `${toRect.y}px`, width: `${toRect.width}px`, height: `${toRect.height}px` });
        dialog.appendChild(clone); clones.push(clone); hidden.push(to); to.style.visibility = 'hidden';
        const isSymbol = to.classList.contains('project-symbol');
        const roundR = { h: [50, 50, 50, 50], v: [50, 50, 50, 50] };
        const cloneToR = isBlob ? parseBorderRadiusPct(getComputedStyle(to).borderRadius, toRect) : null;
        const cloneFromR = isBlob
            ? (isSymbol ? roundR : parseBorderRadiusPct(getComputedStyle(from).borderRadius, fromRect))
            : null;
        const cloneFrames = morphFrames(fromRect, toRect, closing, cloneFromR, cloneToR);
        if (isBlob && isSymbol) {
            const toStyle = getComputedStyle(to);
            const fromBorder = 'rgba(0, 0, 0, 0)';
            const fromBg = 'rgba(0, 0, 0, 0)';
            cloneFrames.forEach(frame => {
                // Fade the dialog's square symbol box away as it settles into the borderless blob.
                frame.borderColor = frame.offset === 0
                    ? (closing ? toStyle.borderColor : fromBorder)
                    : (frame.offset === 1 ? (closing ? fromBorder : toStyle.borderColor) : undefined);
                frame.backgroundColor = frame.offset === 0
                    ? (closing ? toStyle.backgroundColor : fromBg)
                    : (frame.offset === 1 ? (closing ? fromBg : toStyle.backgroundColor) : undefined);
                if (frame.borderColor === undefined) delete frame.borderColor;
                if (frame.backgroundColor === undefined) delete frame.backgroundColor;
            });
            const cloneImg = clone.querySelector('.project-symbol-icon.is-cover');
            const toImg = to.querySelector('.project-symbol-icon.is-cover');
            if (cloneImg && toImg) {
                const imgToR = getComputedStyle(toImg).borderRadius || '14px';
                const imgFrames = closing
                    ? [{ borderRadius: imgToR }, { borderRadius: '50%' }]
                    : [{ borderRadius: '50%' }, { borderRadius: imgToR }];
                animations.push(cloneImg.animate(imgFrames, {
                    duration: 420,
                    fill: 'both',
                    easing: closing ? 'cubic-bezier(0.4, 0, 0.2, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)',
                }));
            }
            // Match the symbol's padding smoothly to zero on the blob end so the icon scales centered.
            const toPad = toStyle.padding;
            animations.push(clone.animate(
                closing ? [{ padding: toPad }, { padding: '0px' }] : [{ padding: '0px' }, { padding: toPad }],
                { duration: 420, fill: 'both', easing: closing ? 'cubic-bezier(0.4, 0, 0.2, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)' }
            ));
        }
        animations.push(clone.animate(cloneFrames, { duration: isBlob ? 420 : 380, fill: 'both', easing: 'linear' }));
    }
    const panelFrames = morphFrames(sourceRect, targetRect, closing, sourceRadius, targetRadius);
    if (isBlob) {
        // Gentle alpha crossfade right at the blob end makes the organic outline melt seamlessly.
        panelFrames.forEach(frame => {
            if (closing) frame.opacity = frame.offset > 0.72 ? Math.max(0.14, 1 - ((frame.offset - 0.72) / 0.28) * 0.86) : 1;
            else frame.opacity = frame.offset < 0.16 ? 0.35 + (frame.offset / 0.16) * 0.65 : 1;
        });
    }
    animations.push(panel.animate(panelFrames, { duration: isBlob ? 420 : 380, fill: 'both', easing: 'linear' }));
    // Smoothly fade every non-cloned element (including title & meta in blob view, where the source text is display:none).
    const fadeNodes = new Set(panel.querySelectorAll('.project-dialog-title, .project-dialog-meta, .project-wip-banner, .project-dialog-description, .project-dialog-actions, .project-dialog-close, .project-dialog-handle'));
    let stagger = 0;
    for (const node of fadeNodes) {
        if (clonedTargets.has(node)) continue;
        const isChrome = node.classList.contains('project-dialog-close') || node.classList.contains('project-dialog-handle');
        const frames = closing
            ? (isChrome
                ? [{ opacity: 1 }, { opacity: 0 }]
                : [{ opacity: 1, transform: 'translate3d(0, 0, 0)' }, { opacity: 0, transform: 'translate3d(0, 6px, 0)' }])
            : (isChrome
                ? [{ opacity: 0 }, { opacity: 1 }]
                : [{ opacity: 0, transform: 'translate3d(0, 10px, 0)' }, { opacity: 1, transform: 'translate3d(0, 0, 0)' }]);
        const duration = closing ? (isBlob ? 190 : 140) : (isBlob ? 260 : 220);
        const delay = closing ? 0 : (isChrome ? 90 : Math.min(180, 90 + stagger * 28));
        if (!isChrome) stagger += 1;
        animations.push(node.animate(frames, {
            duration,
            delay,
            fill: 'both',
            easing: closing ? 'cubic-bezier(0.4, 0, 0.2, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)',
        }));
    }
    const finished = Promise.allSettled(animations.map(animation => animation.finished)).finally(() => {
        panel.style.overflow = prevOverflow;
        hidden.forEach(node => { node.style.visibility = ''; });
        clones.forEach(node => node.remove());
        animations.forEach(animation => animation.cancel());
    });
    finished.cancel = () => animations.forEach(animation => animation.cancel());
    return finished;
}
async function openProject(project, trigger) {
    if (currentDialog) return;
    // Capture live geometry & organic border-radius BEFORE dialogchange collapses an expanded blob.
    const initialTriggerRect = trigger.getBoundingClientRect();
    const initialTriggerRadius = getComputedStyle(trigger).borderRadius;
    const dialog = element('dialog', 'project-dialog-overlay project-native-dialog');
    const panel = element('div', 'project-dialog-panel');
    const handle = element('div', 'project-dialog-handle'); handle.setAttribute('aria-hidden', 'true');
    const content = element('div', 'project-dialog-scroll');
    const slug = safeId(project.id);
    const titleId = `project-dialog-title-${slug}`, descriptionId = `project-dialog-description-${slug}`;
    dialog.setAttribute('aria-labelledby', titleId); dialog.setAttribute('aria-describedby', descriptionId);
    const art = element('div', 'project-dialog-art');
    const symbol = renderSymbol(project, true); art.append(symbol);
    const title = element('h3', 'project-dialog-title', project.name); title.id = titleId;
    const meta = element('span', 'project-dialog-meta', metadata(project));
    const description = element('div', 'project-dialog-description'); description.id = descriptionId;
    const paragraphs = Array.isArray(project.description) ? project.description : project.description.split(/\n\s*\n/);
    paragraphs.filter(Boolean).forEach(paragraph => description.append(element('p', '', paragraph)));
    content.append(art, title, meta);
    if (project.wip) {
        const wip = element('div', 'project-wip-banner');
        wip.setAttribute('role', 'note');
        wip.innerHTML = '<svg class="project-wip-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19L12 3z" fill="rgba(239,68,68,0.16)" stroke="#ef4444" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v5M12 17h.01" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round"/></svg>';
        wip.append(element('span', 'project-wip-text', 'Work in progress — early development, no release yet.'));
        content.append(wip);
    }
    content.append(description);
    const actions = element('div', 'project-dialog-actions');
    if (validDownload(project.download)) {
        const dl = element('a', 'project-download-link');
        dl.href = project.download.url;
        dl.target = '_blank';
        dl.rel = 'noopener noreferrer';
        dl.setAttribute('aria-label', `${project.download.label} for ${project.name}`);
        const ink = element('span', 'link-ink', `${project.download.label} `), arrow = element('span', '', '↓'); arrow.setAttribute('aria-hidden', 'true'); ink.append(arrow); dl.append(ink);
        actions.append(dl);
    }
    if (!project.local && typeof project.url === 'string' && /^https:\/\/github\.com\//.test(project.url)) {
        const repository = element('a', 'project-repository-link'); repository.href = project.url; repository.target = '_blank'; repository.rel = 'noopener noreferrer';
        const ink = element('span', 'link-ink', 'View on GitHub '), arrow = element('span', '', '↗'); arrow.setAttribute('aria-hidden', 'true'); ink.append(arrow); repository.append(ink);
        actions.append(repository);
    }
    if (safeRelativePath(project.preview)) {
        if (isMobileBrowser() && !project.mobilePreview) {
            const previewBtn = element('button', 'project-preview-link is-desktop-only');
            previewBtn.type = 'button';
            previewBtn.setAttribute('aria-label', `Preview ${project.name} (desktop required)`);
            const ink = element('span', 'link-ink', 'Preview '), arrow = element('span', '', '↗'); arrow.setAttribute('aria-hidden', 'true'); ink.append(arrow); previewBtn.append(ink);
            previewBtn.addEventListener('click', () => showDesktopPreviewDialog(project.preview, project.name));
            actions.append(previewBtn);
        } else {
            const previewLink = element('a', 'project-preview-link');
            previewLink.href = project.preview;
            previewLink.target = '_blank';
            previewLink.rel = 'noopener noreferrer';
            previewLink.setAttribute('aria-label', `Open ${project.name} UI mockup preview`);
            const ink = element('span', 'link-ink', 'Preview '), arrow = element('span', '', '↗'); arrow.setAttribute('aria-hidden', 'true'); ink.append(arrow); previewLink.append(ink);
            actions.append(previewLink);
        }
    }
    if (actions.children.length) content.append(actions);
    const close = element('button', 'project-dialog-close'); close.type = 'button'; close.autofocus = true; close.setAttribute('aria-label', 'Close project details');
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>';
    panel.append(handle, content, close); dialog.append(panel); document.body.append(dialog);
    const previousOverflow = document.body.style.overflow;
    const inertState = [...document.body.children].filter(node => node !== dialog).map(node => [node, node.inert]);
    currentDialog = dialog; trigger.setAttribute('aria-expanded', 'true');
    dialog.showModal(); content.scrollTop = 0;
    inertState.forEach(([node]) => { node.inert = true; });
    document.body.style.overflow = 'hidden'; document.body.classList.add('project-dialog-open');
    window.dispatchEvent(new Event('dialogchange')); close.focus({ preventScroll: true });
    let opening = true, closing = false, pendingClose = false, interrupted = false, openingAnimation;
    async function closeProject() {
        if (closing) return;
        if (opening) { pendingClose = true; interrupted = true; openingAnimation?.cancel?.(); return; }
        closing = true;
        // Return a long description to its top so shared elements remain in place.
        content.scrollTop = 0;
        if (!interrupted) await animateMorph(trigger, panel, dialog, true);
        dialog.close(); dialog.remove(); currentDialog = null;
        inertState.forEach(([node, value]) => { node.inert = value; });
        document.body.style.overflow = previousOverflow; document.body.classList.remove('project-dialog-open');
        trigger.setAttribute('aria-expanded', 'false'); trigger.style.opacity = '';
        window.dispatchEvent(new Event('dialogchange')); trigger.focus({ preventScroll: true });
    }
    close.addEventListener('click', closeProject);
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeProject(); });
    dialog.addEventListener('pointerdown', event => { if (event.target === dialog) closeProject(); });
    dialog.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const focusables = [...dialog.querySelectorAll('a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])')]
            .filter(el => el.offsetParent !== null || el === document.activeElement);
        if (!focusables.length) { event.preventDefault(); return; }
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });

    // 1:1 Gesture tracking, rubber-banding, momentum projection, and spring release handoff
    let isDragging = false, startY = 0, initialY = 0, history = [], gestureAnim = null;
    function getLiveY() {
        const matrixStr = getComputedStyle(panel).transform;
        if (!matrixStr || matrixStr === 'none') return 0;
        try { return new DOMMatrix(matrixStr).m42; } catch { return 0; }
    }

    panel.addEventListener('pointerdown', e => {
        if (reduced()) return;
        if (e.target.closest('a, button:not(.project-dialog-handle), iframe, .project-dialog-preview') && !e.target.closest('.project-dialog-art, .project-dialog-title, .project-dialog-handle')) return;
        if (content.scrollTop > 0 && e.target.closest('.project-dialog-scroll') && !e.target.closest('.project-dialog-handle')) return;

        isDragging = true;
        try { panel.setPointerCapture(e.pointerId); } catch {}
        startY = e.clientY;
        initialY = getLiveY();
        if (gestureAnim) { gestureAnim.cancel(); gestureAnim = null; }
        history = [{ y: e.clientY, time: performance.now() }];
        panel.style.willChange = 'transform';
    });

    panel.addEventListener('pointermove', e => {
        if (!isDragging) return;
        const now = performance.now();
        const deltaY = e.clientY - startY;
        let y = initialY + deltaY;
        if (y < 0) y = rubberband(y);
        panel.style.transform = `translate3d(0, ${y}px, 0)`;
        history.push({ y: e.clientY, time: now });
        if (history.length > 5) history.shift();
    });

    function handleRelease(e) {
        if (!isDragging) return;
        isDragging = false;
        try { panel.releasePointerCapture(e.pointerId); } catch {}

        const currentY = getLiveY();
        let velocity = 0;
        if (history.length > 1) {
            const first = history[0], last = history[history.length - 1];
            const dt = (last.time - first.time) / 1000;
            if (dt > 0) velocity = (last.y - first.y) / dt;
        }

        const projectedY = currentY + projectMomentum(velocity);

        if ((projectedY > 150 || velocity > 400 || currentY > 160) && velocity > -100) {
            const targetY = window.innerHeight;
            const distance = targetY - currentY;
            const duration = Math.min(320, Math.max(160, distance / Math.max(Math.abs(velocity), 700) * 1000));
            gestureAnim = panel.animate([
                { transform: `translate3d(0, ${currentY}px, 0)` },
                { transform: `translate3d(0, ${targetY}px, 0)` }
            ], { duration, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
            gestureAnim.finished.then(() => closeProject()).catch(() => {});
        } else {
            const duration = Math.min(380, Math.max(200, Math.abs(currentY) * 1.5));
            gestureAnim = panel.animate([
                { transform: `translate3d(0, ${currentY}px, 0)` },
                { transform: 'translate3d(0, 0px, 0)' }
            ], { duration, easing: 'cubic-bezier(0.175, 0.885, 0.32, 1.1)', fill: 'forwards' });
            gestureAnim.finished.then(() => {
                panel.style.transform = '';
                panel.style.willChange = '';
                gestureAnim = null;
            }).catch(() => {});
        }
    }

    panel.addEventListener('pointerup', handleRelease);
    panel.addEventListener('pointercancel', handleRelease);
    trigger.style.opacity = '0';
    openingAnimation = animateMorph(trigger, panel, dialog, false, initialTriggerRect, initialTriggerRadius);
    await openingAnimation;
    opening = false; window.dispatchEvent(new Event('dialogchange'));
    if (pendingClose) closeProject();
}
async function mountProjects() {
    const container = document.getElementById('project-list');
    if (!container) return;
    let projects = fallbackProjects;
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 5000);
    try {
        const response = await fetch('projects.json', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Project descriptions unavailable');
        const latest = await response.json();
        if (validProjects(latest)) projects = latest;
    } catch { /* Keep the bundled copy if an edit is malformed or the network is unavailable. */ }
    finally { clearTimeout(timeout); }
    projects = await publicProjects(projects);
    const fragment = document.createDocumentFragment();
    for (const project of projects) {
        const entry = element('article', project.featured ? 'project-entry project-featured' : 'project-entry');
        if (project.id === 'kokis-player') entry.id = 'project-kokis-player';
        if (project.id === 'Osiris') entry.id = 'project-osiris';
        if (project.id === 'kokis-mobile') entry.id = 'project-kokis-mobile';
        if (project.id === 'thxrul.github.io') entry.id = 'project-website';
        const button = element('button', project.featured ? 'project-card project-dialog-trigger project-featured' : 'project-card project-dialog-trigger');
        button.type = 'button'; button.dataset.projectId = project.id;
        button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-label', `Open ${project.name} project details`);
        const symbol = renderSymbol(project);
        const copy = element('span', 'project-trigger-copy');
        copy.append(element('span', 'project-trigger-name', project.name), element('span', 'project-trigger-meta', metadata(project)));
        if (project.local && safeRelativePath(project.preview)) copy.append(element('span', 'project-local-mark', 'Preview inside'));
        const expand = element('span', 'project-expand-mark', '+'); expand.setAttribute('aria-hidden', 'true');
        button.append(symbol, copy, expand); button.addEventListener('click', () => { void openProject(project, button); });
        entry.append(button); fragment.append(entry);
    }
    const focusedId = document.activeElement?.closest('a[data-project-id], button[data-project-id]')?.dataset.projectId;
    container.replaceChildren(fragment);
    if (focusedId) container.querySelector(`button[data-project-id="${CSS.escape(focusedId)}"]`)?.focus({ preventScroll: true });
    mountCarousel(projects, container, openProject);
    // The existing one-shot reveal is compositor-only and releases its layers on completion.
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
            if (!isIntersecting) return;
            target.classList.remove('reveal-pending'); target.classList.add('is-visible');
            target.addEventListener('animationend', () => target.classList.remove('is-visible'), { once: true });
            observer.unobserve(target);
        }), { threshold: 0.1 });
        for (const entry of container.children) {
            if (!reduced() && entry.getBoundingClientRect().top >= innerHeight) entry.classList.add('reveal-pending');
            observer.observe(entry);
        }
    }
}
export const projectsReady = mountProjects();
