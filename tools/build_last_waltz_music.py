# The Last Waltz (Level 4 curiosity): writes the music-box tune, note by note, plus the winding and creaking sounds. An original tune, made entirely by code.
# To use a different recording instead, just replace assets/audio/music/last-waltz.mp3 (and set MUSIC_SLOW / MUSIC_END in js/engine/last-waltz.js to match it).
# Run: python3 tools/build_last_waltz_music.py
import subprocess, os
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
SR = 44100; rng = np.random.default_rng(27)
NOTES = {n: i for i, n in enumerate(['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])}
midi = lambda n: NOTES[n[:-1]] + 12 * (int(n[-1]) + 1)

# (bass, the two chimes on beats 2 and 3, tune as (note, beats)) - one line per bar of three beats
A = [('F4', 'A4 C5', [('A5', 2), ('C6', 1)]), ('E4', 'Bb4 C5', [('Bb5', 2), ('G5', 1)]), ('D4', 'F4 A4', [('A5', 1), ('F5', 1), ('D5', 1)]), ('A4', 'Db5 G4', [('E5', 3)]),
     ('Bb4', 'D5 F5', [('D5', 1), ('F5', 1), ('Bb5', 1)]), ('Bb4', 'Db5 F5', [('Db6', 2), ('Bb5', 1)]), ('C5', 'F5 A5', [('A5', 1), ('C6', 1), ('F6', 1)]), ('C5', 'E5 Bb4', [('E6', 2), ('G5', 1)])]
B = [('D4', 'F4 A4', [('D6', 2), ('E6', 1)]), ('D4', 'A4 F5', [('F6', 1), ('E6', .5), ('D6', .5), ('A5', 1)]), ('G4', 'Bb4 D5', [('Bb5', 2), ('D6', 1)]), ('E4', 'G4 Bb4', [('Db6', 3)]),
     ('Bb4', 'D5 F5', [('D6', 1), ('Bb5', .5), ('A5', .5), ('F5', 1)]), ('G4', 'Bb4 E5', [('E5', 2), ('G5', 1)]), ('A4', 'Db5 G5', [('A5', 1), ('Db6', 1), ('E6', 1)]), ('A4', 'Db5 G5', [('Bb5', 2), ('A5', 1)])]
# the first tune comes back, slower each bar, with notes that are not quite the ones we remember
C = [('F4', 'Ab4 C5', [('A5', 2), ('C6', 1)]), ('E4', 'Bb4 Db5', [('Bb5', 2), ('G5', 1)]), ('D4', 'F4 Ab4', [('Ab5', 1), ('F5', 1), ('D5', 1)]), ('A4', 'Eb5 G4', [('E5', 3)]),
     ('Bb4', 'Db5 Gb5', [('Db5', 1), ('F5', 1), ('Bb5', 1)]), ('Bb4', 'E5', [('Db6', 2), ('C6', 1)]), ('C5', 'Gb5', [('A5', 1), ('C6', 1), ('F6', 1)]), ('C5', '', [('E6', 3)])]   # it stops one note short of home
BARS = A + B + C
SLOW_BAR, BEAT = 15, 60 / 134      # slowing begins at this bar
END_TEMPO = .3

def beat_len(b):                    # seconds per beat at beat number b: steady, then the spring runs down
    u = max(0, (b / 3 - SLOW_BAR) / (len(BARS) - SLOW_BAR))
    return BEAT / (1 - (1 - END_TEMPO) * u ** 1.5)
starts = [0]
for i in range(len(BARS) * 12): starts.append(starts[-1] + beat_len(i / 4) / 4)
time_of = lambda beat: np.interp(beat * 4, range(len(starts)), starts)
LEAD = .15; total = LEAD + time_of(len(BARS) * 3) + 4
mix = np.zeros((2, int(total * SR)))

def tine(m, vol, cents):            # one plucked steel tooth
    f = 440 * 2 ** ((m - 69 + cents / 100) / 12); d = 2.1 * (440 / f) ** .45; n = int(min(4.5, d * 2.4) * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for r, a, k in [(1, 1, 1), (2.003, .22, .6), (3.01, .09, .4), (6.27, .13, .13), (17.5, .02, .04)]:
        if f * r < 17000: s += a * np.sin(2 * np.pi * f * r * t + rng.uniform(0, .6)) * np.exp(-t * 3 / (d * k))
    s *= 1 + .05 * np.sin(2 * np.pi * 4.3 * t + rng.uniform(0, 6))
    c = int(.004 * SR); s[:c] *= np.linspace(0, 1, c) ** .5; s[-2000:] *= np.linspace(1, 0, 2000)
    tick = int(.006 * SR); s[:tick] += rng.normal(0, .05, tick) * np.linspace(1, 0, tick)
    return s * vol
def put(beat, note, vol):
    u = max(0, (beat / 3 - SLOW_BAR) / (len(BARS) - SLOW_BAR)); m = midi(note)          # u = how run-down the spring is: tuning drifts with it
    s = tine(m, vol, rng.normal(0, 3) + (rng.normal(0, 11) - 14) * u); at = int((LEAD + time_of(beat) + rng.normal(0, .004 + .012 * u)) * SR); at = max(0, at)
    pan = np.clip((m - 76) / 40, -.45, .45); n = min(len(s), mix.shape[1] - at)
    mix[0, at:at + n] += s[:n] * np.sqrt(.5 - pan / 2); mix[1, at:at + n] += s[:n] * np.sqrt(.5 + pan / 2)
for i, (bass, ch, tune) in enumerate(BARS):
    b = i * 3; put(b, bass, .34)
    for k, c in enumerate(ch.split()): put(b + 1 + k, c, .19)
    t = 0
    for k, (n, l) in enumerate(tune):
        put(b + t, n, .62 if k == 0 else .5)
        if 8 <= i < 16 and l >= 2: put(b + t + 1.5, n[:-1] + str(int(n[-1]) + 1), .1)    # a far-off echo an octave up in the middle part
        t += l
# underneath the last part: a barely-there glassy hum, two notes that do not get on
t0, t1 = LEAD + time_of(SLOW_BAR * 3 + 3), LEAD + time_of(len(BARS) * 3); t = np.arange(mix.shape[1]) / SR
env = np.interp(t, [t0, t1 - 3, t1 + .2, t1 + .8], [0, 1, .8, 0])
for f, p in [(349.2, .35), (370.2, .65), (698.9, .5)]: s = .013 * env * np.sin(2 * np.pi * f * t + 1.2 * np.sin(2 * np.pi * .23 * t + f)); mix[0] += s * p; mix[1] += s * (1 - p)

def room(x, secs, wet):
    n = int(secs * SR); t = np.arange(n) / SR; out = []
    for ch in range(2):
        ir = sosfilt(butter(2, [350, 6500], 'bandpass', fs=SR, output='sos'), rng.normal(0, 1, n)) * np.exp(-t * 6 / secs); ir /= np.sqrt((ir ** 2).sum())
        out.append(x[ch] + wet * fftconvolve(x[ch], ir)[:x.shape[1]])
    return np.array(out)
def write(x, path, peak):
    x = x * peak / np.abs(x).max(); pcm = (x.T * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', path], input=pcm, check=True)
music = room(mix, 2.2, .3); f = int(1.2 * SR); music[:, -f:] *= np.linspace(1, 0, f)
write(music, 'assets/audio/music/last-waltz.mp3', .8)
print('music file %.2f s | slowing starts %.2f s | last note %.2f s | tune over %.2f s' % (total, LEAD + time_of(SLOW_BAR * 3), LEAD + time_of(len(BARS) * 3 - 3), t1))

# ---- winding (three twists of the key) and the lid's creak: lines up with WIND and LID in js/engine/last-waltz.js ----
fx = np.zeros((2, int(5.2 * SR)))
def add(at, s, pan=0): i = int(at * SR); n = min(len(s), fx.shape[1] - i); fx[0, i:i + n] += s[:n] * (1 - pan); fx[1, i:i + n] += s[:n] * (1 + pan)
def click(v):
    n = int(.05 * SR); t = np.arange(n) / SR
    return v * (sum(a * np.sin(2 * np.pi * f * rng.uniform(.97, 1.03) * t) * np.exp(-t * k) for f, a, k in [(2300, .5, 160), (3900, .35, 220), (880, .4, 110)]) + rng.normal(0, .5, n) * np.exp(-t * 500))
for turn in range(3):
    for k in range(9): add(.35 + turn * .62 + .44 * (k / 8) ** .85, click(rng.uniform(.5, .8)), .25)
n = int(2.1 * SR); t = np.arange(n) / SR; u = t / t[-1]            # the hinge: a soft, slow wooden creak made of tiny sticks and slips
rate = 38 + 34 * np.sin(np.pi * u) + 9 * np.sin(2 * np.pi * 1.7 * t); ph = np.cumsum(rate) / SR; pulse = (np.diff(np.floor(ph), prepend=0) > 0) * rng.uniform(.4, 1, n)
creak = sosfilt(butter(2, [420, 1500], 'bandpass', fs=SR, output='sos'), pulse) + .5 * sosfilt(butter(2, [2100, 2700], 'bandpass', fs=SR, output='sos'), pulse)
add(2.5, .9 * creak / np.abs(creak).max() * np.sin(np.pi * u) ** .6 * (.55 + .45 * np.sin(2 * np.pi * 2.3 * t) ** 2))
n = int(.25 * SR); t = np.arange(n) / SR; add(4.75, .7 * np.sin(2 * np.pi * 150 * t) * np.exp(-t * 28) + rng.normal(0, .15, n) * np.exp(-t * 90))   # it comes to rest
write(room(fx, .9, .2), 'assets/audio/sfx/last-waltz-wind.mp3', .55)
