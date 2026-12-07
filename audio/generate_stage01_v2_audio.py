#!/usr/bin/env python3
"""
Stage 01 V5 Audio Producer ("First Match Ready!" — 64-Bar / 160.00 s Full Song):
  - Generates a fresh multi-section 96 BPM funk-rap backing track via lyria-3.5 (160.00 s)
  - Serious-not-sacred, simple, catchy Coach Dill (Algenib) lyrics modeled on Chop Chop Master Onion's tonal range
  - Normalizes all Coach Dill clips to -14 LUFS + 2.4 kHz clarity boost, beat-locked to 96 BPM
  - Builds 4 sample-locked 160.00 s stems (GOOD, COOL, BAD, AWFUL) with -2.5 dB @ 2.2 kHz vocal pocket
  - Bakes a complete end-to-end Call-and-Response preview mix (stems/stage01_full_song_preview_96bpm.wav)
"""

import base64
import json
import os
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

os.environ["PATH"] = f"/opt/homebrew/bin:/usr/local/bin:{os.environ.get('PATH', '')}"

AUDIO_DIR = Path(__file__).resolve().parent
RAW_COACH_V5 = AUDIO_DIR / "raw_coach_v5"
COACH_DIR = AUDIO_DIR / "coach"
CLIPS_DIR = AUDIO_DIR / "clips"
STEMS_DIR = AUDIO_DIR / "stems"
CHART_PATH = AUDIO_DIR / "chart.json"
EVENT_MAP_PATH = AUDIO_DIR / "audio_event_map.json"

INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
BAR_S = 2.5
TOTAL_DURATION_S = 160.0  # 64 bars @ 96 BPM

COACH_CLIPS = {
    # Simple, catchy, proud-and-serious Intro (Bars 1-4)
    "intro_a_01_02": {
        "max_dur": 4.55,
        "text": "Step! Dink! Stay behind the line! Take it serious, kid—it's pickleball time!",
    },
    "intro_b_03_04": {
        "max_dur": 4.55,
        "text": "First match comin'—don't look like a fool! Listen to Dill and you'll play it cool! Let's go!",
    },
    # 2-bar Lesson Setups (simple, memorable AABB rhymes)
    "setup1_05_06": {
        "max_dur": 4.55,
        "text": "No jokes! No games! Keep your toes off the paint! Show me four clean moves—no time to complain!",
    },
    "setup2_19_20": {
        "max_dur": 4.55,
        "text": "Not bad! Okay, now keep your eyes tight! Two moves together—do it clean, do it right!",
    },
    "setup3_33_34": {
        "max_dur": 4.55,
        "text": "Think you're ready? Don't get cocky on me! Three moves in a row—let's see what we see!",
    },
    # Bridge (Bars 47-50)
    "bridge_a_47_48": {
        "max_dur": 4.55,
        "text": "Hold up! Listen! Hear that whistle blow? Ten seconds left 'til it's time to go!",
    },
    "bridge_b_49_50": {
        "max_dur": 4.55,
        "text": "Show me your best—no messin' around! Four-move finish—lock it down!",
    },
    # Clear Outro (Bars 61-64)
    "outro_a_61_62": {
        "max_dur": 4.55,
        "text": "Point! Game! Match! Now that's how you play! Not a single foot-fault—you earned your stay!",
    },
    "outro_b_63_64": {
        "max_dur": 4.55,
        "text": "Came in a rookie, walkin' out tall! Now hit that court and win it all!",
    },
    # Failure Outro (Bars 61-64 when BAD/AWFUL)
    "outro_fail_a_61_62": {
        "max_dur": 4.55,
        "text": "Whoa—stop the clock! You stepped in the box! Think this is a joke? Keep your feet in your socks!",
    },
    "outro_fail_b_63_64": {
        "max_dur": 4.55,
        "text": "Shake it off, kid—wipe that grin away! Back to the top till you earn your play!",
    },
    # Adaptive reactions (<= 2.15 s)
    "react_good_1": {"max_dur": 2.15, "text": "Good footwork! Keep your head in the game!"},
    "react_good_2": {"max_dur": 2.15, "text": "Now you're playin' real pickleball!"},
    "react_bad_1":  {"max_dur": 2.15, "text": "Sloppy! Eyes on the ball—focus!"},
    "react_bad_2":  {"max_dur": 2.15, "text": "Come on! My grandma dinks faster than that!"},
    # 22 punchy 1-bar Coach calls (<= 2.15 s -> >= 350 ms breath before Beat 1)
    # Lesson 1 (6 phrases)
    "call_p01": {"max_dur": 2.15, "text": "Pick 'em up—STEP!"},
    "call_p02": {"max_dur": 2.15, "text": "Soft at the net—DINK!"},
    "call_p03": {"max_dur": 2.15, "text": "Clean forehand—SWING!"},
    "call_p04": {"max_dur": 2.15, "text": "Down the line—DRIVE!"},
    "call_p05": {"max_dur": 2.15, "text": "Once more, soft—DINK!"},
    "call_p06": {"max_dur": 2.15, "text": "On your toes—STEP!"},
    # Lesson 2 (6 phrases)
    "call_p07": {"max_dur": 2.15, "text": "Move and drop—STEP! DINK!"},
    "call_p08": {"max_dur": 2.15, "text": "Let it rip—SWING! DRIVE!"},
    "call_p09": {"max_dur": 2.15, "text": "Stay smooth—STEP! SWING!"},
    "call_p10": {"max_dur": 2.15, "text": "Fast then soft—DRIVE! DINK!"},
    "call_p11": {"max_dur": 2.15, "text": "Quick feet—DINK! STEP!"},
    "call_p12": {"max_dur": 2.15, "text": "Hold the line—SWING! DINK!"},
    # Lesson 3 (6 phrases)
    "call_p13": {"max_dur": 2.15, "text": "STEP! DINK! DRIVE!"},
    "call_p14": {"max_dur": 2.15, "text": "SWING! STEP! DINK!"},
    "call_p15": {"max_dur": 2.15, "text": "DRIVE! DINK! SWING!"},
    "call_p16": {"max_dur": 2.15, "text": "STEP! SWING! DRIVE!"},
    "call_p17": {"max_dur": 2.15, "text": "Stay sharp! DINK! STEP! DRIVE!"},
    "call_p18": {"max_dur": 2.15, "text": "Lock it in! SWING! DRIVE! DINK!"},
    # Lesson 4 Finale (4 phrases)
    "call_p19": {"max_dur": 2.15, "text": "STEP! DINK! SWING! DRIVE!"},
    "call_p20": {"max_dur": 2.15, "text": "DINK! DINK! STEP! SWING!"},
    "call_p21": {"max_dur": 2.15, "text": "DRIVE! SWING! DINK! DINK!"},
    "call_p22": {"max_dur": 2.15, "text": "Bring it home! DINK! DINK! DINK! DINK!"},
}


def call_interactions(api_key: str, payload: dict, api_revision: str = None) -> bytes:
    headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}
    if api_revision:
        headers["Api-Revision"] = api_revision
    data = json.dumps(payload).encode("utf-8")
    for attempt in range(5):
        req = urllib.request.Request(INTERACTIONS_URL, data=data, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=240) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            break
        except urllib.error.HTTPError as exc:
            err = exc.read().decode("utf-8", errors="replace")
            if exc.code == 429 and "limit: 0" not in err and attempt < 4:
                time.sleep(20)
                continue
            raise RuntimeError(f"HTTP {exc.code}: {err}") from exc

    for step in body.get("steps", []):
        if step.get("type") == "model_output":
            for block in step.get("content", []):
                if block.get("type") == "audio" and block.get("data"):
                    return base64.b64decode(block["data"])
    raise RuntimeError(f"No audio in response: {json.dumps(body)[:300]}")


def generate_lyria_backing(api_key: str) -> Path:
    raw_wav = STEMS_DIR / "raw_backing_v5_96bpm.wav"
    if raw_wav.exists() and raw_wav.stat().st_size > 100000:
        print(f"[skip] {raw_wav.name} already exists")
        return raw_wav

    prompt = (
        "90s old-school hip-hop funk-rap instrumental, strictly 96 BPM, 2 minutes 40 seconds, "
        "strictly instrumental, no vocals, steady quantized tempo throughout, bright upbeat 1996 arcade sports energy. "
        "0:00-0:10 Intro: punchy acoustic breakbeat drums, bouncy slap/upright bass, bright funky guitar riff and horn stabs. "
        "0:10-0:45 Verse 1: clean, bouncy drum-and-bass pocket with sparse funky guitar chops leaving wide space for call-and-response vocals. "
        "0:45-1:20 Verse 2: adds groovy electric piano / clavinet chords and crisp hi-hat groove, lifting energy. "
        "1:20-1:55 Verse 3: driving funky bassline, rhythmic brass horn stabs, and crisp handclaps on beats 2 and 4. "
        "1:55-2:05 Bridge: dramatic snare drum fill, bass breakdown with organ swell building anticipation. "
        "2:05-2:30 Finale: peak full-band hip-hop funk groove with brass, clavinet, and punchy drums. "
        "2:30-2:40 Outro: celebratory full-band groove ending with a clean, decisive final chord and drum hit at 2:40."
    )
    payload = {"model": "lyria-3.5", "input": prompt, "response_format": {"type": "audio"}}
    print("Generating multi-section 160s backing track with lyria-3.5...")
    audio_bytes = call_interactions(api_key, payload, api_revision="2026-05-20")
    raw_wav.write_bytes(audio_bytes)
    print(f"Saved {raw_wav.name}")
    return raw_wav


def get_duration(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        text=True,
    ).strip()
    return float(out)


def get_trimmed_duration(path: Path) -> float:
    tmp = path.with_suffix(".probe.wav")
    try:
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error", "-i", str(path),
                "-af", "silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB,areverse",
                str(tmp),
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        return get_duration(tmp)
    finally:
        if tmp.exists():
            tmp.unlink()


def process_coach_clip(raw_wav: Path, out_wav: Path, max_dur: float) -> None:
    dur = get_trimmed_duration(raw_wav)
    tempo_filter = ""
    if dur > max_dur:
        tempo = min(1.85, dur / max_dur)
        tempo_filter = f"atempo={tempo:.4f},"
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(raw_wav),
            "-af", (
                "silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB,"
                "areverse,silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB,areverse,"
                f"{tempo_filter}"
                f"atrim=0:{max_dur:.2f},equalizer=f=2400:width_type=o:width=1.4:g=2.5,loudnorm=I=-14:TP=-1.5:LRA=6"
            ),
            "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le",
            str(out_wav),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def build_64bar_stems_from_lyria(raw_lyria: Path) -> Path:
    dur = get_duration(raw_lyria)
    print(f"Raw Lyria backing duration: {dur:.2f}s (target: {TOTAL_DURATION_S:.2f}s)")
    input_args = ["-stream_loop", "-1", "-i", str(raw_lyria)] if dur < TOTAL_DURATION_S else ["-i", str(raw_lyria)]

    good_src = STEMS_DIR / "pickleball_good_96bpm.wav"
    cool_wav = STEMS_DIR / "pickleball_cool_96bpm.wav"
    bad_wav = STEMS_DIR / "pickleball_bad_96bpm.wav"
    awful_wav = STEMS_DIR / "pickleball_awful_96bpm.wav"

    subprocess.run(
        [
            "ffmpeg", "-y", *input_args, "-t", f"{TOTAL_DURATION_S:.3f}",
            "-af", "equalizer=f=2200:width_type=o:width=1.2:g=-2.5,loudnorm=I=-16:TP=-2:LRA=7,afade=t=out:st=158.5:d=1.5",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le",
            str(good_src),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(good_src),
            "-af", "equalizer=f=90:width_type=o:width=1.2:g=2.0,treble=g=2.5,volume=1.0dB,alimiter=limit=0.95",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le", str(cool_wav),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(good_src),
            "-af", "lowpass=f=1500,volume=-2.5dB",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le", str(bad_wav),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(good_src),
            "-af", "highpass=f=450,lowpass=f=1250,vibrato=f=3.2:d=0.35,acrusher=bits=7:mode=log:aa=1,volume=-4.0dB",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le", str(awful_wav),
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    print("Built 64-bar (160.00 s) GOOD / COOL / BAD / AWFUL stems from fresh lyria-3.5 track!")
    return good_src


def build_full_call_response_preview(good_src: Path) -> None:
    """Bake Coach Dill + Torchy call-and-response onto GOOD stem for end-to-end auditioning."""
    chart = json.loads(CHART_PATH.read_text())
    event_map = json.loads(EVENT_MAP_PATH.read_text())["events"]
    preview_wav = STEMS_DIR / "stage01_full_song_preview_96bpm.wav"

    entries = []
    solo_bars = {
        1: "intro_a_01_02.wav",
        3: "intro_b_03_04.wav",
        5: "setup1_05_06.wav",
        19: "setup2_19_20.wav",
        33: "setup3_33_34.wav",
        47: "bridge_a_47_48.wav",
        49: "bridge_b_49_50.wav",
        59: "react_good_2.wav",
        61: "outro_a_61_62.wav",
        63: "outro_b_63_64.wav",
    }
    for bar, fname in solo_bars.items():
        p = COACH_DIR / fname
        if p.exists():
            entries.append((p, (bar - 1) * BAR_S, 1.0))

    pickup_wav = CLIPS_DIR / "sfx_pickup_tick.wav"
    paddle_wav = CLIPS_DIR / "sfx_paddle_pop.wav"
    whistle_wav = CLIPS_DIR / "sfx_whistle_start.wav"
    if whistle_wav.exists():
        entries.append((whistle_wav, 0.0, 0.7))

    for ph in chart["phrases"]:
        call_wav = COACH_DIR / f"call_p{ph['phrase_id']:02d}.wav"
        if call_wav.exists():
            entries.append((call_wav, (ph["teacher_bar"] - 1) * BAR_S, 1.0))
        if pickup_wav.exists():
            entries.append((pickup_wav, (ph["teacher_bar"] - 1) * BAR_S + 1.875, 0.75))
        for cue in ph["cues"]:
            t_s = cue["target_sample"] / 48000.0
            voc_rel = event_map[cue["cue_id"]]["wav"]
            voc_p = AUDIO_DIR / voc_rel
            if voc_p.exists():
                entries.append((voc_p, t_s, 1.05))
            if paddle_wav.exists():
                entries.append((paddle_wav, t_s, 0.65))

    cmd = ["ffmpeg", "-y", "-i", str(good_src)]
    filter_parts = ["[0:a]volume=0.85[base]"]
    mix_labels = ["[base]"]
    for idx, (path, offset_s, vol) in enumerate(entries, start=1):
        cmd.extend(["-i", str(path)])
        delay_ms = int(round(offset_s * 1000))
        lbl = f"[m{idx}]"
        filter_parts.append(
            f"[{idx}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,"
            f"volume={vol:.2f},adelay={delay_ms}|{delay_ms}{lbl}"
        )
        mix_labels.append(lbl)

    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:normalize=0,alimiter=limit=0.95[out]"
    )
    cmd.extend(["-filter_complex", ";".join(filter_parts), "-map", "[out]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le", str(preview_wav)])
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Baked full Call-and-Response song preview ({len(entries)} cues) -> {preview_wav.name}")


def main() -> None:
    RAW_COACH_V5.mkdir(parents=True, exist_ok=True)
    COACH_DIR.mkdir(parents=True, exist_ok=True)

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise SystemExit("ERROR: GEMINI_API_KEY not set")

    raw_lyria = generate_lyria_backing(api_key)
    good_src = build_64bar_stems_from_lyria(raw_lyria)

    coach_style = (
        "proud, dead-serious, intense pickleball coach who takes the sport seriously—commanding, "
        "rhythmic 96 BPM hip-hop cadence, warm swagger when pleased, strict when sloppy, dry studio booth"
    )
    for name, spec in COACH_CLIPS.items():
        raw_wav = RAW_COACH_V5 / f"{name}.wav"
        out_wav = COACH_DIR / f"{name}.wav"
        if not raw_wav.exists():
            payload = {
                "model": "gemini-3.8-flash-tts",
                "input": [{
                    "type": "user_input",
                    "content": [{
                        "type": "text",
                        "text": spec["text"],
                        "annotations": [{"type": "speech_metadata", "style": coach_style}],
                    }],
                }],
                "response_format": {"type": "audio"},
                "generation_config": {"speech_config": [{"voice": "Algenib"}]},
            }
            raw_wav.write_bytes(call_interactions(api_key, payload))
            print(f"TTS -> {raw_wav.name}")
        process_coach_clip(raw_wav, out_wav, spec["max_dur"])
        print(f"Fit -> {out_wav.name} (<= {spec['max_dur']}s @ -14 LUFS)")

    build_full_call_response_preview(good_src)
    print("Stage 01 V5 full song + call-and-response preview complete!")


if __name__ == "__main__":
    main()
