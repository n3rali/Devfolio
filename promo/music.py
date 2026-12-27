"""Synthesises the 32 s, 120 BPM promo track (no samples, no licences) -> music.wav"""
import numpy as np, wave
SR, B, N = 48000, 0.5, 64                 # beat = 0.5 s, 64 beats
L = int(SR * (N * B)); mix = np.zeros((L, 2)); duck = np.ones(L); rng = np.random.default_rng(7)
def add(sig, beat, g=1.0, pan=0.0):
    i = int(beat * B * SR); s = sig[:max(0, L - i)]
    mix[i:i+len(s), 0] += s * g * (1 - max(0, pan)); mix[i:i+len(s), 1] += s * g * (1 + min(0, pan))
t = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def lp(x, k):                             # cheap one-shot low-pass: moving average
    return np.convolve(x, np.ones(k) / k, 'same')
def kick():
    x = t(.32); return np.sin(2*np.pi*(48*x + 14*(1-np.exp(-x*32)))) * np.exp(-x*11)
def clap():
    x = t(.2); n = rng.normal(size=len(x)); return (n - lp(n, 12)) * np.exp(-x*24) * .5
def hat():
    x = t(.05); n = rng.normal(size=len(x)); return (n - lp(n, 4)) * np.exp(-x*90) * .3
def pluck(m, d=.6):
    x = t(d); f = hz(m); return sum(np.sin(2*np.pi*f*k*x) * np.exp(-x*(5+3*k)) / k for k in (1, 2, 3, 4)) * np.minimum(1, x*400)
def pad(notes, d):
    x = t(d); s = sum(np.sin(2*np.pi*hz(m)*q*x) for m in notes for q in (.997, 1, 1.003)) / (3*len(notes))
    return s * np.minimum(1, x/.25) * np.minimum(1, (d-x)/.25)
def bass(m):
    x = t(.24); return np.tanh(1.6*np.sin(2*np.pi*hz(m)*x)) * np.exp(-x*5) * np.minimum(1, x*300)
def riser(d):
    x = t(d); n = rng.normal(size=len(x)); return (n - lp(n, 10)) * (x/d)**3 * .4
def boom():
    x = t(2.2); return (np.sin(2*np.pi*(38*x + 10*(1-np.exp(-x*9)))) * np.exp(-x*2.2)) + lp(rng.normal(size=len(x)), 30)*np.exp(-x*3)*.6
chords = [(57,60,64,67), (53,57,60,64), (48,55,60,64), (55,59,62,67)]   # Am7 F C G
K, C, H = kick(), clap(), hat()
for bar in range(N // 4):
    b, ch = bar * 4, chords[bar % 4]
    drop = 12 <= b < 56
    add(pad(ch, 4*B), b, .20 if drop else .26)
    if drop or b == 8:
        for i, s in enumerate((0, .75, 1.5, 2, 2.75, 3.5)):
            add(pluck(ch[i % 4] + 12), b + s, .15, (-.35, .35)[i % 2])
    if drop:
        for q in range(4):
            add(K, b + q, .85); i = int((b+q)*B*SR); w = t(.28); duck[i:i+len(w)] = np.minimum(duck[i:i+len(w)], .45 + .55*w/.28)
            add(H, b + q + .5, .5, .2)
            for o in (.5, .75): add(bass(ch[0] - 24), b + q + o, .33)
        add(C, b + 1, .5); add(C, b + 3, .5)
for b in (0, 4): add(boom(), b, .5)                      # opening lines
add(riser(2), 4, .5); add(boom(), 8, .9)                 # logo hit
add(riser(1), 10, .5)
for b in (36, 38, 40, 42): add(clap(), b, .35)           # template cuts
add(riser(1), 50, .5); add(boom(), 56, .9)               # end card
music = mix * duck[:, None]
fade = np.ones(L); n = int(2.2*SR); fade[-n:] = np.linspace(1, 0, n)**1.5
out = np.tanh(music * fade[:, None] * 1.1); out *= .89 / np.abs(out).max()
with wave.open('music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok', L / SR)
