/* Goodbye Goth - Level 4 boss PREVIEW (stand-in until her fight is built).
   Plays Scarlett's two finished animations, her walk then her dance, in the corrupted arena. One button: BACK (to her card). */
export function showBossPreview(cfg, onDone) {
    const wrap = document.createElement('div');
    wrap.id = 'l4-boss-preview';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10020;background:#0a0610;display:flex;align-items:center;justify-content:center;';
    const cv = document.createElement('canvas'); cv.width = 1440; cv.height = 810; cv.style.cssText = 'width:100%;height:100%;object-fit:contain;';
    const back = document.createElement('button'); back.type = 'button'; back.className = 'primary'; back.textContent = 'BACK';
    back.style.cssText = 'position:absolute;bottom:22px;left:50%;transform:translateX(-50%);';
    wrap.append(cv, back); document.body.appendChild(wrap); back.focus();
    const c = cv.getContext('2d'), bg = Object.assign(new Image(), { src: cfg.backdrop });
    const clips = cfg.clips.map(d => ({ ...d, img: Object.assign(new Image(), { src: d.src }) }));
    let raf = 0, t0 = 0, n = 0, x = 260;
    const loop = ts => {
        raf = requestAnimationFrame(loop);
        c.fillStyle = '#150a1c'; c.fillRect(0, 0, 1440, 810);
        if (bg.complete && bg.naturalWidth) c.drawImage(bg, 0, 0, 1440, 810);
        const clip = clips[n];
        if (!clip.img.complete || !clip.img.naturalWidth) { t0 = 0; c.fillStyle = '#f5dce7'; c.font = 'italic 26px Georgia, serif'; c.textAlign = 'center'; c.fillText('Loading...', 720, 405); return; }
        if (!t0) t0 = ts;
        const f = Math.floor((ts - t0) / 1000 * clip.fps);
        if (f >= clip.n) { n = (n + 1) % clips.length; t0 = 0; if (clips[n].moves) x = 260; return; }
        const px = clip.moves ? x + f / clip.n * 460 : 720;
        c.fillStyle = 'rgba(10,2,14,.35)'; c.beginPath(); c.ellipse(px, 700, 120, 20, 0, 0, 7); c.fill();
        c.drawImage(clip.img, (f % clip.cols) * clip.w, Math.floor(f / clip.cols) * clip.h, clip.w, clip.h, px - clip.w / 2, 705 - clip.h, clip.w, clip.h);
    };
    raf = requestAnimationFrame(loop);
    back.addEventListener('click', () => { cancelAnimationFrame(raf); wrap.remove(); onDone(); }, { once: true });
}
