/* Goodbye Goth - art that waits until it is needed.
   later('group', img, url) remembers a picture without downloading it; loadArt('group') then downloads that whole group, once.
   Before this, every picture named at the top of a file was downloaded on the title screen, whichever level was being played. */
const waiting = {};
export function later(group, img, url) { (waiting[group] = waiting[group] || []).push([img, url]); return img; }
export function loadArt(...groups) {
    for (const g of groups) {
        const list = waiting[g]; if (!list) continue;
        delete waiting[g];
        for (const [img, url] of list) img.src = url;
    }
}
