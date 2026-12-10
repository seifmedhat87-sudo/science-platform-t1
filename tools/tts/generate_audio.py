#!/usr/bin/env python3
"""Generate Arabic narration for lesson scripts.

Pipeline per script file:
    content/audio-scripts/<name>.txt  ->  <name>.wav  ->  public/audio/<name>.mp3

It also writes/merges public/audio/audio-manifest.json, which the Next.js
content loader reads (`lib/content/load.ts`).

The tool never invents text: it only reads files that a human or the content
agent put in content/audio-scripts/.

Usage:
    python tools/tts/generate_audio.py --dry-run
    python tools/tts/generate_audio.py --engine piper --voice ar_JO-kareem-medium
    python tools/tts/generate_audio.py --engine xtts --speaker-wav voices/teacher.wav

Requires: Python 3.10+, ffmpeg on PATH, and the engine package from
requirements.txt.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
import wave
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SCRIPT_DIR = ROOT / "content" / "audio-scripts"
DEFAULT_OUTPUT_DIR = ROOT / "public" / "audio"
DEFAULT_MANIFEST = DEFAULT_OUTPUT_DIR / "audio-manifest.json"

SUPPORTED_ENGINES = ("piper", "xtts")

# Optional metadata header, e.g.
#   # lessonId: lesson-01
#   # sectionId: lesson-01-section-01
#   # voice: ar_JO-kareem-medium
META_RE = re.compile(r"^#\s*([A-Za-z][A-Za-z0-9_]*)\s*:\s*(.+?)\s*$")
COMMENT_RE = re.compile(r"^#")


@dataclass
class Script:
    path: Path
    name: str
    text: str
    meta: dict[str, str]
    checksum: str


def parse_script(path: Path) -> Script:
    raw = path.read_text(encoding="utf-8-sig")
    meta: dict[str, str] = {}
    body: list[str] = []
    for line in raw.splitlines():
        match = META_RE.match(line)
        if match and not body:
            meta[match.group(1).lower()] = match.group(2).strip()
            continue
        if COMMENT_RE.match(line) and not body:
            continue
        body.append(line)
    text = "\n".join(body).strip()
    if not text:
        raise ValueError(f"{path.name}: النص فارغ")
    checksum = hashlib.sha256(text.encode("utf-8")).hexdigest()
    return Script(path=path, name=path.stem, text=text, meta=meta, checksum=checksum)


def load_manifest(path: Path) -> dict[str, dict]:
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        print(f"! مانيفست تالف، سيُعاد إنشاؤه: {path}")
        return {}
    rows = data if isinstance(data, list) else data.get("files", [])
    return {row.get("file", ""): row for row in rows if isinstance(row, dict) and row.get("file")}


def wav_duration(path: Path) -> float:
    try:
        with wave.open(str(path), "rb") as handle:
            frames = handle.getnframes()
            rate = handle.getframerate() or 1
            return round(frames / rate, 2)
    except wave.Error:
        return 0.0


def synthesize_piper(text: str, voice: str, wav_path: Path, sample_rate: int) -> None:
    """Piper: fast local ONNX voices, CPU friendly, MIT license."""
    try:
        from piper import PiperVoice  # type: ignore
    except ImportError as exc:  # pragma: no cover - environment dependent
        raise SystemExit("ثبّت piper-tts أولًا: pip install piper-tts") from exc

    voice_path = Path(voice)
    if not voice_path.exists():
        raise SystemExit(
            f"ملف الصوت {voice} غير موجود. نزّل نموذج piper (مثل ar_JO-kareem-medium) "
            "وضع مسار .onnx هنا، أو مرّر --voice بالمسار الكامل."
        )

    piper_voice = PiperVoice.load(str(voice_path))
    with wave.open(str(wav_path), "wb") as wav_file:
        # Piper's API differs between releases; try the streaming call first.
        if hasattr(piper_voice, "synthesize_wav"):
            piper_voice.synthesize_wav(text, wav_file, length_scale=1.0)
        else:  # older releases
            for chunk in piper_voice.synthesize(text):  # type: ignore[attr-defined]
                wav_file.writeframes(chunk.audio_int16_bytes)


def synthesize_xtts(text: str, voice: str, wav_path: Path, sample_rate: int, speaker_wav: str | None) -> None:
    """Coqui XTTS v2: high quality, multilingual (Arabic included), GPU advised."""
    try:
        from TTS.api import TTS  # type: ignore
    except ImportError as exc:  # pragma: no cover - environment dependent
        raise SystemExit("ثبّت Coqui TTS أولًا: pip install TTS") from exc

    model = TTS("tts_models/multilingual/multi-dataset/xtts_v2")
    model.tts_to_file(
        text=text,
        language="ar",
        file_path=str(wav_path),
        speaker_wav=speaker_wav,
        split_sentences=True,
    )


def to_mp3(wav_path: Path, mp3_path: Path, bitrate: str) -> bool:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        print("! ffmpeg غير موجود. سيبقى الملف WAV بدون تحويل.")
        return False
    command = [
        ffmpeg, "-y", "-loglevel", "error",
        "-i", str(wav_path),
        "-codec:a", "libmp3lame",
        "-b:a", bitrate,
        str(mp3_path),
    ]
    subprocess.run(command, check=True)
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="توليد صوت الدروس من نصوص content/audio-scripts")
    parser.add_argument("--engine", default="piper", choices=SUPPORTED_ENGINES)
    parser.add_argument("--voice", default="ar_JO-kareem-medium", help="اسم أو مسار نموذج الصوت")
    parser.add_argument("--speaker-wav", default=None, help="عينة صوت للمتحدث في XTTS")
    parser.add_argument("--script-dir", type=Path, default=DEFAULT_SCRIPT_DIR)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--sample-rate", type=int, default=22050)
    parser.add_argument("--bitrate", default="128k")
    parser.add_argument("--force", action="store_true", help="أعد التوليد حتى لو لم يتغير النص")
    parser.add_argument("--dry-run", action="store_true", help="اعرض ما سيحدث بدون توليد")
    args = parser.parse_args()

    if not args.script_dir.exists():
        print(f"! مجلد النصوص غير موجود: {args.script_dir}")
        return 0

    scripts = sorted(
        path for path in args.script_dir.iterdir()
        if path.suffix.lower() in {".txt", ".md"} and not path.name.startswith("_")
    )
    if not scripts:
        print("لا توجد نصوص في content/audio-scripts — لا شيء لتوليده.")
        return 0

    args.output_dir.mkdir(parents=True, exist_ok=True)
    manifest = load_manifest(args.manifest)
    generated = 0
    skipped = 0

    for path in scripts:
        try:
            script = parse_script(path)
        except ValueError as error:
            print(f"! تخطي {path.name}: {error}")
            continue

        mp3_path = args.output_dir / f"{script.name}.mp3"
        existing = manifest.get(mp3_path.name)
        if existing and existing.get("scriptChecksum") == script.checksum and mp3_path.exists() and not args.force:
            skipped += 1
            print(f"= {script.name}: لم يتغير النص، تخطي")
            continue

        if args.dry_run:
            print(f"+ {script.name}: {len(script.text)} حرفًا -> {mp3_path.name} ({args.engine})")
            continue

        with tempfile.TemporaryDirectory() as tmp:
            wav_path = Path(tmp) / f"{script.name}.wav"
            started = time.time()
            try:
                if args.engine == "piper":
                    synthesize_piper(script.text, args.voice, wav_path, args.sample_rate)
                else:
                    synthesize_xtts(script.text, args.voice, wav_path, args.sample_rate, args.speaker_wav)
            except SystemExit:
                raise
            except Exception as error:  # noqa: BLE001 - report and continue with the next file
                print(f"! فشل توليد {script.name}: {error}")
                continue

            duration = wav_duration(wav_path)
            converted = to_mp3(wav_path, mp3_path, args.bitrate)
            if not converted:
                shutil.copy2(wav_path, args.output_dir / f"{script.name}.wav")

        manifest[mp3_path.name] = {
            "file": mp3_path.name,
            "lessonId": script.meta.get("lessonid", ""),
            "sectionId": script.meta.get("sectionid", ""),
            "durationSeconds": duration,
            "engine": args.engine,
            "voice": script.meta.get("voice", args.voice),
            "sampleRate": args.sample_rate,
            "checksum": script.checksum,
            "scriptChecksum": script.checksum,
            "sourceScript": str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path),
            "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        }
        generated += 1
        print(f"+ {script.name}: {duration}ث في {time.time() - started:.1f}ث")

    if not args.dry_run:
        rows = sorted(manifest.values(), key=lambda row: row["file"])
        args.manifest.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"\nتم: {generated} جديد، {skipped} متخطى. المانيفست: {args.manifest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
