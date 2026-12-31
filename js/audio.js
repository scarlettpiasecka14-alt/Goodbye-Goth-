/* Goodbye Goth - tiny audio system (sound effects + music).
   Sounds live in assets/audio/sfx/<name>.mp3. Music lives in assets/audio/music/map.mp3 (map + story) and
   assets/audio/music/FightMusic1.mp3 and FightMusic2.mp3 (fights). A missing file is simply silent, so nothing breaks while files are still being added.
   Volumes are saved in the browser (a settings screen can use setVolume later). */
const VOL_KEY = 'goodbyeGothVolume_v1';
const vol = { master: 1, music: 0.35, sfx: 0.8 };   // V9.82: sound is ON by default now; turn it off in Settings if you want
try { Object.assign(vol, JSON.parse(localStorage.getItem(VOL_KEY) || '{}')); } catch (e) {}

/* Sound effects use the Web Audio API: each file is downloaded + decoded once, then plays with almost no delay
   (the old <audio> clones lagged behind the punch). Until a file has finished decoding, the old method is the fallback. */
let ctx = null, sfxGain = null;
const buffers = {}, loading = {}, raw = {};   // raw = the downloaded file bytes, kept so every sound can be decoded again if the sound engine has to be rebuilt
// Long loops are streamed like music (decoding a 10-minute file into memory would be ~225MB). name -> file in assets/audio/sfx/
const STREAM = { ambience: 'Ambiance' };
function getCtx() {
    if (ctx) return ctx;
    try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC(); sfxGain = ctx.createGain(); sfxGain.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
}
// V9.31: Safari can leave the audio engine "suspended" (or "interrupted") until a click / key press; wake it on every gesture so fight sounds and voice lines always play.
function unlockAudio() { if (held) return; const c = getCtx(); if (c && c.state !== 'running') c.resume().catch(() => {}); }
['pointerdown', 'mousedown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlockAudio, true));
let held = false;   // V9.26: true while the game is paused from Settings
function wake() { if (!held && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }
// V9.41: after switching browser tabs Safari can leave the sound engine 'suspended' / 'interrupted' for good (music kept playing, sound effects and voice lines died). Wake it when the tab comes back, and rebuild it if it will not wake.
function reviveAudio() {
    if (held || !ctx) return;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    setTimeout(() => {
        if (held || !ctx || ctx.state === 'running' || document.hidden) return;
        try { ctx.close(); } catch (e) {}
        ctx = null; sfxGain = null; getCtx();
        if (ctx) ctx.resume().catch(() => {});
    }, 500);
}
// V9.80: coming back to the tab after a while, Safari can report the sound engine as 'running' while it makes no sound at all. So after more than a couple of seconds away we always build a fresh engine and decode every sound into it again from the saved bytes.
let hiddenAt = 0;
function rebuildAudio() {
    if (held) return;
    try { if (ctx) ctx.close(); } catch (e) {}
    ctx = null; sfxGain = null;
    const c = getCtx(); if (!c) return;
    c.resume().catch(() => {});
    for (const n of Object.keys(raw)) {
        delete buffers[n];
        try { c.decodeAudioData(raw[n].slice(0), b => { buffers[n] = b; }, () => {}); } catch (e) {}
    }
}
document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = performance.now(); return; }
    if (hiddenAt && performance.now() - hiddenAt > 2000) rebuildAudio(); else reviveAudio();
    hiddenAt = 0;
});
window.addEventListener('focus', reviveAudio);
window.addEventListener('pageshow', reviveAudio);
let heldLoops = [];
export function setAudioHeld(on) {
    held = !!on;
    // V9.46: Settings also pauses plain <audio> sound loops (her dragging chain). The MUSIC deliberately keeps playing while Settings is open.
    if (on) { heldLoops = []; for (const n of Object.keys(loops)) { const f = loops[n].fb; if (f && !f.paused) { heldLoops.push(f); f.pause(); } } }
    else { heldLoops.forEach(f => f.play().catch(() => {})); heldLoops = []; }
    if (!ctx) return;
    if (on) { if (ctx.state === 'running') ctx.suspend().catch(() => {}); } else ctx.resume().catch(() => {});
}
function loadBuffer(name, tries = 0) {
    if (STREAM[name] || buffers[name] || loading[name]) return;
    const c = getCtx(); if (!c) return;
    // V9.46: a sound that failed to download/decode used to be marked "loading" for ever, so it stayed silent for the whole session. Now it retries.
    loading[name] = fetch(`assets/audio/sfx/${name}.mp3?v=12220`)
        .then(r => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); })
        .then(ab => { raw[name] = ab.slice(0); return new Promise((res, rej) => c.decodeAudioData(ab, res, rej)); })
        .then(buf => { buffers[name] = buf; })
        .catch(() => { delete loading[name]; if (tries < 15) setTimeout(() => loadBuffer(name, tries + 1), Math.min(6000, 800 * (tries + 1))); });
}
/* 22 Dec: SOUND BALANCE. Every sound file was recorded at a different loudness, so a few were far quieter or louder than their neighbours (Olly's ordinary "ouch" was 12 dB quieter than his heavy one; Sophia's loudest line was 5 dB
   louder than Patricia's). SFX_TRIM_DB nudges individual files up (+) or down (-) by that many decibels, measured from the actual files (loudest 50 ms of each, and the peak so nothing clips).
   +6 dB = twice as loud to the sound engine, -6 dB = half. A file that is not listed is untouched. NOT changed on purpose: tutorial, olly-heavy-attack, olly-thud, fight-shout and pickup (the heavy-attack tutorial sounds Scarlett approved). */
const SFX_TRIM_DB = {
    'olly-hurt': 10, 'click': 6, 'round-ok': 9, 'quiz-win': 8, 'minigame-win': 6, 'wrong-buzz': 6, 'Drinking_potion': 7, 'breath-recovery': 12, 'zombie-death': 14, 'backpack-open': 5,
    'punch-2': -4.5,
    'sophia-ugh-whatever': -6, 'sophia-oops-behind-you-again-haha': -5.5, 'sophia-ouch-that-hurt': -5, 'sophia-this-is-going-to-be-fun': -3.5, 'sophia-youll-pay-for-that': -3,
    'patricia-pay-for-that': 4, 'princess-q-right-1': 3, 'princess-q-right-2': -3, 'princess-q-wrong-1': 3, 'princess-q-wrong-3': 4
};
const trimOf = name => { const d = SFX_TRIM_DB[name]; return d ? Math.pow(10, d / 20) : 1; };
const fallbackCache = {};
// Returns the <audio> element it tried to play (or null on failure), plus the play() promise,
// so a caller that needs to know whether it actually started (playVoiceLine) can wait for it.
function fallbackPlay(name, v) {
    try {
        if (!fallbackCache[name]) { fallbackCache[name] = new Audio(`assets/audio/sfx/${name}.mp3?v=12220`); fallbackCache[name].preload = 'auto'; }
        const a = fallbackCache[name].cloneNode(); a.volume = Math.min(1, v * trimOf(name));
        const p = a.play();
        (p && p.catch ? p : Promise.resolve()).catch(() => {});
        return { el: a, promise: p && p.then ? p : Promise.resolve() };
    } catch (e) { return { el: null, promise: Promise.reject(e) }; }
}
// V10.76: maxMs (optional) cuts the sound off that many milliseconds in, with a quick fade so it doesn't click.
export function playSfx(name, gain = 1, rate = 1, maxMs = 0) {
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const c = getCtx();
    // V9.34: if Safari has left the audio engine suspended, play the plain <audio> way instead of queueing silently.
    if (c && buffers[name] && (c.state === 'running' || held)) {
        wake();
        const src = c.createBufferSource(), g = c.createGain();
        src.buffer = buffers[name]; src.playbackRate.value = rate; g.gain.value = v * trimOf(name);
        src.connect(g); g.connect(sfxGain); src.start(0);
        if (maxMs > 0) { const end = c.currentTime + maxMs / 1000; g.gain.setValueAtTime(v * trimOf(name), end - .25); g.gain.linearRampToValueAtTime(0, end); src.stop(end); }
    } else {
        if (c && c.state !== 'running') wake(); loadBuffer(name);
        const fb = fallbackPlay(name, v);
        if (maxMs > 0 && fb.el) setTimeout(() => { try { fb.el.pause(); } catch (e) {} }, maxMs);
    }
}
// V9.81: Patricia's spoken lines share one exclusive "voice channel" - starting a new
// line always stops whatever she was still saying, so a duration guess that runs long
// can never overlap the next line (reported as "her lines overlap" during the fight intro).
let voiceSrc = null;
// V9.85: a line started this early (the disclaimer's reading starts the instant that screen
// renders, before the player has clicked anything at all, ever) hits browsers' autoplay block
// dead-on - NOT just the AudioContext (wake() can't resume what no gesture has unlocked yet),
// the plain <audio> fallback too (NotAllowedError: "the user didn't interact with the document
// first"). playMusic already has a retry-on-first-gesture (wantMusic/unlock below) - which is
// why the jazz bed always eventually comes through - but nothing retried the voice line, so it
// just silently never played. wantVoice gives it the same second chance.
// V9.86: that fallback <audio> was never tracked anywhere once it started, so when the
// unlock()-retry's web-audio attempt fired a moment later it had nothing to stop - the fallback
// kept talking while a second, full-quality copy started on top of it (reported as "it played
// twice overlapping"). voiceFallback + voiceToken fix that: every playVoiceLine (and
// stopVoiceLine) first stops BOTH possible players and bumps the token so a late-arriving
// fallback promise from an earlier, now-superseded attempt can tell it's stale and bail out.
let voiceFallback = null, wantVoice = null, voiceToken = 0;
// onEnded (optional) fires once, the moment the line genuinely finishes playing on its own -
// never when it's cut short by stopVoiceLine() or superseded by a newer playVoiceLine() call.
// Used to gate "you can't click past the disclaimer until the voice-over is done".
export function playVoiceLine(name, gain = 1, onEnded) {
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    stopVoiceLine();
    if (v <= 0) return;
    const myToken = voiceToken;
    const c = getCtx();
    if (c && buffers[name] && (c.state === 'running' || held)) {
        wake();
        const src = c.createBufferSource(), g = c.createGain();
        src.buffer = buffers[name]; g.gain.value = v * trimOf(name);
        src.connect(g); g.connect(sfxGain); src.start(0);
        voiceSrc = src;
        src.onended = () => { if (voiceSrc === src) voiceSrc = null; if (myToken === voiceToken) onEnded?.(); };
    } else {
        wantVoice = { name, gain, onEnded };   // couldn't confirm it actually started - the next gesture gets one retry
        if (c && c.state !== 'running') wake();
        loadBuffer(name);
        const { el, promise } = fallbackPlay(name, v);
        voiceFallback = el;   // V11.92: remember it the moment it starts (not once the browser confirms), so a second click/retry can stop it instead of layering a second copy over it
        promise.then(() => {
            if (myToken !== voiceToken || !el) return;   // a later play/stop already moved on - don't let this stale attempt do anything
            wantVoice = null;   // actually confirmed playing for real - no retry needed
            voiceFallback = el;
            el.onended = () => { if (voiceFallback === el) voiceFallback = null; if (myToken === voiceToken) onEnded?.(); };
        }).catch(() => {});   // still blocked - wantVoice stays set for the unlock() retry
    }
}
// V9.84: lets a screen that started a voice line (the disclaimer's reading) cut it off
// cleanly if the person clicks through before it finishes, instead of it talking over
// whatever comes next. V9.86: also stops the fallback <audio> path and bumps voiceToken so
// a late-confirming fallback promise (see playVoiceLine) can't resurrect what we just stopped.
export function stopVoiceLine() {
    voiceToken++;
    if (voiceSrc) { try { voiceSrc.stop(); } catch (e) {} voiceSrc = null; }
    if (voiceFallback) { try { voiceFallback.pause(); voiceFallback.currentTime = 0; } catch (e) {} voiceFallback = null; }
    wantVoice = null;
}
// V9.81: a tiny synthesized "magic" cue for Patricia's purple orb - there's no recorded
// SFX for it, and a generic impact sound wasn't reading as "watch out, something's coming".
// A quick rising zap on the charge-up, then a brighter descending one on launch.
export function playMagicZap(kind = 'launch', gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator(), g = c.createGain();
    const filt = c.createBiquadFilter(); filt.type = 'bandpass'; filt.Q.value = 6;
    osc.type = 'sawtooth';
    if (kind === 'charge') {
        osc.frequency.setValueAtTime(260, t0); osc.frequency.exponentialRampToValueAtTime(900, t0 + .5);
        filt.frequency.setValueAtTime(400, t0); filt.frequency.exponentialRampToValueAtTime(2200, t0 + .5);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * .22, t0 + .08); g.gain.linearRampToValueAtTime(v * .3, t0 + .5); g.gain.linearRampToValueAtTime(0, t0 + .55);
        osc.connect(filt); filt.connect(g); g.connect(sfxGain); osc.start(t0); osc.stop(t0 + .56);
    } else {
        osc.frequency.setValueAtTime(1500, t0); osc.frequency.exponentialRampToValueAtTime(260, t0 + .3);
        filt.frequency.setValueAtTime(2600, t0); filt.frequency.exponentialRampToValueAtTime(500, t0 + .3);
        g.gain.setValueAtTime(v * .38, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .32);
        osc.connect(filt); filt.connect(g); g.connect(sfxGain); osc.start(t0); osc.stop(t0 + .33);
    }
}
// V10.62: per Scarlett - "I'm not a fan of the sound effect; let's find a different one" (the
// umbrella spray's launch sound). Replaced the harsh sawtooth zap (playMagicZap 'launch') with a
// softer filtered-noise hiss/whoosh that reads more like a magical spray than an electric shock.
// A short burst of pink noise with a resonant bandpass sweep — sounds like pressurised air or a
// magical gust, matching the visual of a purple stream shooting out.
export function playSprayHiss(gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime, dur = .45;
    // noise source for the hiss body
    const buf = c.createBuffer(1, Math.round(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = c.createBufferSource(); noise.buffer = buf;
    // bandpass sweep: starts high (breathy attack), sweeps down (body of the spray)
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
    bp.frequency.setValueAtTime(3200, t0); bp.frequency.exponentialRampToValueAtTime(800, t0 + dur);
    // gentle volume envelope: quick attack, sustain, fade
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(v * .28, t0 + .04);
    g.gain.setValueAtTime(v * .28, t0 + .12);
    g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    noise.connect(bp); bp.connect(g); g.connect(sfxGain);
    noise.start(t0); noise.stop(t0 + dur);
    // a soft tonal shimmer underneath — a quiet sine that gives the hiss a "magical" quality
    const osc = c.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(660, t0); osc.frequency.exponentialRampToValueAtTime(330, t0 + dur * .7);
    const og = c.createGain();
    og.gain.setValueAtTime(v * .06, t0); og.gain.exponentialRampToValueAtTime(.001, t0 + dur * .8);
    osc.connect(og); og.connect(sfxGain); osc.start(t0); osc.stop(t0 + dur);
}
// V9.81: Patricia's yellow lightning slam was reusing the Chain Goth's rattly "chain-impact-spin"
// sound, which read as an odd/out-of-place noise with no chain anywhere on screen. This is a
// synthesized crack-of-thunder instead: a short noise burst plus a low rumbling tail.
export function playThunder(gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime;
    // crack: short filtered noise burst
    const dur = .18, buf = c.createBuffer(1, Math.round(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const noise = c.createBufferSource(); noise.buffer = buf;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const ng = c.createGain(); ng.gain.setValueAtTime(v * .7, t0); ng.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    noise.connect(hp); hp.connect(ng); ng.connect(sfxGain); noise.start(t0); noise.stop(t0 + dur);
    // rumble: low sine tail
    const osc = c.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t0 + .03); osc.frequency.exponentialRampToValueAtTime(42, t0 + .6);
    const og = c.createGain(); og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(v * .55, t0 + .05); og.gain.exponentialRampToValueAtTime(.001, t0 + .65);
    osc.connect(og); og.connect(sfxGain); osc.start(t0 + .02); osc.stop(t0 + .66);
}
// Find the Princess (Level 2), 21 Dec: the mushroom sounds are made in code, so there are no files to send.
// Deliberately NOT voice-like (Olly's jump/land clips have a "huh" in them). They repeat a lot across 12 rounds,
// so both are quiet and each play is nudged a little in pitch so it never sounds like the same clip twice.
// playMushroomShuffle: a soft earthy rustle/slide (filtered brown noise whose tone drifts upward), ~0.4 s max, shorter when the swap is quick.
export function playMushroomShuffle(swapSeconds = .4, gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime, dur = Math.max(.18, Math.min(.4, swapSeconds * .9));
    const pitch = .85 + Math.random() * .3;   // +/- 15% so no two shuffles match
    const buf = c.createBuffer(1, Math.round(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + (Math.random() * 2 - 1) * .08) / 1.02; d[i] = last * 6; }   // brown noise = dull, earthy rumble
    const noise = c.createBufferSource(); noise.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .9;
    bp.frequency.setValueAtTime(380 * pitch, t0); bp.frequency.exponentialRampToValueAtTime(900 * pitch, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * .2, t0 + dur * .3); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    noise.connect(bp); bp.connect(g); g.connect(sfxGain); noise.start(t0); noise.stop(t0 + dur + .01);
}
// playMushroomHop: 'up' = a soft rubbery boing as she leaps (~0.3 s); 'land' = a short low thump as she drops under the new mushroom (~0.15 s).
export function playMushroomHop(kind = 'up', gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime, pitch = .92 + Math.random() * .16;
    const osc = c.createOscillator(); osc.type = 'sine';
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const g = c.createGain();
    if (kind === 'up') {
        osc.frequency.setValueAtTime(170 * pitch, t0); osc.frequency.exponentialRampToValueAtTime(380 * pitch, t0 + .14); osc.frequency.exponentialRampToValueAtTime(240 * pitch, t0 + .3);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * .22, t0 + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + .3);
        osc.start(t0); osc.stop(t0 + .31);
    } else {
        osc.frequency.setValueAtTime(150 * pitch, t0); osc.frequency.exponentialRampToValueAtTime(60 * pitch, t0 + .15);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * .3, t0 + .01); g.gain.exponentialRampToValueAtTime(.001, t0 + .16);
        osc.start(t0); osc.stop(t0 + .17);
    }
    osc.connect(lp); lp.connect(g); g.connect(sfxGain);
}
// 22 Dec: Sophia's vanish / appear / storm sounds made in code (no files to send). Sophia's fight code uses a real
// assets/audio/sfx/sophia-vanish.mp3 (etc.) instead the moment one exists. All three are soft, sparkly and airy, nothing voice-like.
// 'vanish' ~1 s: a soft airy whoosh sweeping upward, with three tiny falling chimes.
// 'appear' ~1 s: a soft puff of air, then one bright sparkle chime that rings out.
// 'storm' ~2 s: a swirl that rises in pitch and volume, light fizz on top, a shimmer of chimes at the peak.
export function playSophiaMagic(kind = 'appear', gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime;
    const noiseBuf = (dur) => { const b = c.createBuffer(1, Math.round(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
    const chime = (at, freq, len, level) => {   // a tiny bell: a sine plus a quieter octave-and-a-bit partial, fast attack, long soft fade
        for (const [m, lv] of [[1, 1], [2.76, .25]]) {
            const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq * m;
            const g = c.createGain(); g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(v * level * lv, t0 + at + .008); g.gain.exponentialRampToValueAtTime(.001, t0 + at + len);
            o.connect(g); g.connect(sfxGain); o.start(t0 + at); o.stop(t0 + at + len + .02);
        }
    };
    const air = (dur, f0, f1, q, peak, attack, tail) => {   // a band of airy noise whose tone sweeps from f0 to f1
        const n = c.createBufferSource(); n.buffer = noiseBuf(dur);
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
        bp.frequency.setValueAtTime(f0, t0); bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
        const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * peak, t0 + attack); g.gain.setValueAtTime(v * peak, t0 + dur - tail); g.gain.linearRampToValueAtTime(0, t0 + dur);
        n.connect(bp); bp.connect(g); g.connect(sfxGain); n.start(t0); n.stop(t0 + dur);
    };
    if (kind === 'vanish') {
        air(1, 500, 3800, 2, .2, .25, .55);
        [2637, 2093, 1568].forEach((f, i) => chime(.2 + i * .17, f, .45, .07));   // E7, C7, G6: falling
    } else if (kind === 'storm') {
        air(2, 300, 3200, 1.6, .24, 1.5, .35);   // swirl rises in tone and volume
        air(2, 5200, 7000, 5, .06, .8, .4);       // light fizz on top
        const o = c.createOscillator(); o.type = 'triangle';   // a faint rising hum under the swirl
        o.frequency.setValueAtTime(220, t0); o.frequency.exponentialRampToValueAtTime(880, t0 + 1.8);
        const og = c.createGain(); og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(v * .05, t0 + 1.4); og.gain.linearRampToValueAtTime(0, t0 + 2);
        o.connect(og); og.connect(sfxGain); o.start(t0); o.stop(t0 + 2.01);
        [1568, 2093, 2637, 3136, 2637, 3520].forEach((f, i) => chime(1.1 + i * .13, f, .5, .05 + i * .006));
    } else {   // 'appear'
        air(.35, 900, 400, 1, .2, .03, .25);   // soft puff
        chime(.12, 3136, .85, .12);              // one sparkle chime (G7)
        chime(.12, 4186, .5, .03);
    }
}
// ---- V11.84: sounds made in code (Scarlett, 22 Dec: Level 1 sound pass). Each one gives way to a real MP3 later if you want: just swap the call for playSfx('file-name').
let softNoise = null;   // one shared second of white noise, made once and reused by every sound below
function noiseBuf(c) {
    if (!softNoise || softNoise.sampleRate !== c.sampleRate) { softNoise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = softNoise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return softNoise;
}
// A tiny bell note: a sine plus a quieter higher partial, quick attack, soft fade. `t0` is when the note starts (audio-clock seconds).
function bell(c, v, t0, freq, len, level, partial = 2.76) {
    for (const [m, lv] of [[1, 1], [partial, .22]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq * m;
        const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * level * lv, t0 + .006); g.gain.exponentialRampToValueAtTime(.0008, t0 + len);
        o.connect(g); g.connect(sfxGain); o.start(t0); o.stop(t0 + len + .02);
    }
}
function sfxReady(gain) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return null;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    return v > 0 ? { c, v, t0: c.currentTime } : null;
}
// Key drop (every level): a gentle harp glissando, five plucked notes climbing a pentatonic scale, then one long shimmering top note. About 2.4 s.
export function playKeyChime(gain = 1) {
    const r = sfxReady(gain); if (!r) return;
    const { c, v, t0 } = r;
    [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => bell(c, v, t0 + i * .13, f, 1.5, .16, 2));   // C6 E6 G6 C7 E7, one every 0.13 s
    bell(c, v, t0 + .75, 3136, 1.6, .09, 2);   // G7 hangs on top
    bell(c, v, t0 + .75, 1568, 1.6, .07, 2);
}
// Cemetery Bat, INSPECT: V11.92 a soft glimmer instead of the two-note chime (which sounded like a phone call): a quick
// shower of six very quiet, very high, short sparkles at scattered pitches, so it reads as magic dust and not a ringtone. About 0.5 s.
export function playBatChime(gain = 1) {
    const r = sfxReady(gain); if (!r) return;
    const { c, v, t0 } = r;
    [3520, 4186, 3136, 4699, 3951, 5274].forEach((f, i) => bell(c, v, t0 + i * .055 + Math.random() * .02, f, .28, .06 - i * .006, 2));
}
// Cemetery Bat, one wing flap: a very soft, short puff of filtered air (called once per flap while he flies).
export function playBatFlap(gain = 1) {
    const r = sfxReady(gain); if (!r) return;
    const { c, v, t0 } = r;
    const n = c.createBufferSource(); n.buffer = noiseBuf(c); n.playbackRate.value = .9 + Math.random() * .2;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(900, t0); bp.frequency.exponentialRampToValueAtTime(380, t0 + .12);   // the puff drops in tone as the wing comes down
    const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * .16, t0 + .025); g.gain.exponentialRampToValueAtTime(.001, t0 + .14);
    n.connect(bp); bp.connect(g); g.connect(sfxGain); n.start(t0, Math.random() * .5); n.stop(t0 + .15);
}
// Cemetery Bat, one sparkle of shimmer (called every so often while he flies): a very quiet high bell at a random pentatonic pitch.
export function playBatShimmer(gain = 1) {
    const r = sfxReady(gain); if (!r) return;
    const { c, v, t0 } = r;
    bell(c, v, t0, [2093, 2349, 2637, 3136, 3520][Math.floor(Math.random() * 5)], .5, .05, 2);
}
// Chain Goth's chain hitting the floor: a deep thud (a sine that drops in pitch), a burst of low rumble, and a short metal clank on top. About 0.5 s.
export function playChainThud(gain = 1) {
    const r = sfxReady(gain); if (!r) return;
    const { c, v, t0 } = r;
    const o = c.createOscillator(), og = c.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(38, t0 + .3);
    og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(v * .9, t0 + .01); og.gain.exponentialRampToValueAtTime(.001, t0 + .42);
    o.connect(og); og.connect(sfxGain); o.start(t0); o.stop(t0 + .45);
    const n = c.createBufferSource(); n.buffer = noiseBuf(c);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480;
    const ng = c.createGain(); ng.gain.setValueAtTime(v * .55, t0); ng.gain.exponentialRampToValueAtTime(.001, t0 + .2);
    n.connect(lp); lp.connect(ng); ng.connect(sfxGain); n.start(t0); n.stop(t0 + .22);
    [[430, .5], [1180, .3]].forEach(([f, lv]) => {   // the clank: two quick, slightly out-of-tune metal tones
        const k = c.createOscillator(), kg = c.createGain(); k.type = 'triangle'; k.frequency.value = f;
        kg.gain.setValueAtTime(v * .22 * lv, t0); kg.gain.exponentialRampToValueAtTime(.001, t0 + .16);
        k.connect(kg); kg.connect(sfxGain); k.start(t0); k.stop(t0 + .18);
    });
}
// V11.84: the "you got the bow" reward sound, made in code (about 2.8 s): a soft choir-like "ahhh" (a major chord of gently wobbling tones
// squeezed through a vowel-shaped filter, swelling up then fading) plus a little run of bright sparkle chimes on top. A real recording can replace it later.
export function playRewardChime(gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime + .02, dur = 2.8;
    const vowel = [[800, 1], [1150, .5], [2900, .12]];   // 'ah' formants: where the voice-like colour sits
    [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => {   // C major spread over two octaves
        for (const det of [-6, 6]) {
            const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
            const lfo = c.createOscillator(); lfo.frequency.value = 5 + i * .4; const lg = c.createGain(); lg.gain.value = 4; lfo.connect(lg); lg.connect(o.detune);   // gentle vibrato
            const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * .035, t0 + .9); g.gain.setValueAtTime(v * .035, t0 + 1.6); g.gain.linearRampToValueAtTime(0, t0 + dur);
            for (const [fc, lv] of vowel) { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fc; bp.Q.value = 6; const bg = c.createGain(); bg.gain.value = lv; o.connect(bp); bp.connect(bg); bg.connect(g); }
            g.connect(sfxGain); o.start(t0); lfo.start(t0); o.stop(t0 + dur + .05); lfo.stop(t0 + dur + .05);
        }
    });
    [1046.5, 1318.5, 1568, 2093, 2637, 3136].forEach((f, i) => {   // sparkles climbing up the scale
        const at = .5 + i * .22;
        for (const [m, lv] of [[1, 1], [2.76, .2]]) {
            const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
            const g = c.createGain(); g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(v * .1 * lv, t0 + at + .008); g.gain.exponentialRampToValueAtTime(.001, t0 + at + .9);
            o.connect(g); g.connect(sfxGain); o.start(t0 + at); o.stop(t0 + at + .95);
        }
    });
}
// 22 Dec: the sharp snap of the Bound Dagger breaking (made in code, played at the exact moment the blade splits). About 0.45 s:
// a dry click for the crack itself, a burst of bright hissing noise (the splinter), a low knock for the body of it, and three
// short metallic pings that die away (the two halves ringing). Her own file can replace it later by calling playSfx instead.
export function playDaggerSnap(gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime;
    const noise = (dur) => { const b = c.createBuffer(1, Math.round(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
    const burst = (dur, type, freq, peak, decay) => {   // a burst of filtered noise that drops away almost at once
        const n = c.createBufferSource(); n.buffer = noise(dur);
        const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq;
        const g = c.createGain(); g.gain.setValueAtTime(v * peak, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + decay);
        n.connect(f); f.connect(g); g.connect(sfxGain); n.start(t0); n.stop(t0 + dur);
    };
    burst(.012, 'highpass', 800, 1.0, .012);     // the click
    burst(.12, 'highpass', 3200, .55, .1);       // the splinter
    const o = c.createOscillator(); o.type = 'triangle';   // the low knock
    o.frequency.setValueAtTime(190, t0); o.frequency.exponentialRampToValueAtTime(55, t0 + .09);
    const og = c.createGain(); og.gain.setValueAtTime(v * .5, t0); og.gain.exponentialRampToValueAtTime(.001, t0 + .11);
    o.connect(og); og.connect(sfxGain); o.start(t0); o.stop(t0 + .12);
    [[2140, .16, .32], [3470, .1, .24], [5290, .06, .16]].forEach(([f, lv, len]) => {   // the halves ringing (not whole-number multiples, so it sounds like metal)
        const p = c.createOscillator(); p.type = 'sine'; p.frequency.value = f;
        const pg = c.createGain(); pg.gain.setValueAtTime(v * lv, t0 + .004); pg.gain.exponentialRampToValueAtTime(.001, t0 + .004 + len);
        p.connect(pg); pg.connect(sfxGain); p.start(t0 + .004); p.stop(t0 + len + .03);
    });
}
// V11.86: Devil's Fingers' tentacle slam, made in code (no files to send). 'windup' ~0.8 s: a low wooden creak and a rumble that both swell and rise in
// pitch, getting louder right up to the hit, so you can HEAR it coming. 'slam' ~0.4 s: a heavy low thump with a dull crack of noise on top.
export function playTentacleWarning(kind = 'windup', gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime;
    const noiseBuf = (dur) => { const b = c.createBuffer(1, Math.round(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
    if (kind === 'slam') {
        const o = c.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(130, t0); o.frequency.exponentialRampToValueAtTime(38, t0 + .35);
        const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * .55, t0 + .012); g.gain.exponentialRampToValueAtTime(.001, t0 + .4);
        o.connect(g); g.connect(sfxGain); o.start(t0); o.stop(t0 + .42);
        const n = c.createBufferSource(); n.buffer = noiseBuf(.2);
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
        const ng = c.createGain(); ng.gain.setValueAtTime(v * .35, t0); ng.gain.exponentialRampToValueAtTime(.001, t0 + .18);
        n.connect(lp); lp.connect(ng); ng.connect(sfxGain); n.start(t0); n.stop(t0 + .2);
        return;
    }
    const dur = .8;
    const creak = c.createOscillator(); creak.type = 'sawtooth';   // the creak: a rough low tone that wobbles and climbs
    creak.frequency.setValueAtTime(62, t0); creak.frequency.exponentialRampToValueAtTime(150, t0 + dur);
    const wob = c.createOscillator(); wob.frequency.value = 17; const wobG = c.createGain(); wobG.gain.value = 9; wob.connect(wobG); wobG.connect(creak.frequency);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
    lp.frequency.setValueAtTime(220, t0); lp.frequency.exponentialRampToValueAtTime(900, t0 + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * .08, t0 + .15); g.gain.linearRampToValueAtTime(v * .3, t0 + dur - .05); g.gain.linearRampToValueAtTime(0, t0 + dur);
    creak.connect(lp); lp.connect(g); g.connect(sfxGain); creak.start(t0); wob.start(t0); creak.stop(t0 + dur + .01); wob.stop(t0 + dur + .01);
    const n = c.createBufferSource(); n.buffer = noiseBuf(dur);   // the rumble: rushing air that brightens as the tentacle swings up
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(180, t0); bp.frequency.exponentialRampToValueAtTime(1400, t0 + dur);
    const ng = c.createGain(); ng.gain.setValueAtTime(0, t0); ng.gain.linearRampToValueAtTime(v * .28, t0 + dur - .05); ng.gain.linearRampToValueAtTime(0, t0 + dur);
    n.connect(bp); bp.connect(ng); ng.connect(sfxGain); n.start(t0); n.stop(t0 + dur);
}
export function playRandomSfx(names, gain = 1) { playSfx(names[Math.floor(Math.random() * names.length)], gain); }
export function preloadSfx(names) { names.forEach(loadBuffer); }
// V9.46: download + decode EVERY sound effect straight away (about 1.3 MB in all). Before, only a handful were ready at the start, and any other sound that played before it had finished decoding went through
// a much less reliable path that Safari often silences - that is why sound effects seemed to work "on and off" (first Chain Goth hits, countdown ticks, her chain sounds).
const ALL_SFX = ['punch-1', 'punch-2', 'punch-3', 'goth-hurt-1', 'goth-hurt-2', 'goth-hurt-3', 'goth-hurt-4', 'goth-pain', 'click', 'typing', 'footsteps', 'interact', 'pickup',
    'olly-attack', 'olly-heavy-attack', 'olly-dodge-grunt', 'olly-hurt', 'olly-hurt-heavy', 'olly-jump', 'olly-land', 'olly-ko', 'olly-thud', 'chest-open',
    'chain-clatter', 'chain-drag', 'chain-drop', 'chain-impact', 'chain-impact-spin', 'chain-rattle', 'chain-spin',
    'breath-recovery', 'countdown-tick', 'fight-shout', 'zombie-death', 'tutorial', 'minigame-win', 'quiz-win', 'round-ok', 'wrong-buzz',
    'patricia-check-backpack', 'patricia-hey', 'patricia-kill-you', 'patricia-nice-try-cutie', 'patricia-nice-try', 'patricia-not-funny', 'patricia-pay-for-that', 'patricia-trying-hard',
    'patricia-ugh-stop-it', 'patricia-unfair-fight', 'patricia-who-do-you', 'patricia-grunt-1', 'patricia-grunt-3', 'patricia-grunt-4', 'patricia-grunt-5', 'patricia-grunt-6', 'patricia-grunt-7', 'patricia-grunt-8', 'patricia-grunt-9',
    'princess-q-right-1', 'princess-q-right-2', 'princess-q-wrong-1', 'princess-q-wrong-2', 'princess-q-wrong-3', 'disclaimer-voice',
    'Drinking_potion', 'olly-arrow-whoosh', 'target-hit', 'sophia-bow-draw-split', 'sophia-arrow-release-split', 'moth-veil', 'book-open', 'book-close', 'page-turn', 'backpack-open'];   // V11.74: Scarlett's bow draw + release sounds
ALL_SFX.forEach((n, i) => setTimeout(() => loadBuffer(n), i * 15));

/* Music "pools": each name plays one file (looping) or a playlist that moves to the next track when one ends.
   Files live in assets/audio/music/. Put the title-screen song at assets/audio/music/menu.mp3. */
const MAP_DEFAULT = ['BackgroundMusicTrack1.mp3', 'BackgroundTrack2.mp3', 'BackgroundTrack3.mp3', 'BackgroundTrack4.mp3'];
/* 23 Dec: OPTIONAL PER-LEVEL MAP MUSIC. To give a level its own map song(s), drop the MP3 into assets/audio/music/ and list it here, e.g. 2: ['Level2Map.mp3'].
   Several files take turns. A level with an empty list, or whose file is missing, uses the normal map songs above (the Level 1 set), so nothing ever goes silent. */
const LEVEL_MAP_MUSIC = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
const MUSIC = {
    menu: ['Menu.mp3'],
    map: ['BackgroundMusicTrack1.mp3', 'BackgroundTrack2.mp3', 'BackgroundTrack3.mp3', 'BackgroundTrack4.mp3'],
    fight: ['FightMusic1.mp3', 'FightMusic2.mp3'],
    boss: ['BossFight1.mp3', 'FightMusic1.mp3', 'FightMusic2.mp3'],   // V9.34: Patricia's fight starts with BossFight1, then alternates the two fight tracks
    club: [],   // V11.61: the Level 3 DJ booth's chosen playlist (see setClubPlaylist below); empty until the player asks the DJ for something
    tom: ['TomTalk.mp3'],   // V11.00: plays under the conversation with Tom (the map song fades out and back in around it)
    sophia: ['SophiaFight1.mp3'],   // V10.91: each boss gets her own song(s). Add 'SophiaFight2.mp3' here when it exists and they'll take turns.
    disclaimer: ['Disclaimer.mp3']   // V9.84: vintage-jazz bed under the disclaimer screen (Scarlett's own reading plays over it as a voice line)
};
let musicEl = null, musicName = '', wantMusic = '', fadeTimer = null, musicToken = 0, musicBusy = false;
const _allMusicEls = new Set();   // V10.64: tracks EVERY audio element playMusic ever created so we can kill orphans
function musicTarget() { return Math.max(0, Math.min(1, vol.master * vol.music * (musicEl && musicEl._trim || .5))); }
// V11.79: the songs were mastered far louder than the cutscene videos (about -12 to -16 LUFS against -22 to -42), so Scarlett had to turn everything up for cutscenes and then the music blasted back in. Cutscene audio is now evened out to about -18 LUFS (in the mp4 files), and each song is turned down to land around -21 LUFS here. The numbers are measured loudness; a louder song gets a smaller multiplier.
const MUSIC_TRIM = { 'BackgroundMusicTrack1.mp3': .5, 'BackgroundTrack2.mp3': .5, 'BackgroundTrack3.mp3': .5, 'BackgroundTrack4.mp3': .5, 'BossFight1.mp3': .35, 'FightMusic1.mp3': .55, 'FightMusic2.mp3': .33, 'Menu.mp3': .38, 'SophiaFight1.mp3': .7, 'TomTalk.mp3': .6, 'Disclaimer.mp3': .48 };
const trimFor = file => MUSIC_TRIM[file] || .5;
// V9.44: every song has its OWN fade timer. There used to be one shared timer, so when a new song started fading in while the old one was still fading out,
// the old one's fade was cancelled half-way: it was never stopped, kept playing quietly for ever, and the Music slider could not reach it (the "intro music in the fight" bug).
function fadeTo(el, to, ms, done) {
    clearInterval(el._fade);
    const from = el.volume, t0 = performance.now();   // timed by the clock, so a busy moment (a fight loading) cannot stretch the fade
    el._fade = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / Math.max(1, ms));
        el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
        if (k >= 1) { clearInterval(el._fade); if (done) done(); }
    }, 50);
}
function nextIdx(name, list, i) { const n = (i + 1) % list.length; return (name === 'boss' && n === 0) ? 1 : n; }   // boss: the opening track plays once, then the two fight tracks alternate
let startOffset = 0;   // V9.42: playMusicFrom() - start the next track this many seconds in
const preloaded = {};   // V9.80: the NEXT song is downloaded while the current one plays, so there is no silent gap (it was ~6 s of waiting for the download)
function preloadTrack(file) {
    if (!file || preloaded[file]) return;
    try { const a = new Audio(`assets/audio/music/${file}`); a.preload = 'auto'; a.load(); preloaded[file] = a; } catch (e) {}
}
function startTrack(name, token, list, i) {
    if (token !== musicToken) return;
    const file = list[i];
    const el = preloaded[file] || new Audio(`assets/audio/music/${file}`);
    delete preloaded[file];
    if (startOffset > 0) {
        const off = startOffset; startOffset = 0;
        // 22 Dec: if the song's details have already loaded (a preloaded song, or a resume) the 'loadedmetadata' event has already fired and would never come, so jump straight there instead.
        if (el.readyState >= 1) { try { el.currentTime = off; } catch (e) {} }
        else el.addEventListener('loadedmetadata', () => { try { el.currentTime = off; } catch (e) {} }, { once: true });
    }
    el.loop = list.length === 1; el.volume = 0; el.preload = 'auto'; el._trim = trimFor(file);
    el._list = list; el._i = i;   // 22 Dec: remembered so the DJ's playlist can be resumed from exactly this song and second
    el.addEventListener('ended', () => { if (token === musicToken && list.length > 1) { musicEl = null; startTrack(name, token, list, nextIdx(name, list, i)); } });
    el.addEventListener('error', () => {
        if (token !== musicToken) return;
        if (name === 'club' && list === MUSIC.club) { startTrack(name, token, MUSIC.map, clubFallback % MUSIC.map.length); return; }   // V11.61: the DJ's MP3 does not exist yet -> a normal map song stands in for it
        if (name === 'map' && list !== MAP_DEFAULT) { startTrack(name, token, MAP_DEFAULT, Math.floor(Math.random() * MAP_DEFAULT.length)); return; }   // 23 Dec: a level's own map song is missing -> the normal map songs
        if (list.length > 1) startTrack(name, token, list, nextIdx(name, list, i));
    });
    _allMusicEls.add(el);   // V10.64: track it so playMusic can kill orphans
    el.play().then(() => { musicBusy = false; if (token !== musicToken) { el.pause(); _allMusicEls.delete(el); return; } musicEl = el; musicName = name; fadeTo(el, musicTarget(), 900); if (list.length > 1) preloadTrack(list[nextIdx(name, list, i)]); }).catch(() => { musicBusy = false; _allMusicEls.delete(el); });
}
/* playMusic('menu' | 'map' | 'fight' | '') - '' stops the music. Browsers only allow sound after a click/tap, so this retries on the next one. */
export function playMusicFrom(name, seconds, fadeMs = 300) { startOffset = seconds; playMusic(name, fadeMs); }
// V11.61: the Level 3 DJ booth. While the "club" alias is on, the map song IS the DJ's chosen playlist (if one has been chosen).
let clubAlias = false, clubFallback = 0;
// 22 Dec: where the DJ's playlist was when something else (a fight, Tom's chat, a cutscene) took over the music: which song list, which song, how many seconds in.
// 'sig' says which playlist pick it belongs to, so choosing a different playlist at the booth throws the old position away.
let clubResume = null;
const clubSig = () => (MUSIC.club[0] || '') + '|' + clubFallback;
export function setLevelMapMusic(n) { MUSIC.map = (LEVEL_MAP_MUSIC[n] && LEVEL_MAP_MUSIC[n].length) ? LEVEL_MAP_MUSIC[n] : MAP_DEFAULT; }   // called when a level starts, before its map music plays
export function setClubAlias(on) { clubAlias = !!on; if (!clubAlias) { MUSIC.club = []; clubResume = null; } }
export function setClubPlaylist(file, fallbackIdx = 0) {   // file: path inside assets/audio/music/ (or '' to go back to the normal map songs)
    const before = clubSig();
    MUSIC.club = file ? [file] : []; clubFallback = fallbackIdx;
    if (clubSig() === before) return;   // 22 Dec: same pick again -> leave the music alone (it used to restart the song)
    clubResume = null;                   // a new pick starts from the top
    if (wantMusic === 'club' || wantMusic === 'map') { musicName = ''; playMusic('map', 700); }   // restart the map song so the new playlist starts straight away
}
// V11.62: the DJ's playlist list - hear a short preview of a playlist while the club music is quietly ducked.
let previewEl = null;
export function stopPreview() { if (previewEl) { clearTimeout(previewEl._t); try { previewEl.pause(); } catch (e) {} previewEl = null; } }
export function previewTrack(file, fallbackIdx = 0, onEnd, ms = 16000) {   // plays the first `ms` of the file (or a map song if the file does not exist yet)
    stopPreview();
    const begin = (f, isFallback) => {
        const a = new Audio(`assets/audio/music/${f}`); a.volume = Math.max(0, Math.min(1, vol.master * vol.music * trimFor(f)));
        previewEl = a;
        a.addEventListener('error', () => { if (previewEl === a && !isFallback) begin(MUSIC.map[fallbackIdx % MUSIC.map.length], true); });
        a.addEventListener('ended', () => { if (previewEl === a) { previewEl = null; onEnd?.(); } });
        a.preload = 'auto';
        // 25 Dec: the stop-timer starts only when the sound actually starts, so a slow-loading file is never cut short (and the club song never creeps back mid-preview)
        a.addEventListener('playing', () => { if (previewEl === a && !a._t) a._t = setTimeout(() => { if (previewEl === a) { stopPreview(); onEnd?.(); } }, ms); }, { once: true });
        a.play().catch(() => {});
    };
    begin(file, false);
}
export function muffleMusic(on) { if (musicEl) fadeTo(musicEl, on ? musicTarget() * .3 : musicTarget(), 1400); }   // Guest List curiosity: the club noise dips to about a third while the list is held, then comes back
export function duckMusic(on) { if (musicEl) fadeTo(musicEl, on ? 0 : musicTarget(), 400); }
export function playMusic(name, fadeMs) {
    if (name === 'map' && clubAlias && MUSIC.club.length) name = 'club';
    wantMusic = name;
    if (name === musicName && musicEl && !musicEl.paused) return;
    // 22 Dec: swapping between calm music and fight music gets a gentler fade (about a second) unless the caller asked for a specific length.
    const fightish = n => n === 'fight' || n === 'boss' || n === 'sophia';
    if (fadeMs === undefined) fadeMs = (fightish(name) !== fightish(musicName) && (name || musicName)) ? 1100 : 500;
    // 22 Dec: the DJ's playlist is being interrupted (fight, Tom, cutscene): remember exactly where it was so it can fade back in from that second.
    if (musicName === 'club' && musicEl && name !== 'club' && musicEl._list) {
        clubResume = { sig: clubSig(), list: musicEl._list, i: musicEl._i, pos: musicEl.currentTime || 0 };
    }
    const token = ++musicToken;
    musicBusy = true;   // V9.44: true for the whole crossfade (old track fading out, new one starting); the unlock() retry below must not mistake the gap for "nothing is playing"
    const begin = () => {
        if (token !== musicToken) { musicBusy = false; return; }
        const list = MUSIC[name];
        if (!name || !list) { musicName = ''; musicBusy = false; return; }
        // 22 Dec: coming back to the DJ's playlist after an interruption -> same pick, same song, same second.
        if (name === 'club' && clubResume && clubResume.sig === clubSig()) {
            const r = clubResume; clubResume = null;
            startOffset = r.pos; startTrack(name, token, r.list, r.i);
            return;
        }
        const first = name === 'boss' ? 0 : (list.length > 1 ? Math.floor(Math.random() * list.length) : 0);
        startTrack(name, token, list, first);
    };
    // V10.64: nuclear kill — stop EVERY audio element we ever created, not just musicEl.
    // This prevents orphaned tracks (the "map + boss music playing together" bug) which happened
    // when two rapid playMusic('boss') calls caused the second to increment musicToken before the
    // first's .play() resolved, leaving the first boss track as an untracked orphan while the map
    // track's fade-out callback hadn't fired yet.
    for (const el of _allMusicEls) {
        if (el !== musicEl) { clearInterval(el._fade); try { el.pause(); } catch (e) {} }
        _allMusicEls.delete(el);
    }
    // V9.80: the new song starts RIGHT NOW (inside the click that asked for it) while the old one fades out beside it. Waiting for the fade-out first meant Safari had already forgotten the click and refused to play the new song until the next click (the boss music only started after Olly drank the potion).
    if (musicEl) {
        const old = musicEl; musicEl = null; musicName = '';
        fadeTo(old, 0, fadeMs, () => { old.pause(); _allMusicEls.delete(old); });
        _allMusicEls.add(old);   // track the fading element so a THIRD call can kill it too
    }
    begin();
}
// Looping effects (footsteps, typing, intro ambience): start/stop by name. Safe to call every frame - it only acts on a change.
const loops = {};
export function setLoopSfx(name, on, gain = 1) {
    if (held && on) { if (loops[name]) loops[name].want = true; return; }   // paused from Settings: do not (re)start loops behind it
    try {
        const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
        let L = loops[name];
        if (!L) L = loops[name] = { src: null, g: null, fb: null, want: false, gain: 1 };
        L.want = !!on; L.gain = gain;
        const c = getCtx();
        if (c && buffers[name] && !STREAM[name]) {
            if (L.fb && !L.fb.paused) { L.fb.pause(); }
            if (on && v > 0) {
                wake();
                if (L.src && L.src.context !== c) { try { L.src.stop(); } catch (e) {} L.src = null; L.g = null; }   // the sound engine was rebuilt (Safari tab switch)
                if (!L.src) {
                    L.src = c.createBufferSource(); L.g = c.createGain(); L.src.buffer = buffers[name]; L.src.loop = true;
                    L.src.connect(L.g); L.g.connect(sfxGain); L.src.start(0);
                }
                L.g.gain.value = v;
            } else if (L.src) { try { L.src.stop(); } catch (e) {} L.src.disconnect(); L.src = null; }
        } else {
            if (!on && !L.fb) return;   // never create (and so never start downloading) a sound that is not wanted yet
            if (!STREAM[name]) loadBuffer(name);   // use the plain <audio> element until the fast version is ready
            if (!L.fb) { L.fb = new Audio(`assets/audio/sfx/${STREAM[name] || name}.mp3`); L.fb.loop = true; }
            L.fb.volume = v;
            if (on && v > 0) { if (L.fb.paused) L.fb.play().catch(() => {}); }
            else if (!L.fb.paused) { L.fb.pause(); L.fb.currentTime = 0; }
        }
    } catch (e) {}
}
// Re-apply loops once their fast buffers have decoded or the volume changes.
function refreshLoops() { if (held) return; for (const n of Object.keys(loops)) setLoopSfx(n, loops[n].want, loops[n].gain); }
setInterval(refreshLoops, 1500);
export function setVolume(kind, v) {
    vol[kind] = Math.max(0, Math.min(1, v));
    try { localStorage.setItem(VOL_KEY, JSON.stringify(vol)); } catch (e) {}
    if (musicEl) { clearInterval(musicEl._fade); musicEl.volume = musicTarget(); }
    // V10.64: when music is turned OFF, kill ALL music elements (not just musicEl) to stop orphans.
    // This fixes "turned music off, map music stopped, but Patricia's fight music kept playing."
    if (musicTarget() === 0) {
        for (const el of _allMusicEls) { clearInterval(el._fade); try { el.pause(); } catch (e) {} }
        _allMusicEls.clear();
        if (musicEl) { clearInterval(musicEl._fade); try { musicEl.pause(); } catch (e) {} musicEl = null; musicName = ''; }
    }
    // V10.63: if we WANT music but have no active element and aren't mid-crossfade, retry playMusic.
    else if (!musicEl && wantMusic && !musicBusy && musicTarget() > 0) playMusic(wantMusic);
    refreshLoops();
}
export function getVolumes() { return { ...vol }; }
// First click/key of the session: start whatever music we were waiting to play.
let unlocked = false;
const unlock = () => {
    getCtx(); wake();
    // (Re)start the wanted song if nothing is actually playing - e.g. after the page was reloaded, restored from the back button, or Safari paused it.
    if (wantMusic && !musicBusy && (!musicEl || musicEl.paused)) playMusic(wantMusic);
    // V9.85: same idea for a voice line that tried to play before any gesture ever happened (the
    // disclaimer's reading) and got silently blocked - one retry, now that we're inside a real gesture.
    if (wantVoice) { const wv = wantVoice; playVoiceLine(wv.name, wv.gain, wv.onEnded); }
    unlocked = true;
};
window.addEventListener('pageshow', () => { if (wantMusic && !musicBusy && (!musicEl || musicEl.paused)) playMusic(wantMusic); });
export function audioNeedsClick() { return vol.master > 0 && !unlocked; }
window.addEventListener('pointerdown', unlock, { once: false });
window.addEventListener('keydown', unlock, { once: false });

export function kickAudio() { try { rebuildAudio(); } catch (e) {} }   // V9.80: force-rebuild after a death/retry so SFX don't vanish

// The Lens of Desire (Level 5 curiosity), all made in code. 'wake' 2.6 s: clockwork whirring up with a blue shimmer. 'flash': shutter clack, pop and a dying whine.
// 'print' 1.2 s: a little motor feeding paper. 'flit': a quick rising sparkle. 'land': paper touching the floor. 'develop' 6 s: a slow, quiet shimmer.
export function playLensSound(kind, gain = 1) {
    const r = sfxReady(gain); if (!r) return;
    const { c, v, t0 } = r;
    const tone = (type, at, len, f0, f1, peak, cut = 6000) => {   // a note that slides from f0 to f1, fading in and out
        const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; f.type = 'lowpass'; f.frequency.value = cut;
        o.frequency.setValueAtTime(f0, t0 + at); o.frequency.exponentialRampToValueAtTime(f1, t0 + at + len);
        g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(v * peak, t0 + at + len * .25); g.gain.linearRampToValueAtTime(0, t0 + at + len);
        o.connect(f); f.connect(g); g.connect(sfxGain); o.start(t0 + at); o.stop(t0 + at + len + .02);
    };
    const puff = (at, len, freq, q, peak, type = 'bandpass') => {   // a short burst of noise: clicks, paper, air
        const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = noiseBuf(c); n.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
        g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(v * peak, t0 + at + Math.min(.01, len * .2)); g.gain.exponentialRampToValueAtTime(.0008, t0 + at + len);
        n.connect(f); f.connect(g); g.connect(sfxGain); n.start(t0 + at, Math.random() * .5); n.stop(t0 + at + len + .02);
    };
    if (kind === 'wake') {
        tone('sawtooth', 0, 2.6, 70, 210, .07, 700); tone('triangle', .2, 2.4, 220, 660, .05);
        for (let at = 0, gap = .2; at < 2.3; at += gap, gap = Math.max(.055, gap * .9)) puff(at, .03, 2600, 4, .16);   // cogs, faster and faster
        [1318.5, 1568, 2093, 2637].forEach((f, i) => bell(c, v, t0 + 1.1 + i * .22, f, 1.1, .05, 2));
    } else if (kind === 'flash') {
        puff(0, .03, 2200, 1, .5); puff(.07, .04, 1300, 1, .4); puff(.02, .3, 3500, .7, .3, 'highpass');
        tone('sine', .05, 1.1, 5200, 1900, .03);
    } else if (kind === 'print') {
        tone('sawtooth', 0, 1.2, 130, 150, .07, 900);
        for (let i = 0; i < 9; i++) puff(.15 + i * .115, .05, 1700, 3, .14);
    } else if (kind === 'flit') {
        puff(0, .5, 2400, .8, .1);
        [1568, 2093, 2637, 3136, 4186].forEach((f, i) => bell(c, v, t0 + i * .07, f, .7, .07, 2));
    } else if (kind === 'land') {
        puff(0, .09, 1500, .8, .14);
    } else if (kind === 'develop') {
        tone('sine', 0, 6, 392, 523, .025); tone('sine', .3, 5.7, 587, 784, .018);
        for (let i = 0; i < 12; i++) bell(c, v, t0 + .4 + i * .45, [1568, 2093, 2349, 2637, 3136][i * 2 % 5], 1.2, .022 + i * .002, 2);
    }
}

// The funhouse (Level 6), all made in code until Scarlett's own sounds exist.
export function playFunhouseSound(kind, gain = 1) {
    const r = sfxReady(gain); if (!r) return;
    const { c, v, t0 } = r;
    const tone = (type, at, len, f0, f1, peak, cut = 5000) => {
        const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; f.type = 'lowpass'; f.frequency.value = cut;
        o.frequency.setValueAtTime(f0, t0 + at); o.frequency.exponentialRampToValueAtTime(f1, t0 + at + len);
        g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(v * peak, t0 + at + Math.min(.02, len * .2)); g.gain.exponentialRampToValueAtTime(.0008, t0 + at + len);
        o.connect(f); f.connect(g); g.connect(sfxGain); o.start(t0 + at); o.stop(t0 + at + len + .02);
    };
    const puff = (at, len, freq, q, peak) => {
        const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = noiseBuf(c); n.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
        g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(v * peak, t0 + at + Math.min(.02, len * .2)); g.gain.exponentialRampToValueAtTime(.0008, t0 + at + len);
        n.connect(f); f.connect(g); g.connect(sfxGain); n.start(t0 + at, Math.random() * .5); n.stop(t0 + at + len + .02);
    };
    if (kind === 'hop') tone('sine', 0, .18, 190, 360, .16);
    else if (kind === 'thud') { tone('sine', 0, .22, 130, 48, .4); puff(0, .12, 300, .8, .3); }
    else if (kind === 'clunk') { tone('triangle', 0, .12, 210, 120, .2); puff(0, .06, 900, 2, .25); }
    else if (kind === 'scrape') puff(0, .2, 420, 1.4, .14);
    else if (kind === 'creak') for (let i = 0; i < 5; i++) tone('sawtooth', i * .06, .06, 190 + i * 26, 215 + i * 26, .05, 900);   // an old hinge
    else if (kind === 'curtain') { puff(0, .5, 1500, .7, .16); puff(.05, .3, 3800, 3, .05); }
    else if (kind === 'boing') for (let i = 0; i < 6; i++) tone('triangle', i * .085, .1, i % 2 ? 420 - i * 22 : 210, i % 2 ? 210 : 420 - i * 22, .2 * (1 - i * .13));   // the spring
    else if (kind === 'tumble') { for (let i = 0; i < 4; i++) { tone('sine', i * .1, .12, 160 - i * 14, 70, .24); puff(i * .1, .06, 500, 1, .14); } tone('sine', 0, .45, 700, 180, .07); }
    else if (kind === 'caught') { tone('sawtooth', 0, .7, 185, 175, .12, 1100); tone('sawtooth', 0, .7, 262, 247, .1, 1100); }   // two sour organ notes
    else if (kind === 'mirror') { puff(0, .7, 2600, .8, .09); [1568, 1976, 2349, 2960].forEach((f, i) => bell(c, v, t0 + i * .07, f, .9, .05, 2)); }
    else if (kind === 'slide') { tone('sine', 0, 2.6, 980, 170, .1); puff(0, 2.7, 900, .6, .13); }
    else if (kind === 'grab') [784, 988, 1175, 1568].forEach((f, i) => bell(c, v, t0 + i * .1, f, 1.2, .13, 2));
}

// Zombie Goth fight sounds made in code (31 Dec). Noise only, no pitched "voice-like" tones, so nothing sounds like a person.
// kind: 'clawWindup' (dry low rasp rising, ~0.45 s, matches the pink ring), 'clawSwipe' (whoosh with a scratchy tail, ~0.3 s),
// 'biteWindup' (slow rising rattling creak, ~0.7 s, matches the red ring), 'biteSnap' (sharp click plus a low thump, ~0.3 s).
// Every play is nudged a little in pitch so repeats don't sound identical.
export function playZombieSound(kind, gain = 1) {
    const c = getCtx();
    if (!c || (c.state !== 'running' && !held)) return;
    wake();
    const v = Math.max(0, Math.min(1, vol.master * vol.sfx * gain));
    if (v <= 0) return;
    const t0 = c.currentTime, p = .9 + Math.random() * .2;
    const noiseBuf = (dur, shape) => {
        const b = c.createBuffer(1, Math.round(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / d.length) : 1);
        const n = c.createBufferSource(); n.buffer = b; return n;
    };
    const filt = (type, f, q = 1) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const env = (pts) => { const g = c.createGain(); g.gain.setValueAtTime(0, t0); pts.forEach(([t, a]) => g.gain.linearRampToValueAtTime(Math.max(.0001, v * a), t0 + t)); return g; };
    if (kind === 'clawWindup') {
        const dur = .45, n = noiseBuf(dur), bp = filt('bandpass', 300 * p, 1.2);
        bp.frequency.setValueAtTime(300 * p, t0); bp.frequency.exponentialRampToValueAtTime(1000 * p, t0 + dur);
        const g = env([[.05, .1], [dur * .85, .22], [dur, 0]]);
        n.connect(bp); bp.connect(g); g.connect(sfxGain); n.start(t0); n.stop(t0 + dur);
    } else if (kind === 'clawSwipe') {
        const dur = .3, n = noiseBuf(dur), bp = filt('bandpass', 2200 * p, 1.5);
        bp.frequency.setValueAtTime(2200 * p, t0); bp.frequency.exponentialRampToValueAtTime(500 * p, t0 + dur * .7);
        const g = env([[.03, .3], [dur * .5, .2], [dur, 0]]);
        n.connect(bp); bp.connect(g); g.connect(sfxGain); n.start(t0); n.stop(t0 + dur);
        const tail = noiseBuf(.14, x => 1 - x), hp = filt('highpass', 3500), tg = c.createGain();   // scratchy tail
        tg.gain.setValueAtTime(v * .1, t0 + .12); tg.gain.exponentialRampToValueAtTime(.0001, t0 + .28);
        tail.connect(hp); hp.connect(tg); tg.connect(sfxGain); tail.start(t0 + .12); tail.stop(t0 + .27);
    } else if (kind === 'biteWindup') {
        const dur = .7, n = noiseBuf(dur), bp = filt('bandpass', 160 * p, 2);
        bp.frequency.setValueAtTime(160 * p, t0); bp.frequency.exponentialRampToValueAtTime(520 * p, t0 + dur);
        const g = env([[dur * .85, .3], [dur, 0]]);
        const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 18; lg.gain.value = v * .12;   // fast tremolo = rattling creak
        lfo.connect(lg); lg.connect(g.gain); lfo.start(t0); lfo.stop(t0 + dur);
        n.connect(bp); bp.connect(g); g.connect(sfxGain); n.start(t0); n.stop(t0 + dur);
    } else {   // 'biteSnap'
        const n = noiseBuf(.06, x => 1 - x), hp = filt('highpass', 1800), g = c.createGain();
        g.gain.setValueAtTime(v * .5, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + .06);
        n.connect(hp); hp.connect(g); g.connect(sfxGain); n.start(t0); n.stop(t0 + .07);
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(130 * p, t0); o.frequency.exponentialRampToValueAtTime(50 * p, t0 + .25);
        const og = c.createGain(); og.gain.setValueAtTime(v * .4, t0); og.gain.exponentialRampToValueAtTime(.0001, t0 + .28);
        o.connect(og); og.connect(sfxGain); o.start(t0); o.stop(t0 + .29);
    }
}
