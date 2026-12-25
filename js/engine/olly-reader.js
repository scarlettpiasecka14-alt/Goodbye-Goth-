// Goodbye Goth V11.99 - the "reads Olly" part of every enemy's brain.
// Sophia (24 Dec) and Patricia (V9.36) already watched what Olly does and chose their attacks from it; this is the same idea in one
// place so every other enemy can do it too. level1.js feeds it once a frame (update) and each enemy asks it questions when she decides
// what to do next. It never changes damage, rings or art: it only answers "what has Olly been doing?".
export function createOllyReader() {
    let t = 0, lastX = 0, vx = 0, stillSince = 0, nearSince = 0, farSince = 0, tired = false;
    let last = {}, punchLog = [], dodgeLog = [], jumpLog = [], duckLog = [], wasDucking = false;
    let pending = 0, leads = [];   // pending = when the attack she is winding up will land; leads = how long BEFORE the landing he rolled or jumped, the last few times
    const recent = (log, ms) => log.filter(at => t - at < ms).length;
    function reset(now, x = 0) {
        t = now; vx = 0; lastX = x; stillSince = now; nearSince = farSince = 0; tired = false; last = {};
        punchLog = []; dodgeLog = []; jumpLog = []; duckLog = []; wasDucking = false; pending = 0; leads = [];
    }
    function noteEvade(at) { if (pending && at < pending) { leads.push(pending - at); if (leads.length > 4) leads.shift(); pending = 0; } }
    // o: { x, enemyX, punchAt, dodgeAt, jumpAt, crouching, tired }
    function update(now, dt, o) {
        t = now;
        // a dodge-roll moves him 180 px in one frame, so his running speed is capped before it is smoothed
        if (dt > 0) { const v = Math.max(-720, Math.min(720, (o.x - lastX) / dt)); vx += (v - vx) * Math.min(1, dt * 8); }
        if (Math.abs(o.x - lastX) > 140 * dt) stillSince = now;
        lastX = o.x;
        const d = Math.abs(o.x - o.enemyX);
        nearSince = d < 260 ? (nearSince || now) : 0;
        farSince = d > 420 ? (farSince || now) : 0;
        tired = !!o.tired;
        if (o.punchAt > 0 && o.punchAt !== last.punchAt) punchLog.push(now);
        if (o.dodgeAt > 0 && o.dodgeAt !== last.dodgeAt) { dodgeLog.push(now); noteEvade(now); }
        if (o.jumpAt > 0 && o.jumpAt !== last.jumpAt) { jumpLog.push(now); noteEvade(now); }
        last = { punchAt: o.punchAt, dodgeAt: o.dodgeAt, jumpAt: o.jumpAt };
        if (o.crouching && !wasDucking) duckLog.push(now);
        wasDucking = !!o.crouching;
        for (const log of [punchLog, dodgeLog, jumpLog, duckLog]) while (log.length > 12) log.shift();
        if (pending && now > pending) pending = 0;
    }
    return {
        reset, update,
        speed: () => vx,                                   // px per second, + = running right
        stillFor: () => t - stillSince,                    // ms he has stood on the spot
        nearFor: () => nearSince ? t - nearSince : 0,      // ms he has been in her face
        farFor: () => farSince ? t - farSince : 0,         // ms he has kept well away
        tired: () => tired,                                // his three punches are spent and he is catching his breath
        punches: ms => recent(punchLog, ms), dodges: ms => recent(dodgeLog, ms), jumps: ms => recent(jumpLog, ms), ducks: ms => recent(duckLog, ms),
        // She tells the reader when her attack will land, so it can learn how early he tends to roll or jump.
        expectHit: inMs => { pending = t + inMs; },
        // How much longer to hold this wind-up (ms). If he keeps rolling the moment he sees the ring, she holds the swing until the roll has
        // worn off (his roll protects him for 600 ms). Only about half the time, so he can never be sure, and the ring always stretches with it:
        // the last flash still means "now". Someone who waits for the last flash is never caught out.
        hold(max = 380) {
            const lead = leads.length >= 2 ? leads.reduce((a, b) => a + b, 0) / leads.length : 0;
            if (lead > 230 && Math.random() < .55) return Math.max(0, Math.min(max, 700 - lead));
            return Math.random() < .15 ? Math.min(max, 180) : 0;
        },
        // Pick one option from { name: weight }.
        choose(w) {
            let tot = 0; for (const k in w) tot += Math.max(0, w[k]);
            let r = Math.random() * tot, pick = Object.keys(w)[0];
            for (const k in w) { const v = Math.max(0, w[k]); if (v > 0 && r < v) return k; if (v > 0) pick = k; r -= v; }
            return pick;
        }
    };
}
