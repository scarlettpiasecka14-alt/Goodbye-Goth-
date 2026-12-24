/* Goodbye Goth V11.90 - makes Settings > Display > Text size apply to ALL text, and keeps every screen inside the window.

   How it works, so nobody has to remember it when adding a new screen:
   1. Page text. Every font size in every stylesheet (and every inline style) that is written in px, rem or vw is multiplied by --gg-text,
      the number the slider sets. New screens are picked up automatically as they appear. Sizes in em or % follow their parent, so they are left alone.
   2. Canvas text (speech bubbles, minigame words, map labels). The canvas `font` setting is multiplied by the same number.
      Code that draws a BOX around canvas text should multiply the box by window.ggTextScale() too.
   3. Fitting. When text is bigger than normal and a screen no longer fits, its pictures shrink first. If that is not enough, the text on that one
      screen steps back down until it fits, never below the normal size.
   At 100% nothing here changes the page at all, apart from step 1 multiplying by 1. */

const VAR = 'var(--gg-text, 1)';
const root = document.documentElement;
const scale = () => (window.ggPrefs?.text || 100) / 100;
window.ggTextScale = scale;

// ---------- 1. page text ----------
const absolute = v => !!v && /\d(px|rem|pt|vw|vh|vmin|vmax|[sdl]v[wh])\b/.test(v) && !/[\d.](em|%)/.test(v) && !v.includes('--gg-text');
function scaleDeclaration(style) {
    const size = style.fontSize;
    if (absolute(size)) style.setProperty('font-size', `calc(${size} * ${VAR})`, style.getPropertyPriority('font-size'));
    else if (!size) {   // "font: 600 17px var(--gg-font)": the browser cannot split a font line that contains a var(), so its size is wrapped in place
        const font = style.getPropertyValue('font');
        if (font.includes('var(') && !font.includes('--gg-text')) style.setProperty('font', font.replace(/clamp\([^()]*\)|[\d.]+(px|rem|vw)/, m => `calc(${m} * ${VAR})`), style.getPropertyPriority('font'));
    }
}
function scaleRules(rules) {
    for (const r of rules) {
        if (r.style) scaleDeclaration(r.style);
        if (r.cssRules?.length) scaleRules(r.cssRules);   // @media blocks
    }
}
const seenSheets = new WeakSet();
function scaleSheets() {
    for (const s of document.styleSheets) {
        if (seenSheets.has(s)) continue;
        try { scaleRules(s.cssRules); seenSheets.add(s); } catch (e) {}
    }
}
function scaleInline(node) {
    if (node.nodeType !== 1) return;
    if (node.style) scaleDeclaration(node.style);
    for (const el of node.querySelectorAll('[style]')) scaleDeclaration(el.style);
}
// Text with no size of its own uses the browser's defaults; :where() means any real rule still wins over these.
const base = document.createElement('style');
base.textContent = `:where(body){font-size:calc(16px * ${VAR})}:where(button,input,select,textarea){font-size:calc(13.333px * ${VAR})}`;
document.head.prepend(base);
scaleSheets();
document.querySelectorAll('link[rel=stylesheet]').forEach(l => l.addEventListener('load', scaleSheets));
scaleInline(document.body);

// ---------- 2. canvas text ----------
const proto = CanvasRenderingContext2D.prototype;
const fontProp = Object.getOwnPropertyDescriptor(proto, 'font');
const resize = (font, k) => String(font).replace(/([\d.]+)px/, (m, n) => +(n * k).toFixed(2) + 'px');
Object.defineProperty(proto, 'font', {
    configurable: true, enumerable: true,
    get() { return resize(fontProp.get.call(this), 1 / scale()); },
    set(v) { fontProp.set.call(this, scale() === 1 ? v : resize(v, scale())); }
});
// A long line (a title or a prompt) that would now run off the canvas is drawn as large as fits, never smaller than its normal size.
// Short labels are left alone: they belong to things on the map and may slide off the edge.
for (const name of ['fillText', 'strokeText']) {
    const draw = proto[name];
    proto[name] = function (text, x, y, maxWidth) {
        const k = scale();
        if (k <= 1 || maxWidth !== undefined) return maxWidth === undefined ? draw.call(this, text, x, y) : draw.call(this, text, x, y, maxWidth);
        const m = this.getTransform(), w = this.measureText(text).width * m.a, W = this.canvas.width;
        if (w < W * .45) return draw.call(this, text, x, y);
        const cx = m.a * x + m.c * y + m.e, align = this.textAlign, margin = W * .015;
        const room = align === 'center' ? 2 * Math.min(cx, W - cx) - 2 * margin : align === 'right' || align === 'end' ? cx - margin : W - cx - margin;
        if (w <= room) return draw.call(this, text, x, y);
        const old = fontProp.get.call(this);
        fontProp.set.call(this, resize(old, Math.max(1 / k, room / w)));
        draw.call(this, text, x, y);
        fontProp.set.call(this, old);
    };
}

// ---------- 3. fitting ----------
const SCREENS = '#game-root > section, .game-screen > .overlay, .slot-picker, body > *:not(main):not(script):not(style)';
const SCROLLS = '.gg-settings, .gg-cheat, .tj-index, .tj-entry';                          // these scroll on purpose
const NO_SHRINK = '.full-art-screen, .cartoon-story-screen, .perfect-title-art, .vv-stage';  // pictures that ARE the screen
const BOXES = 'button:not(.vv-lock, .vp-hint), .inventory-slot, .qb-slot, .ci-slot, .control-item';   // Vault locks and the ? button have a label hanging outside them on purpose
const PIC_MIN = .2;   // a picture never drops below a fifth of the window's height
const touched = new Set();
const set = (el, prop, v) => { el.style.setProperty(prop, v, 'important'); touched.add(el); };
const shown = el => el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : el.offsetWidth > 0;

function reset(screen) {
    for (const el of [...touched]) {
        if (!el.isConnected) { touched.delete(el); continue; }
        if (!screen.contains(el)) continue;
        el.style.removeProperty('--gg-text');
        if (el.tagName === 'IMG') { if (el.ggMaxH) el.style.setProperty('max-height', el.ggMaxH[0], el.ggMaxH[1]); else el.style.removeProperty('max-height'); }
        touched.delete(el);
    }
}
// Lower the text size of one element and everything in it. Text that merely inherits its size needs a size here to follow.
function setText(el, k) {
    if (getComputedStyle(el).fontSize === getComputedStyle(document.body).fontSize && !el.style.fontSize) el.style.fontSize = `calc(16px * ${VAR})`;
    set(el, '--gg-text', k.toFixed(3));
}
// How many pixels of this screen's words, buttons and pictures are cut off (0 = everything is visible).
function overflow(screen) {
    const edge = screen.matches('.overlay') ? 10 : 0;   // cards keep a little breathing room at the top and bottom
    const clips = new Map();
    const clipOf = el => {   // the visible window an element sits in: the browser window, cut down by every scrolling or hiding box around it
        if (!el || el === document.body) return { l: 0, t: edge, r: innerWidth, b: innerHeight - edge };
        if (!clips.has(el)) {
            const c = { ...clipOf(el.parentElement) }, s = getComputedStyle(el);
            if (s.overflowY !== 'visible' || s.overflowX !== 'visible') { const q = el.getBoundingClientRect(); c.l = Math.max(c.l, q.left); c.t = Math.max(c.t, q.top); c.r = Math.min(c.r, q.right); c.b = Math.min(c.b, q.bottom - (el.matches('.inventory-box') ? 24 : 0)); }   // the bag's stitching runs along its bottom edge
            clips.set(el, c);
        }
        return clips.get(el);
    };
    let above = 0, below = 0, side = 0;
    for (const el of screen.querySelectorAll('*')) {
        if (el.closest(SCROLLS) || el.closest(SCREENS) !== screen || !shown(el)) continue;   // a card inside this screen is fitted by itself
        const text = [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim());
        if (!text && el.tagName !== 'BUTTON' && el.tagName !== 'IMG') continue;
        const r = el.getBoundingClientRect(), c = clipOf(el.parentElement);
        if (r.width < 2 || r.right < 0 || r.left > innerWidth) continue;
        above = Math.max(above, c.t - r.top); below = Math.max(below, r.bottom - c.b); side = Math.max(side, c.l - r.left, r.right - c.r);
    }
    const total = Math.max(0, above) + Math.max(0, below);
    return total > 2 ? total : side > 2 ? side : 0;
}
function largest(fits, k) {   // the biggest text size from normal up to k that passes the test
    let lo = 1, hi = k;
    for (let i = 0; i < 6; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    fits(lo);
}
function fitScreen(screen, k) {
    reset(screen);
    if (!shown(screen) || screen.matches(SCROLLS)) return;
    const roll = screen.querySelector('.gg-credits-roll');   // the opening disclaimer rolls in from below, so measure its own height
    if (roll) { const room = innerHeight - 200; if (roll.offsetHeight > room) largest(s => { setText(roll, s); return roll.offsetHeight <= room; }, k); return; }
    let over = overflow(screen);
    if (over) {
        const pics = [...screen.querySelectorAll('img')].filter(im => shown(im) && im.offsetHeight > innerHeight * PIC_MIN && !im.closest(NO_SHRINK) && /static|relative/.test(getComputedStyle(im).position));
        for (let i = 0; i < 5 && over && pics.length; i++) {
            const before = over;
            for (const im of pics) {
                if (!touched.has(im)) { const v = im.style.getPropertyValue('max-height'); im.ggMaxH = v ? [v, im.style.getPropertyPriority('max-height')] : null; }
                set(im, 'max-height', Math.max(innerHeight * PIC_MIN, im.offsetHeight - over - 2) + 'px');
            }
            over = overflow(screen);
            if (over >= before) break;
        }
        if (over) largest(s => { setText(screen, s); return !overflow(screen); }, k);
    }
    // Small fixed-size boxes: shrink the words in just that box if they stick out of it.
    const now = parseFloat(getComputedStyle(screen).getPropertyValue('--gg-text')) || k;
    const sticksOut = b => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 2;
    for (const b of screen.querySelectorAll(BOXES)) if (shown(b) && !b.closest('.gg-cheat') && sticksOut(b)) largest(s => { setText(b, s); return !sticksOut(b); }, now);
}
let queued = 0, last = 1;
function fitAll() {
    queued = 0;
    const k = scale();
    root.classList.toggle('gg-big', k > 1); root.style.setProperty('--gg-size', String(k));   // for the few layout rules in screen-polish.css
    if (k <= 1) { if (last > 1) document.querySelectorAll(SCREENS).forEach(reset); last = k; return; }
    last = k;
    for (const s of document.querySelectorAll(SCREENS)) if (s.id !== 'combat' || !shown(s)) fitScreen(s, k);
}
const queueFit = () => { if (!queued && (scale() > 1 || last > 1)) queued = requestAnimationFrame(fitAll); };

// ---------- keep both up to date ----------
const visible = new WeakMap();
new MutationObserver(list => {
    let refit = false, sheets = false;
    for (const m of list) {
        if (m.type === 'attributes' && m.attributeName === 'style') {
            scaleDeclaration(m.target.style);
            if (m.target === root) { refit = true; continue; }           // the slider moved
            if (m.target.parentNode !== document.body && !m.target.classList.contains('overlay')) continue;   // moving bars and cursors do not change the layout
            const v = shown(m.target); if (visible.get(m.target) !== v) { visible.set(m.target, v); refit = true; }
            continue;
        }
        for (const n of m.addedNodes) {
            if (n.nodeName === 'STYLE' || n.nodeName === 'LINK' || n.parentNode?.nodeName === 'STYLE') sheets = true; else scaleInline(n);
            if (n.querySelector?.('style')) sheets = true;
        }
        const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        if (!el?.closest('#combat, #player-hud, #gg-quickbar')) refit = true;   // the fight writes to its bars constantly; nothing in it needs fitting
        else if (m.type === 'attributes' && m.target.id === 'combat') refit = true;
    }
    if (sheets) scaleSheets();
    if (refit) queueFit();
}).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'class', 'hidden', 'open'] });
addEventListener('resize', queueFit);
document.addEventListener('load', e => { if (e.target.tagName === 'IMG') queueFit(); }, true);   // a picture arriving late changes the height
document.fonts?.ready.then(queueFit);
