"""Transcribes the pets' narrator clips (assets/audio/talk) with word times -> tools/talk-words.json"""
import json, os
from faster_whisper import WhisperModel
m = WhisperModel('ivrit-ai/whisper-large-v3-turbo-ct2', device='cpu', compute_type='int8')
out = {}
for f in sorted(os.listdir('assets/audio/talk')):
    segs, _ = m.transcribe(os.path.join('assets/audio/talk', f), language='he', word_timestamps=True, beam_size=5)
    words = [(round(w.start, 2), round(w.end, 2), w.word.strip()) for s in segs for w in s.words]
    out[f] = {'text': ' '.join(w[2] for w in words), 'words': words}
    print(f, out[f]['text'], flush=True)
json.dump(out, open('tools/talk-words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# run
