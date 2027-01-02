/* Goodbye Goth V12.34 - THE WAY OUT OF A ROOM, the same on every map that has rooms (Levels 3, 5 and 6, and any later level with a `rooms` list).
   Every open way through gets the same pink arrow, bobbing the way it points. Olly walks into it (clicking it while standing close works too).
   A door with `arrow: false` gets none (doors that lead nowhere). Settings a door can have in its level's config file:
     down: true   - the way out is the front edge of the room, so the arrow points down
     dir          - 'left' | 'right' | 'up' | 'down', when it is neither the back wall nor the front edge
     arrowAt      - [x, y] to draw it somewhere other than the door's own spot */
export const exitDir = d => d.dir || (d.down ? 'down' : 'up');
const TURN = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }, WAY = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };

// k = size in map pixels for a normal-size arrow on screen (1 / the camera zoom), so it looks the same size in every room.
// maxY = the lowest it may sit, so the arrow at the front edge is never cut off by the bottom of the screen.
export function drawExitArrow(ctx, d, t, k, maxY) {
    const dir = exitDir(d), [wx, wy] = WAY[dir], calm = !!(window.ggPrefs && window.ggPrefs.calm);
    const bob = calm ? 0 : Math.sin(t * 4.8) * 6 * k, [px, py] = d.arrowAt || [d.x, d.y];
    ctx.save();
    ctx.translate(px + wx * bob, Math.min(py, maxY - 34 * k) + wy * bob);
    ctx.rotate(TURN[dir]); ctx.scale(k, k);
    ctx.shadowColor = 'rgba(255,146,195,.9)'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffd2e6'; ctx.strokeStyle = '#a02a62'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(29, 14); ctx.lineTo(-29, 14); ctx.closePath();
    ctx.stroke(); ctx.fill();
    ctx.restore();
}
