// Miniflux: show article images as card thumbnails in the entry list.
// Paste into Settings → Custom JavaScript.
// Needs an API key: Settings → API Keys → Create a new API key.
(() => {
    const API_KEY = 'PASTE_YOUR_API_KEY_HERE';
    const BASE_PATH = '';   // e.g. '/miniflux' if Miniflux runs under a sub-path
    const MIN_WIDTH = 600;  // keep looking for a bigger image if smaller than this
    const DEBUG = false;

    const log = (...a) => DEBUG && console.log('[mf-thumbs]', ...a);

    if (!API_KEY || API_KEY.startsWith('PASTE_')) {
        console.warn('[mf-thumbs] API key not set — edit API_KEY in Custom JavaScript');
        return;
    }

    const SKIP = /(pixel|spacer|1x1|feedburner|gravatar|emoji|\/ads?\/|\.svg(\?|$))/i;
    const decode = s => s.replace(/&amp;/g, '&');

    // Turn a resized URL into the original, full-size one where possible.
    function upgrade(url) {
        let u = url
            // WordPress: photo-300x169.jpg -> photo.jpg
            .replace(/-\d{2,4}x\d{2,4}(?=\.(jpe?g|png|webp|gif|avif)(\?|#|$))/i, '');
        try {
            const p = new URL(u, location.href);
            // Common resize query params (Jetpack/Photon, imgix, etc.)
            ['w', 'h', 'width', 'height', 'resize', 'fit', 'crop', 'quality', 'q', 'strip'].forEach(k => p.searchParams.delete(k));
            u = p.toString();
        } catch (_) {}
        return u;
    }

    // Largest candidate from a srcset attribute.
    function bestFromSrcset(srcset) {
        let best = null, bestW = 0;
        for (const part of srcset.split(',')) {
            const [url, size] = part.trim().split(/\s+/);
            const w = parseInt(size, 10) || 1;
            if (url && w >= bestW) { best = url; bestW = w; }
        }
        return best;
    }

    // Ordered list of image URLs to try, best guesses first.
    function candidates(entry) {
        const raw = [];
        const re = /<img\b[^>]*>/gi;
        let tag;
        while ((tag = re.exec(entry.content || ''))) {
            const t = tag[0];
            const srcset = t.match(/\s(?:data-)?srcset\s*=\s*["']([^"']+)["']/i);
            if (srcset) raw.push(bestFromSrcset(decode(srcset[1])));
            const ds = t.match(/\sdata-(?:lazy-)?src\s*=\s*["']([^"']+)["']/i);
            if (ds) raw.push(decode(ds[1]));
            const s = t.match(/\ssrc\s*=\s*["']([^"']+)["']/i);
            if (s) raw.push(decode(s[1]));
            if (raw.length >= 6) break;
        }
        for (const e of entry.enclosures || []) {
            if (e.url && ((e.mime_type || '').startsWith('image/') ||
                /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(e.url))) raw.push(e.url);
        }

        const out = [];
        for (const url of raw) {
            if (!url || url.startsWith('data:') || SKIP.test(url)) continue;
            for (const u of [upgrade(url), url]) if (!out.includes(u)) out.push(u);
        }
        return out;
    }

    // Try URLs in order; stop at the first one that's big enough,
    // otherwise use the largest one that loaded.
    function loadBest(urls) {
        return new Promise(resolve => {
            let best = null, bestW = 0, i = 0;
            const next = () => {
                if (i >= urls.length) return resolve(best);
                const url = urls[i++];
                const probe = new Image();
                probe.referrerPolicy = 'no-referrer';
                probe.onload = () => {
                    const w = probe.naturalWidth;
                    log('loaded', w + 'px', url);
                    if (w > bestW) { best = url; bestW = w; }
                    if (w >= MIN_WIDTH) resolve(url); else next();
                };
                probe.onerror = next;
                probe.src = url;
            };
            next();
        });
    }

    async function addThumb(article) {
        const id = article.dataset.id;
        if (!id || article.querySelector('.item-thumb')) return;
        try {
            const res = await fetch(`${BASE_PATH}/v1/entries/${id}`, {
                headers: { 'X-Auth-Token': API_KEY },
            });
            if (!res.ok) {
                console.warn('[mf-thumbs] API error', res.status, 'for entry', id);
                return;
            }
            const urls = candidates(await res.json());
            log('entry', id, urls);
            if (!urls.length) return;

            const url = await loadBest(urls);
            if (!url || article.querySelector('.item-thumb')) return;

            const img = document.createElement('img');
            img.className = 'item-thumb';
            img.referrerPolicy = 'no-referrer';
            img.alt = '';
            img.decoding = 'async';
            img.src = url;

            const link = article.querySelector('.item-title a');
            if (link) {
                const a = document.createElement('a');
                a.href = link.href;
                a.appendChild(img);
                article.prepend(a);
            } else {
                article.prepend(img);
            }
        } catch (err) {
            console.warn('[mf-thumbs] failed for entry', id, err);
        }
    }

    function start() {
        const articles = document.querySelectorAll('.items .item[data-id], article.item[data-id]');
        log('found', articles.length, 'entries');
        if (!articles.length) return;

        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver(list => {
                for (const e of list) {
                    if (e.isIntersecting) {
                        io.unobserve(e.target);
                        addThumb(e.target);
                    }
                }
            }, { rootMargin: '800px' });
            articles.forEach(el => io.observe(el));
        } else {
            articles.forEach(addThumb);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
