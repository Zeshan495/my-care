"""Generates My Care's alarm sounds (original, synthesized). Run: python3 tools/make_sounds.py"""
import numpy as np, wave, os, sys
SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'android/app/src/main/res/raw')
WWW = os.path.join(ROOT, 'www/sounds')

def note(f): return 440.0 * 2 ** ((f - 69) / 12)

def bell(freq, dur, amp=1.0, bright=1.0):
    t = np.arange(int(SR * dur)) / SR
    partials = [(1, 1.0, 1.6), (2.0, .45 * bright, 2.4), (3.01, .22 * bright, 3.5), (4.2, .12 * bright, 5.0), (5.43, .06 * bright, 7.0)]
    s = sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t * d) for r, a, d in partials)
    att = np.minimum(1, t / 0.004)
    return amp * s * att

def musicbox(freq, dur, amp=1.0):
    t = np.arange(int(SR * dur)) / SR
    s = np.sin(2*np.pi*freq*t) + .35*np.sin(2*np.pi*freq*2*t)*np.exp(-t*6) + .15*np.sin(2*np.pi*freq*3.98*t)*np.exp(-t*9)
    return amp * s * np.exp(-t * 2.6) * np.minimum(1, t / 0.003)

def mix(events, total):
    out = np.zeros(int(SR * total))
    for start, sig in events:
        i = int(SR * start); j = min(len(out), i + len(sig)); out[i:j] += sig[:j - i]
    return out

def reverb(x, mix_=.22):
    y = x.copy()
    for d, g in [(0.031, .5), (0.047, .42), (0.071, .33), (0.113, .25), (0.163, .18)]:
        k = int(SR * d); z = np.zeros_like(x); z[k:] = x[:-k] * g; y += z * mix_ * 2
    return y

def finish(x, peak=.85, fade=.25):
    x = reverb(x)
    n = int(SR * fade); x[-n:] *= np.linspace(1, 0, n)
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    return x

def write(name, x):
    data = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    for d in (RAW, WWW):
        with wave.open(os.path.join(d, name), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data)
    print('wrote', name, f'{len(x)/SR:.1f}s')

# 1) Gentle chime: soft rising bell arpeggio, played twice
arp = [76, 80, 83, 88]
ev = []
for rep in range(2):
    for k, m in enumerate(arp):
        ev.append((rep * 1.5 + k * 0.16, bell(note(m), 2.2, .9 - k * .08)))
chime = finish(mix(ev, 3.9))
write('mycare_chime.wav', chime)

# 2) Music box: a short original lullaby phrase
phrase = [(0, 79, .5), (.5, 76, .5), (1.0, 77, .5), (1.5, 79, .5), (2.0, 84, 1.0), (3.0, 83, .5), (3.5, 81, .5), (4.0, 79, 1.2)]
bass = [(0, 60, 2.0), (2.0, 65, 2.0), (4.0, 64, 1.4)]
ev = [(s * .62, musicbox(note(m), 2.0, .8)) for s, m, _ in phrase] + [(s * .62, musicbox(note(m), 2.0, .35)) for s, m, _ in bass]
write('mycare_bells.wav', finish(mix(ev, 4.8)))

# 3) Placeholder for the spoken alarm (replaced by make_voice.sh on the Mac)
write('mycare_voice.wav', chime)

# 4) Short intro chime used before the recorded voice (for make_voice.sh)
ev = [(k * 0.12, bell(note(m), 1.2, .8)) for k, m in enumerate([83, 88])]
intro = finish(mix(ev, 0.9), peak=.6, fade=.2)
with wave.open(os.path.join(ROOT, 'tools/intro_chime.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes((np.clip(intro[::2], -1, 1) * 32767).astype('<i2').tobytes())
print('wrote tools/intro_chime.wav')
