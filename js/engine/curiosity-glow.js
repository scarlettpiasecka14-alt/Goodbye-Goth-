/* Goodbye Goth V11.78 - the purple glow and hum of things Olly can look at.
   Scarlett (21 Dec): nothing should shout "INSPECT" as Olly walks up. Instead, anything worth touching that is NOT obviously
   touchable (curiosities, clues, the jukebox, the bat...) glows with drifting purple sparks, hums more loudly the closer Olly
   stands, and only shows the INSPECT label while the mouse is hovering over it.
   Everything is drawn by code and the hum is synthesised, so no art or sound files are needed.
     drawCuriosityGlow(ctx, x, y, r, t, ollyDistance)  - draw the glow + sparks around a thing, and tell the hum how close Olly is
     flushCuriosityHum()                               - call once per frame AFTER all the glows: sets the hum's volume (0 if nothing is near) */
import { getVolumes } from '../audio.js?v=11840';

const HUM_RANGE = 260;   // Olly starts to hear the hum this far away (map px); it is loudest right beside the thing
let nearest = Infinity, ac = null, humGain = null, lastFlush = 0;
// if the map stops drawing (a fight, a pop-up, another screen) the hum must stop too
setInterval(() => { if (humGain && performance.now() - lastFlush > 300) humGain.gain.setTargetAtTime(0, ac.currentTime, .1); }, 250);

export function drawCuriosityGlow(ctx, px, py, r, t, ollyDistance, gold = false) {   // gold = warm gold sparks (the perched bat) instead of purple
    if (ollyDistance < nearest) nearest = ollyDistance;
    const calm = !!(window.ggPrefs && window.ggPrefs.calm);   // "Reduce flashing & pulsing" keeps it steady
    const breathe = calm ? .85 : .8 + .2 * Math.sin(t * 2.2 + px * .013);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(px, py, 2, px, py, r * 1.5);
    if (gold) { g.addColorStop(0, `rgba(255,214,110,${.5 * breathe})`); g.addColorStop(.5, `rgba(255,180,70,${.22 * breathe})`); g.addColorStop(1, 'rgba(255,160,40,0)'); }
    else { g.addColorStop(0, `rgba(190,110,255,${.62 * breathe})`); g.addColorStop(.5, `rgba(150,70,235,${.28 * breathe})`); g.addColorStop(1, 'rgba(120,40,210,0)'); }
    ctx.fillStyle = g; ctx.fillRect(px - r * 1.5, py - r * 1.5, r * 3, r * 3);
    // sparks: small purple motes that rise and fade, each on its own cycle
    const n = calm ? 5 : 9;
    for (let i = 0; i < n; i++) {
        const u = (t * (calm ? .18 : .32) + i / n + (px * .0037)) % 1;
        const sx = px + Math.sin(i * 2.39 + px) * r * (.35 + .5 * u), sy = py + r * .4 - u * r * 1.5;
        ctx.globalAlpha = Math.sin(Math.PI * u) * .95;
        ctx.fillStyle = gold ? (i % 3 ? '#ffd76a' : '#fff6cf') : (i % 3 ? '#d9a6ff' : '#fff0ff');
        ctx.beginPath(); ctx.arc(sx, sy, 1.2 + (i % 3) * .7, 0, Math.PI * 2); ctx.fill();
    }
    // V11.78: every few seconds a little GOLD shimmer pops on the thing (like the perched bat in Level 1), so the eye is drawn to it.
    // Each thing has its own timing (from its position), so they never all twinkle at once. Calm mode skips it.
    if (!calm) {
        const period = 3.4 + (Math.abs(px * 7 + py * 3) % 20) / 10, u = ((t + (px * .013 + py * .007)) % period) / period;
        if (u < .2) {
            const k = Math.sin(Math.PI * u / .2), n = Math.floor((t + px) / period), cx = px + Math.sin(n * 2.7 + px) * r * .45, cy = py + Math.cos(n * 1.9 + py) * r * .35 - r * .15, sz = (6 + r * .18) * k;
            ctx.globalAlpha = k; ctx.fillStyle = '#ffe27a';
            ctx.beginPath(); ctx.moveTo(cx, cy - sz); ctx.lineTo(cx + sz * .22, cy - sz * .22); ctx.lineTo(cx + sz, cy); ctx.lineTo(cx + sz * .22, cy + sz * .22);
            ctx.lineTo(cx, cy + sz); ctx.lineTo(cx - sz * .22, cy + sz * .22); ctx.lineTo(cx - sz, cy); ctx.lineTo(cx - sz * .22, cy - sz * .22); ctx.closePath(); ctx.fill();
            const gg = ctx.createRadialGradient(cx, cy, 0, cx, cy, sz * 1.6); gg.addColorStop(0, 'rgba(255,226,122,.55)'); gg.addColorStop(1, 'rgba(255,226,122,0)');
            ctx.fillStyle = gg; ctx.fillRect(cx - sz * 1.6, cy - sz * 1.6, sz * 3.2, sz * 3.2);
        }
    }
    ctx.restore();
}

export function flushCuriosityHum() {
    const level = Math.max(0, Math.min(1, 1 - nearest / HUM_RANGE));
    nearest = Infinity; lastFlush = performance.now();
    try {
        if (!humGain) {
            if (level <= 0) return;   // nothing to hum yet: do not even create the audio
            ac = new (window.AudioContext || window.webkitAudioContext)();
            humGain = ac.createGain(); humGain.gain.value = 0; humGain.connect(ac.destination);
            [[98, 'sine', 1], [147.3, 'sine', .55], [196.8, 'triangle', .25]].forEach(([f, type, k]) => {   // a low, slightly wobbly chord
                const o = ac.createOscillator(), og = ac.createGain(); o.type = type; o.frequency.value = f; og.gain.value = k;
                const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .35 + k * .2; lg.gain.value = f * .006; lfo.connect(lg); lg.connect(o.frequency); lfo.start();
                o.connect(og); og.connect(humGain); o.start();
            });
        }
        if (ac.state === 'suspended' && level > 0) ac.resume();
        const v = getVolumes(), vol = (v.master ?? 1) * (v.sfx ?? .8) * .06;
        humGain.gain.setTargetAtTime(level * level * vol, ac.currentTime, .12);
    } catch (e) { /* no audio available: the glow still works */ }
}
