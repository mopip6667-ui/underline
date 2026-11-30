#!/usr/bin/env python3
"""Render the same 3 Reels cards in Sonia four ways, to compare pacing and the official Azure route.

  current      edge-tts, as the app renders today (0.3 s between parts)
  paced        edge-tts, 6% slower, 0.6 s between parts, a beat after "Try this."
  azure-paced  Azure Speech (needs AZURE_SPEECH_KEY + AZURE_SPEECH_REGION), same pacing plus short pauses between sentences
  azure-warm   as azure-paced, with Sonia's "cheerful" style at a low degree for a warmer read

Writes store/voice-samples/sonia/card<n>-<variant>.mp3 and log.txt.
"""
import asyncio, os, re, subprocess, sys, tempfile, time, traceback, urllib.request
from xml.sax.saxutils import escape as xesc
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voice

CARDS = ['intelligent-investor:0', 'meditations:0', 'khalid-ibn-al-walid:0']
OUT = os.path.join(voice.ROOT, 'store', 'voice-samples', 'sonia')
VOICE = voice.VOICE
KEY, REGION = os.environ.get('AZURE_SPEECH_KEY'), os.environ.get('AZURE_SPEECH_REGION')
LOG = []
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'


def log(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); LOG.append(s)


def edge(text, dst, rate):
    import edge_tts
    for i in range(4):
        try:
            asyncio.run(edge_tts.Communicate(text, VOICE, rate=rate).save(dst)); return
        except Exception:
            if i == 3: raise
            time.sleep(3 * (i + 1))


def azure(text, dst, warm):
    sents = [xesc(s) for s in re.split(r'(?<=[.!?])\s+', text) if s]
    body = '<break time="220ms"/>'.join(sents)
    body = f'<prosody rate="-6%">{body}</prosody>'
    if warm:
        body = f'<mstts:express-as style="cheerful" styledegree="0.6">{body}</mstts:express-as>'
    ssml = ("<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xmlns:mstts='https://www.w3.org/2001/mstts' "
            f"xml:lang='en-GB'><voice name='{VOICE}'>{body}</voice></speak>")
    req = urllib.request.Request(f'https://{REGION}.tts.speech.microsoft.com/cognitiveservices/v1', data=ssml.encode(),
        headers={'Ocp-Apim-Subscription-Key': KEY, 'Content-Type': 'application/ssml+xml',
                 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3', 'User-Agent': 'underline'})
    for i in range(4):
        try:
            open(dst, 'wb').write(urllib.request.urlopen(req, timeout=60).read()); return
        except Exception:
            if i == 3: raise
            time.sleep(3 * (i + 1))


def render(parts, gap, name):
    """parts: list of (synth_fn, text). Each part is trimmed, then joined with `gap` seconds of silence."""
    with tempfile.TemporaryDirectory() as td:
        lst = os.path.join(td, 'l.txt'); g = os.path.join(td, 'g.wav')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-t', str(gap), '-i', 'anullsrc=r=24000:cl=mono', g], check=True)
        with open(lst, 'w') as L:
            for i, (fn, text) in enumerate(parts):
                raw, w = os.path.join(td, f'{i}.mp3'), os.path.join(td, f'{i}.wav')
                fn(text, raw)
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', TRIM, '-ar', '24000', '-ac', '1', w], check=True)
                L.write(f"file '{w}'\nfile '{g}'\n")
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-b:a', '96k', os.path.join(OUT, name + '.mp3')], check=True)
    log('wrote', name)


def main():
    os.makedirs(OUT, exist_ok=True)
    allc = {cid: (b, c) for cid, b, c in voice.cards()}
    log('azure key present:', bool(KEY and REGION))
    for n, cid in enumerate(CARDS, 1):
        b, c = allc[cid]; sc = voice.scenes(b, c)
        texts = [t for _, t in sc]
        # "Try this." gets its own beat in the paced versions
        def split_try(fn):
            out = []
            for t in texts:
                if t.startswith('Try this. '):
                    out += [(fn, 'Try this.'), (fn, t[len('Try this. '):])]
                else:
                    out.append((fn, t))
            return out
        jobs = [('current', [(lambda t, d: edge(t, d, '+0%'), t) for t in texts], 0.3),
                ('paced', split_try(lambda t, d: edge(t, d, '-6%')), 0.6)]
        if KEY and REGION:
            jobs += [('azure-paced', split_try(lambda t, d: azure(t, d, False)), 0.6),
                     ('azure-warm', split_try(lambda t, d: azure(t, d, True)), 0.6)]
        for tag, parts, gap in jobs:
            try:
                render(parts, gap, f'card{n}-{tag}')
            except Exception:
                log(f'FAILED card{n}-{tag}:', traceback.format_exc()[-600:])
    open(os.path.join(OUT, 'log.txt'), 'w').write('\n'.join(LOG) + '\n')


if __name__ == '__main__':
    main()
