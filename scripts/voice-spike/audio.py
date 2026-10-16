"""WAV parsing, silence measurement and the Opus round trip for the spike."""
import struct, subprocess, tempfile, os, hashlib
import numpy as np


def parse_wav(b):
    """Return header fields, the PCM bytes and any header/data mismatch."""
    assert b[:4] == b"RIFF" and b[8:12] == b"WAVE", "not a RIFF/WAVE file"
    riff_size = struct.unpack("<I", b[4:8])[0]
    pos, fmt, data_off, data_size = 12, None, None, None
    while pos + 8 <= len(b):
        cid, size = b[pos:pos + 4], struct.unpack("<I", b[pos + 4:pos + 8])[0]
        if cid == b"fmt ":
            af, ch, sr, br, ba, bits = struct.unpack("<HHIIHH", b[pos + 8:pos + 24])
            fmt = dict(audio_format=af, channels=ch, sample_rate=sr, byte_rate=br, block_align=ba, bits=bits)
        elif cid == b"data":
            data_off, data_size = pos + 8, size
            break
        pos += 8 + size + (size & 1)
    actual = len(b) - data_off
    pcm = b[data_off:data_off + min(data_size, actual)]
    return {**fmt, "riff_size_field": riff_size, "file_bytes": len(b), "data_size_field": data_size,
            "data_bytes_actual": actual, "header_matches_data": data_size == actual}, pcm


def samples(pcm, fmt):
    assert fmt["bits"] == 16, f"unexpected bit depth {fmt['bits']}"
    x = np.frombuffer(pcm[: len(pcm) - len(pcm) % 2], dtype="<i2").astype(np.float32) / 32768.0
    if fmt["channels"] > 1:
        x = x.reshape(-1, fmt["channels"]).mean(axis=1)
    return x


def silence(x, sr, frame_ms=10, floor_db=-50.0, rel_db=40.0):
    """Leading/trailing silence: frames below max(floor, loudest frame - rel_db)."""
    n = int(sr * frame_ms / 1000)
    frames = len(x) // n
    if frames == 0:
        return dict(lead_s=0, tail_s=0, audible_s=0)
    rms = np.sqrt(np.mean(x[: frames * n].reshape(frames, n) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    thr = max(floor_db, db.max() - rel_db)
    loud = np.where(db > thr)[0]
    if len(loud) == 0:
        return dict(lead_s=len(x) / sr, tail_s=0, audible_s=0, threshold_db=thr)
    lead = loud[0] * n / sr
    tail = (len(x) - (loud[-1] + 1) * n) / sr
    return dict(lead_s=round(lead, 3), tail_s=round(tail, 3), audible_s=round((loud[-1] + 1 - loud[0]) * n / sr, 3),
                threshold_db=round(float(thr), 1), peak_dbfs=round(float(20 * np.log10(np.abs(x).max() + 1e-12)), 2),
                rms_dbfs=round(float(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)), 2))


def opus_round_trip(wav_bytes, sr):
    """Encode to Ogg Opus 64 kb/s and decode back; compare lengths in samples."""
    with tempfile.TemporaryDirectory() as d:
        src, ogg, back = (os.path.join(d, n) for n in ("a.wav", "a.opus", "b.wav"))
        open(src, "wb").write(wav_bytes)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-c:a", "libopus", "-b:a", "64k", ogg], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ogg, "-ar", str(sr), "-c:a", "pcm_s16le", back], check=True)
        probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", ogg],
                               capture_output=True, text=True).stdout.strip()
        fmt, pcm = parse_wav(open(back, "rb").read())
        return {"opus_bytes": os.path.getsize(ogg), "ffprobe_opus_duration_s": float(probe) if probe else None,
                "decoded_samples": len(pcm) // (2 * fmt["channels"])}


def pcm_hash(pcm):
    return hashlib.sha256(pcm).hexdigest()


def f0_median(x, sr):
    """Crude pitch estimate: autocorrelation on loud 40 ms frames, 70-400 Hz."""
    n, hop, out = int(0.04 * sr), int(0.02 * sr), []
    lo, hi = int(sr / 400), int(sr / 70)
    thr = np.sqrt(np.mean(x ** 2))
    for i in range(0, len(x) - n, hop):
        f = x[i:i + n]
        if np.sqrt(np.mean(f ** 2)) < thr:
            continue
        f = f - f.mean()
        ac = np.correlate(f, f, "full")[n - 1:]
        if ac[0] <= 0:
            continue
        lag = lo + int(np.argmax(ac[lo:hi]))
        if ac[lag] / ac[0] > 0.4:
            out.append(sr / lag)
    return round(float(np.median(out)), 1) if out else None
