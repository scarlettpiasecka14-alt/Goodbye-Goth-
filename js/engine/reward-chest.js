/* Goodbye Goth V11.22 - the "chest opens, here are your rewards" pop-up, shared by anything that hands out loot.
   This is the same pop-up Patricia's chest shows at the end of Level 1 (same markup, same classes, same
   hover-to-read, TAKE ALL and CONTINUE buttons), pulled out so Sophia's reward basket can show it too.
   rewards: [{ id, img, name, desc, apply() }]  - listed in the order they appear, left to right.
   onDone is called once the player has taken everything and pressed CONTINUE. */
export function showRewardPopup({ kicker = 'THE CHEST OPENS', rewards, sfx, onDone }) {
    const taken = new Set();
    const ov = document.createElement('div');
    ov.id = 'pat-reward-overlay';   // V11.79: same id as Patricia's chest pop-up, so the basket gets the same bag styling ov.className = 'overlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10040;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);';
    const box = document.createElement('div');
    box.className = 'overlay-box center inventory-box';
    box.innerHTML = `<div class="inventory-kicker">${kicker}</div><h2 class="story-title">REWARDS</h2><div class="inventory-capacity">Take what you earned.</div><div class="inventory-slots gg-reward-slots"></div><div class="inv-panel-note gg-reward-note"></div><button type="button" class="primary gg-reward-done" disabled>CONTINUE</button>`;
    const grid = box.querySelector('.gg-reward-slots'), note = box.querySelector('.gg-reward-note'), done = box.querySelector('.gg-reward-done');
    grid.style.cssText = 'grid-template-columns:repeat(auto-fit,minmax(150px,210px)) !important;justify-content:center !important;';
    rewards.forEach(r => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'inventory-slot inventory-filled gg-reward';
        b.innerHTML = `<img src="${r.img}" alt="${r.name}" draggable="false" style="width:112px;height:112px;object-fit:contain;display:block;margin:0 auto"><span style="font-size:.95rem!important;max-width:100%">${r.name}</span>`;
        b.style.aspectRatio = 'auto'; b.style.padding = '14px 8px'; b.style.cursor = 'default';
        b.addEventListener('mouseenter', () => { note.textContent = r.desc; });
        b.addEventListener('click', () => {   // V11.79: clicking an item does nothing now (Scarlett: only TAKE ALL takes things, hovering just reads); TAKE ALL clicks each with a real flag
            if (!b.dataset.takeAll || taken.has(r.id)) return;
            taken.add(r.id); r.apply?.(); sfx?.('pickup', 1);
            b.style.opacity = '.45'; b.querySelector('span').textContent = r.name + ' ✓'; note.textContent = r.desc;
            if (taken.size === rewards.length) done.disabled = false;
        });
        grid.appendChild(b);
    });
    const takeAll = document.createElement('button');
    takeAll.type = 'button'; takeAll.textContent = 'TAKE ALL'; takeAll.className = 'inventory-close-button';
    takeAll.addEventListener('click', () => { grid.querySelectorAll('.gg-reward').forEach(b => { b.dataset.takeAll = '1'; b.click(); }); });
    box.insertBefore(takeAll, done);
    done.addEventListener('click', () => { ov.remove(); onDone?.(); });
    ov.appendChild(box); document.body.appendChild(ov);
    note.textContent = rewards[0]?.desc || '';   // the first reward's text is already showing, so there is never an empty box
}
