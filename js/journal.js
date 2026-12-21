/* Goodbye Goth V10.65 - Tom's Journal: the book itself.

   Rebuilt to the December design (master context v10, s.23): two tabs only - THE INHABITANTS and
   THE GOTH ABYSS (Places, Items & Equipment, Curiosities nested inside). Left page is the index of
   the open category, right page is the entry. Undiscovered entries stay in the index as "???" with
   no picture and no words, so there's visibly more to find without spoiling any of it.

   The words live in js/journal-data.js. The level tells us what's been found through
   level.journalStatus() (see level1.js), and calls ui.journalNotify(key) the first time a
   discovery happens so we can show the small NEW JOURNAL ENTRY / ENTRY UPDATED pop-up.

   Controls: click anything. Keyboard Left/Right = previous/next entry, Up/Down = previous/next
   section, Escape closes. Controller LB/RB = previous/next entry (gamepad.js), D-pad + A for the
   tabs, B closes. */
import { JOURNAL, RINGS } from './journal-data.js?v=11770';
import { playSfx } from './audio.js?v=11770';

const SECTIONS = [
    { id: 'inhabitants', tab: 'inhabitants', label: 'The Inhabitants', where: 'The Inhabitants', list: () => JOURNAL.inhabitants },
    { id: 'places', tab: 'abyss', label: 'Places', where: 'The Goth Abyss → Places', list: () => JOURNAL.abyss.places },
    { id: 'items', tab: 'abyss', label: 'Items & Equipment', where: 'The Goth Abyss → Items & Equipment', list: () => JOURNAL.abyss.items },
    { id: 'curiosities', tab: 'abyss', label: 'Curiosities', where: 'The Goth Abyss → Curiosities', list: () => JOURNAL.abyss.curiosities }
];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = (v, s) => typeof v === 'function' ? v(s) : v;

// A small hand-drawn-ish flourish for page corners and dividers.
const FLOURISH = '<svg viewBox="0 0 120 14" aria-hidden="true"><path d="M2 7h44M74 7h44" stroke="currentColor" stroke-width="1" fill="none"/><path d="M60 1.5l1.7 4 4.3.4-3.3 2.8 1 4.2L60 10.7l-3.7 2.2 1-4.2-3.3-2.8 4.3-.4z" fill="currentColor"/><circle cx="50" cy="7" r="1.4" fill="currentColor"/><circle cx="70" cy="7" r="1.4" fill="currentColor"/></svg>';
const IVY = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M2 58C8 40 18 26 34 16S58 4 58 2" stroke="currentColor" stroke-width="1.3" fill="none"/><path d="M14 38c-6-1-9 3-8 7 5 0 8-3 8-7zM24 26c-5-3-10 0-10 4 5 1 9-1 10-4zM36 15c-4-4-9-2-10 2 4 2 8 1 10-2zM47 8c-3-4-8-3-9 0 4 2 7 2 9 0z" fill="currentColor"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.4A7 7 0 0 1 15.5 3.5z" fill="currentColor"/></svg>';

export function createJournal({ root, getStatus, inFight, onOpen }) {
    let section = 'inhabitants';
    const selected = { inhabitants: 0, places: 0, items: 0, curiosities: 0 };
    let status = {};

    root.innerHTML = `
      <div class="tj-book" role="dialog" aria-modal="true" aria-label="Tom's Journal">
        <div class="tj-tabs" role="tablist">
          <button type="button" class="tj-tab" role="tab" data-tab="inhabitants">The Inhabitants</button>
          <button type="button" class="tj-tab" role="tab" data-tab="abyss">The Goth Abyss</button>
        </div>
        <div class="tj-spread">
          <section class="tj-page tj-left">
            <span class="tj-corner tj-corner-tl">${IVY}</span>
            <div class="tj-heading">Tom's Journal</div>
            <div class="tj-intro">${esc(JOURNAL.intro)}</div>
            <div class="tj-subtabs" role="tablist"></div>
            <div class="tj-count"></div>
            <ol class="tj-index"></ol>
          </section>
          <section class="tj-page tj-right" aria-live="polite">
            <span class="tj-corner tj-corner-br">${IVY}</span>
            <div class="tj-entry"></div>
            <div class="tj-nav">
              <button type="button" class="tj-nav-btn" data-dir="-1" aria-label="Previous entry">&lsaquo; prev</button>
              <span class="tj-pageno"></span>
              <button type="button" class="tj-nav-btn" data-dir="1" aria-label="Next entry">next &rsaquo;</button>
            </div>
          </section>
        </div>
        <button id="journal-close" type="button" class="tj-close">Close the book</button>
      </div>`;
    const $ = sel => root.querySelector(sel);
    const tabs = [...root.querySelectorAll('.tj-tab')];
    const subtabs = $('.tj-subtabs'), index = $('.tj-index'), entryEl = $('.tj-entry'), countEl = $('.tj-count'), pageNo = $('.tj-pageno');
    const [prevBtn, nextBtn] = root.querySelectorAll('.tj-nav-btn');

    tabs.forEach(b => b.addEventListener('click', () => {
        const before = section;
        if (b.dataset.tab === 'inhabitants') section = 'inhabitants';
        else if (SECTIONS.find(s => s.id === section)?.tab !== 'abyss') section = 'places';
        if (section !== before) playSfx('page-turn', .7);   // only when the page actually changes
        render();
    }));
    prevBtn.addEventListener('click', () => turn(-1));
    nextBtn.addEventListener('click', () => turn(1));

    const sec = () => SECTIONS.find(s => s.id === section);
    const isUnlocked = (e, s = status) => { try { return !!e.unlock?.(s); } catch (err) { return false; } };

    function render() {
        status = getStatus() || {};
        const S = sec(), list = S.list();
        tabs.forEach(b => { const on = b.dataset.tab === S.tab; b.classList.toggle('tj-on', on); b.setAttribute('aria-selected', on); });
        root.querySelector('.tj-book').dataset.tab = S.tab;
        // Sub-categories only inside The Goth Abyss
        subtabs.innerHTML = S.tab === 'abyss' ? SECTIONS.filter(s => s.tab === 'abyss').map(s =>
            `<button type="button" class="tj-subtab${s.id === section ? ' tj-on' : ''}" role="tab" aria-selected="${s.id === section}" data-sec="${s.id}">${esc(s.label)}</button>`).join('') : '';
        subtabs.querySelectorAll('.tj-subtab').forEach(b => b.addEventListener('click', () => { if (section !== b.dataset.sec) playSfx('page-turn', .7); section = b.dataset.sec; render(); }));

        const found = list.filter(e => isUnlocked(e)).length;
        countEl.textContent = list.length ? `${found} of ${list.length} discovered` : '';
        selected[section] = Math.max(0, Math.min(selected[section], list.length - 1));
        index.innerHTML = list.map((e, i) => {
            const on = isUnlocked(e);
            return `<li><button type="button" class="tj-index-item${on ? '' : ' tj-locked'}${i === selected[section] ? ' tj-on' : ''}" data-i="${i}">${on ? esc(titleCase(e.name)) : '? ? ?'}</button></li>`;
        }).join('');
        index.querySelectorAll('.tj-index-item').forEach(b => b.addEventListener('click', () => { if (selected[section] !== +b.dataset.i) playSfx('page-turn', .7); selected[section] = +b.dataset.i; render(); }));
        index.querySelector('.tj-on')?.scrollIntoView?.({ block: 'nearest' });

        if (!list.length) {
            entryEl.innerHTML = `<div class="tj-empty">${MOON}<p>${esc(JOURNAL.empty?.[section] || 'Nothing here yet.')}</p></div>`;
            pageNo.textContent = '';
            prevBtn.disabled = nextBtn.disabled = true;
            return;
        }
        const e = list[selected[section]];
        entryEl.innerHTML = isUnlocked(e) ? (section === 'inhabitants' ? profileHTML(e) : abyssHTML(e)) : lockedHTML();
        entryEl.scrollTop = 0;
        pageNo.textContent = `${selected[section] + 1} / ${list.length}`;
        prevBtn.disabled = selected[section] <= 0;
        nextBtn.disabled = selected[section] >= list.length - 1;
    }

    function pictureHTML(e) {
        if (!e.image) return `<div class="tj-picture tj-picture-sketch">${MOON}</div>`;
        const fit = e.imageFit === 'contain' ? ' tj-contain' : '';
        const pos = e.imagePos ? ` style="object-position:${esc(e.imagePos)}"` : '';
        return `<div class="tj-picture${fit}"><img src="${esc(e.image)}" alt="${esc(titleCase(e.name))}" draggable="false"${pos}></div>`;
    }
    function profileHTML(e) {
        const st = val(e.status, status);
        const known = (e.abilities || []).filter(a => isUnlocked(a));
        const unknown = (e.abilities || []).length - known.length;
        const abil = known.map(a => {
            const ring = a.ring && RINGS[a.ring];
            const dot = ring ? `<span class="tj-ring" style="--ring:${ring.rgb}" title="${esc(ring.label)}"></span>` : '<span class="tj-ring tj-ring-none"></span>';
            return `<li>${dot}<div><strong>${esc(a.name)}.</strong> <span>${esc(val(a.text, status))}</span></div></li>`;
        }).join('') + (unknown ? `<li class="tj-unseen"><span class="tj-ring tj-ring-none"></span><div><strong>? ? ?</strong> <span>${unknown === 1 ? 'One more' : unknown + ' more'} not yet witnessed.</span></div></li>` : '');
        return `
          <div class="tj-profile">
            ${pictureHTML(e)}
            <h2 class="tj-name">${esc(titleCase(e.name))}</h2>
            <div class="tj-type">${esc(e.type || '')}</div>
            ${st ? `<div class="tj-stamp">${esc(st)}</div>` : ''}
            <div class="tj-divider">${FLOURISH}</div>
            <p class="tj-about">${esc(e.about)}</p>
            ${abil ? `<h3 class="tj-sub">Attacks &amp; Abilities</h3><ul class="tj-abilities">${abil}</ul>` : ''}
            ${e.weakness ? `<h3 class="tj-sub">Worth Knowing</h3><p class="tj-about">${esc(e.weakness)}</p>` : ''}
            ${e.tom ? `<div class="tj-note"><span class="tj-note-by">Key notes:</span> ${esc(e.tom)}</div>` : ''}
          </div>`;
    }
    function abyssHTML(e) {
        return `
          <div class="tj-profile">
            ${pictureHTML(e)}
            <h2 class="tj-name">${esc(titleCase(e.name))}</h2>
            ${e.where ? `<div class="tj-type">${esc(e.where)}</div>` : ''}
            <div class="tj-divider">${FLOURISH}</div>
            <p class="tj-about">${esc(val(e.about, status))}</p>
            ${e.tom ? `<div class="tj-note"><span class="tj-note-by">Key notes:</span> ${esc(e.tom)}</div>` : ''}
          </div>`;
    }
    function lockedHTML() {
        return `
          <div class="tj-profile tj-locked-entry">
            <div class="tj-picture tj-picture-locked"><span>?</span></div>
            <h2 class="tj-name">? ? ?</h2>
            <div class="tj-divider">${FLOURISH}</div>
            <p class="tj-about">Not yet discovered.</p>
          </div>`;
    }

    function turn(dir) {
        if (root.classList.contains('hidden')) return;
        const list = sec().list(), next = selected[section] + dir;
        if (next < 0 || next >= list.length) return;
        selected[section] = next;
        playSfx('page-turn', .7);   // 21 Dec: Scarlett's page-turn sound
        render();
    }
    function cycleSection(dir) {
        if (root.classList.contains('hidden')) return;
        const i = SECTIONS.findIndex(s => s.id === section);
        section = SECTIONS[(i + dir + SECTIONS.length) % SECTIONS.length].id;
        playSfx('page-turn', .7);
        render();
    }
    function toggle(forceOpen) {
        const willOpen = forceOpen !== undefined ? forceOpen : root.classList.contains('hidden');
        if (willOpen) {
            render();
            playSfx('book-open', .8);   // 21 Dec: one cropped variation of Scarlett's book-open sound
            onOpen?.();
            root.classList.remove('hidden');
            root.setAttribute('aria-hidden', 'false');
        } else {
            if (!root.classList.contains('hidden')) playSfx('book-close', .8);
            root.classList.add('hidden');
            root.setAttribute('aria-hidden', 'true');
        }
    }

    // ---- NEW JOURNAL ENTRY / ENTRY UPDATED pop-ups ----
    // Small and brief. Held back while a fight is on screen (an attack being "witnessed" happens
    // mid-fight) and shown once the fight's over, so they never get in the way of dodging.
    const queue = [];
    let toastEl = null, showing = false;
    // V10.83: per Scarlett, a small scrap of Tom's paper in the corner with a quippy line, rather
    // than a big banner at the top. An entry can carry its own `quip`; otherwise one from these.
    const QUIPS_NEW = ["Noted. Reluctantly.", "Into the book it goes.", "Written down before I forget.", "Filed under 'alarming'.", "I've added a page. You're welcome.", "Another one for the book."];
    const QUIPS_UPD = ["Of course she can do that too.", "I'll add it to the list of things I didn't need to know.", "Underlined twice.", "Amending my notes. Again."];
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    function describe(key) {
        for (const S of SECTIONS) for (const e of S.list()) {
            if (e.key === key) return { name: e.name, where: S.label, quip: e.quip || pick(QUIPS_NEW) };
            for (const a of e.abilities || []) if (`atk:${e.id}:${a.id}` === key)
                return { name: e.name, where: 'new: ' + a.name, quip: pick(QUIPS_UPD), update: true, abilities: [a.name] };
        }
        return null;
    }
    function notify(key) {
        const d = describe(key);
        if (!d) return;
        // several abilities seen in one fight become one note per profile
        const same = d.update && queue.find(q => q.update && q.name === d.name);
        if (same) { same.abilities.push(...d.abilities); same.where = 'new: ' + same.abilities.join(', '); return; }
        queue.push(d);
        pump();
    }
    function pump() {
        if (showing || !queue.length) return;
        if (inFight?.()) { setTimeout(pump, 700); return; }
        const d = queue.shift();
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.className = 'tj-toast';
            toastEl.setAttribute('role', 'status');
            document.body.appendChild(toastEl);
        }
        toastEl.innerHTML = `<div class="tj-toast-name">${esc(titleCase(d.name))}</div><div class="tj-toast-where">${esc(d.where)}</div><div class="tj-toast-quip">${esc(d.quip)}</div><div class="tj-toast-by">~ Tom's Journal</div>`;
        toastEl.style.setProperty('--tilt', (Math.random() * 4 - 2).toFixed(1) + 'deg');
        showing = true;
        toastEl.classList.remove('tj-toast-out');
        void toastEl.offsetWidth;
        toastEl.classList.add('tj-toast-in');
        setTimeout(() => {
            toastEl.classList.replace('tj-toast-in', 'tj-toast-out');
            setTimeout(() => { showing = false; pump(); }, 450);
        }, 3800);
    }

    return { toggle, turn, cycleSection, notify, render, isOpen: () => !root.classList.contains('hidden') };
}

// 'DEVIL\'S FINGERS' -> "Devil's Fingers" (the data keeps the game's all-caps names; the book is handwritten)
const SMALL = new Set(['the', 'of', 'and', 'a']);
function titleCase(s) {
    return String(s || '').toLowerCase().replace(/(^|[\s(\-])([a-z][a-z']*)/g, (m, p, w, i) =>
        p + (i > 0 && p !== '-' && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)));
}
