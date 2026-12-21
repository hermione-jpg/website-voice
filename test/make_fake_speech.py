# Generates /tmp/fake-speech.wav: 1 s silence, 1.6 s speech-like signal, 7 s silence.
# Used as Chrome's fake microphone in test/e2e.py.
import wave, struct, math, random
rate = 48000
frames = []
def sil(s): frames.extend([0] * int(s * rate))
def speech(s):
    for i in range(int(s * rate)):
        t = i / rate
        env = 0.5 + 0.5 * math.sin(2 * math.pi * 4 * t)
        v = (0.5 * math.sin(2 * math.pi * 180 * t) + 0.3 * math.sin(2 * math.pi * 360 * t) + 0.2 * math.sin(2 * math.pi * 900 * t)) * 0.35 * env
        frames.append(int(max(-1, min(1, v + (random.random() - 0.5) * 0.02)) * 32767))
sil(1.0); speech(1.6); sil(7.0)
w = wave.open('/tmp/fake-speech.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
w.writeframes(b''.join(struct.pack('<h', f) for f in frames)); w.close()
