#!/usr/bin/env python3
"""Records the Kids cartoons, one free voice per character (edge-tts). Only new or changed lines are recorded.
  pip install edge-tts && python tools/kids_voice.py"""
import asyncio, hashlib, json, os, subprocess, sys, tempfile
import edge_tts
OUT = 'data/kids/audio'
VOICES = {  # voice, speed, pitch
    'pip': ('en-GB-MaisieNeural', '+0%', '+8Hz'), 'dot': ('en-US-AnaNeural', '+8%', '+0Hz'),
    'mo': ('en-GB-ThomasNeural', '-14%', '-10Hz'), 'bumble': ('en-GB-RyanNeural', '-8%', '-8Hz'),
    'wiggs': ('en-IE-ConnorNeural', '+6%', '+14Hz'), 'grum': ('en-US-ChristopherNeural', '-4%', '-22Hz'),
    'eerah': ('en-GB-SoniaNeural', '+0%', '+0Hz')}
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.08,loudnorm=I=-17:TP=-2'


async def main():
    os.makedirs(OUT, exist_ok=True)
    old = json.load(open('data/kids/audio.json')) if os.path.exists('data/kids/audio.json') else {}
    length = {v[0]: v[1] for v in old.values()}
    man, sem, failed = {}, asyncio.Semaphore(4), []

    async def one(key, who, text):
        v = VOICES[who]
        name = hashlib.sha1('|'.join((*v, text)).encode()).hexdigest()[:14] + '.m4a'
        dst = os.path.join(OUT, name)
        async with sem:
            if not (os.path.exists(dst) and name in length):
                with tempfile.TemporaryDirectory() as td:
                    raw = os.path.join(td, 'x.mp3')
                    for i in range(4):
                        try:
                            await edge_tts.Communicate(text, v[0], rate=v[1], pitch=v[2]).save(raw)
                            break
                        except Exception as e:
                            if i == 3:
                                failed.append((key, v[0], str(e))); return
                            await asyncio.sleep(3 * (i + 1))
                    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', TRIM, '-c:a', 'aac', '-b:a', '40k', '-ac', '1', '-ar', '24000', '-movflags', '+faststart', dst], check=True)
                p = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst], capture_output=True, text=True, check=True)
                length[name] = round(float(p.stdout), 2)
            man[key] = [name, length[name]]

    eps = json.load(open('data/kids/episodes.json'))
    await asyncio.gather(*(one(f"{e['id']}:{i}", l['w'], l['t']) for e in eps for i, l in enumerate(e['lines']) if l['w'] != '*'))
    json.dump(dict(sorted(man.items())), open('data/kids/audio.json', 'w'), separators=(',', ':'))
    keep = {v[0] for v in man.values()}
    if not failed:
        for f in os.listdir(OUT):
            if f not in keep:
                os.remove(os.path.join(OUT, f))
    print(len(man), 'lines recorded,', round(sum(v[1] for v in man.values()) / 60, 1), 'minutes')
    if failed:
        print('failed:', failed); sys.exit(1)

asyncio.run(main())
