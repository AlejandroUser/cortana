from pathlib import Path
import io
import re
import sys
import wave

models = Path(sys.argv[1])
sys.path.insert(0, str(models / "packages"))

import numpy as np
from kokoro_onnx import Kokoro

text = sys.stdin.buffer.read().decode("utf-8")
voice = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))
blocks = [block.strip() for block in text.split("\n\n", 7) if block.strip()]
parts = []
for block in blocks:
    sentences = re.split(r"(?<!\bp\. m\.)(?<!\ba\. m\.)(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÜÑ¿¡])", block, maxsplit=6)
    for index, sentence in enumerate(sentences):
        samples, rate = voice.create(sentence, voice="ef_dora", lang="es", speed=0.95)
        if parts:
            pause = 1.2 if index == 0 else 0.42
            parts.append(np.zeros(round(rate * pause), dtype=samples.dtype))
        parts.append(samples)
parts.append(np.zeros(round(rate * 0.65), dtype=samples.dtype))
samples = np.concatenate(parts)

wav = io.BytesIO()
with wave.open(wav, "wb") as audio:
    audio.setparams((1, 2, rate, 0, "NONE", "not compressed"))
    audio.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
sys.stdout.buffer.write(wav.getvalue())
