// projects.json is authoritative for membership and order.
// Public GitHub data only enriches listed GitHub entries when fields are missing.
const cacheKey = 'thxrul-public-repositories-v1', maxAge = 15 * 60 * 1000;
function valid(repos) {
    return Array.isArray(repos) && repos.every(repo => typeof repo.name === 'string' &&
        /^https:\/\/github\.com\/thxrul\/[^/]+$/i.test(repo.html_url) && !repo.private &&
        (repo.description == null || typeof repo.description === 'string') && (repo.language == null || typeof repo.language === 'string'));
}
function needsEnrichment(project) {
    if (project.local || !project.url) return false;
    const hasDescription = Array.isArray(project.description)
        ? project.description.some(Boolean)
        : typeof project.description === 'string' && project.description.trim().length > 0;
    return !project.language || !hasDescription;
}
export async function publicProjects(manual) {
    if (!Array.isArray(manual) || !manual.length) return [];
    if (!manual.some(needsEnrichment)) return manual;
    let cache;
    try { const saved = JSON.parse(localStorage.getItem(cacheKey)); if (saved && valid(saved.repos)) cache = saved; } catch {}
    let repos = cache?.repos;
    if (!cache || Date.now() - cache.at > maxAge) {
        const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 5000);
        try {
            const result = [];
            for (let page = 1; ; page++) {
                const response = await fetch(`https://api.github.com/users/thxrul/repos?per_page=100&sort=updated&direction=desc&page=${page}`, { signal: controller.signal, headers: { Accept: 'application/vnd.github+json' } });
                if (!response.ok) throw Error('GitHub unavailable');
                const batch = await response.json(); if (!valid(batch)) throw Error('Invalid repository response');
                result.push(...batch.map(({name,html_url,description,language,archived,fork}) => ({name,html_url,description,language,archived,fork})));
                if (batch.length < 100) break;
            }
            repos = result;
            try { localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), repos })); } catch {}
        } catch { /* Keep the last successful response, or the checked-in projects. */ }
        finally { clearTimeout(timeout); }
    }
    if (!repos?.length) return manual;
    const byName = new Map(repos.map(repo => [repo.name.toLowerCase(), repo]));
    return manual.map(project => {
        if (project.local || !project.url) return project;
        const repo = byName.get(project.id.toLowerCase());
        if (!repo) return project;
        const hasDescription = Array.isArray(project.description)
            ? project.description.some(Boolean)
            : typeof project.description === 'string' && project.description.trim().length > 0;
        return {
            ...project,
            language: project.language || repo.language || (repo.fork ? 'Fork' : 'Repository'),
            description: hasDescription ? project.description : (repo.description || 'A public repository on my GitHub.'),
            ...(repo.archived && !project.status ? { status: 'Archived' } : {})
        };
    });
}
