"""O'ZBEKCHA OVOZLAR: src/live/phrases.json dagi gaplarni ikki ovozda o'qitadi (Nur Soat va Avto Launcher'dagi usul: edge-tts).
Natija: src/assets/voice.ugv (JSON: {"madina": {kalit: base64 mp3}, "temur": {...}}). GitHub'dagi «Ovozlar» ishi yuritadi."""
import asyncio, base64, json, os, subprocess, sys, tempfile
import edge_tts

VOICES = {"madina": "uz-UZ-MadinaNeural", "temur": "uz-UZ-SardorNeural"}
P = json.load(open("src/live/phrases.json", encoding="utf-8"))
fix = lambda s: s.replace("o‘", "oʻ").replace("g‘", "gʻ").replace("O‘", "Oʻ").replace("G‘", "Gʻ")

async def main():
    out, tmp = {}, tempfile.mkdtemp()
    for v, name in VOICES.items():
        out[v] = {}
        for k, text in P.items():
            a, b = os.path.join(tmp, "a.mp3"), os.path.join(tmp, "b.mp3")
            for n in range(6):
                try:
                    await edge_tts.Communicate(fix(text), name, rate="-6%").save(a)
                    if os.path.getsize(a) > 500: break
                except Exception as e:
                    print("qayta:", k, e, file=sys.stderr, flush=True)
                await asyncio.sleep(3 * (n + 1))
            else:
                raise SystemExit("ovoz yaratilmadi: " + text)
            # boshidagi jimlik olinadi, balandligi tenglashtiriladi
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", a, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-15:TP=-1.5,apad=pad_dur=0.1", "-ac", "1", "-ar", "24000", "-b:a", "48k", b], check=True)
            out[v][k] = base64.b64encode(open(b, "rb").read()).decode()
            print(v, k, os.path.getsize(b), flush=True)
    json.dump(out, open("src/assets/voice.ugv", "w"), separators=(",", ":"))

asyncio.run(main())
