// A clean cut between two clips, without a jump sideways (2 Jan). Some clips have her body further forward than others, so changing clip used to
// teleport her. Nothing is faded, stretched or blended: the new clip starts where her body was and glides to its own place in a few frames, like a step.
//   at(now, key, body, to) -> how far to shift the picture. key = which clip, body = how far forward that clip draws her body, to = where to settle (normally 0)
export function createStepIn(ms = 70) {
    let last = null, was = 0, off = 0, t = 0;
    return {
        at(now, key, body = 0, to = 0) {
            if (last !== null && key !== last) off += was - body;
            off = to + (off - to) * Math.exp(-Math.max(0, Math.min(100, now - t)) / ms);
            last = key; was = body; t = now;
            return off;
        }
    };
}
