"""Verificación de artefactos y resumen; sin modelos ni reproducción."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import statistics
import wave

ROOT=Path(__file__).resolve().parents[2]

def run(folder):
    evidence=json.loads((folder/'evidence.json').read_text(encoding='utf-8'))
    assert evidence.get('source_unchanged') is True
    assert not evidence['errors'] and len(evidence['rows'])==117
    assert sum(r.get('skipped_empty',False) for r in evidence['rows'])==9
    for row in evidence['rows']:
        if 'file' not in row: continue
        path=folder/row['file']
        assert hashlib.sha256(path.read_bytes()).hexdigest()==row['sha256']
        with wave.open(str(path),'rb') as wav:
            assert wav.getnframes()==row['frames'] and wav.getframerate()==row['rate']
            assert wav.getnchannels()==1 and wav.getsampwidth()==2
    summary=[]
    for profile in evidence['profiles']:
        rows=[r for r in evidence['rows'] if r['profile']==profile and r['fixture'] not in ('F00','F12')]
        long=[r for r in evidence['rows'] if r['profile']==profile and r['fixture']=='F12']
        summary.append({'profile':profile,'short_count':len(rows),
            'short_wall_median_s':statistics.median(r['wall_s'] for r in rows),
            'short_wall_range_s':[min(r['wall_s'] for r in rows),max(r['wall_s'] for r in rows)],
            'first_segment_median_s':statistics.median(r['first_segment_ready_s'] for r in rows),
            'short_rtf_median':statistics.median(r['rtf'] for r in rows),
            'short_tail_median_ms':statistics.median(r['trailing_quiet_ms'] for r in rows),
            'max_queue_simulated_s':max(r['queue_simulated']['max_buffered_s'] for r in rows),
            'max_starvation_simulated_s':max(r['queue_simulated']['starvation_after_start_s'] for r in rows),
            'long_wall_s':[r['wall_s'] for r in long],
            'long_audio_s':[r['seconds'] for r in long],
            'long_tokens':[r['token_ids_count'] for r in long]})
    result={'run_id':evidence['run_id'],'load_s':evidence['load_s'],
            'first_call':evidence['first_call'],'profiles':summary,
            'verified_original_wavs':108,'empty_skipped':9,
            'human_listening':'pendiente','client_queue':'no probada; simulación únicamente'}
    (folder/'summary.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    items=[]
    for path in sorted((folder/'escucha').glob('*.wav')):
        items.append(f'<article><h2>{html.escape(path.stem)}</h2><audio controls preload="none" src="escucha/{path.name}"></audio></article>')
    (folder/'ESCUCHAR.html').write_text('<!doctype html><html lang="es"><meta charset="utf-8"><title>Comparación ficticia de Dora</title>'
        '<style>body{font:18px system-ui;max-width:850px;margin:32px auto;padding:16px}article{padding:12px;border-bottom:1px solid #888}</style>'
        '<h1>Audios ficticios · escucha pendiente</h1><p>Sin reproducción automática. Usar el mismo volumen y dispositivo. '
        'Registrar calidez, pronunciación, números/unidades, pausas y última palabra en escucha.csv. '
        'Las etiquetas ocultan la variante; no abrir evidence.json antes de valorar. '
        'RMS común aproximado, sin normalización perceptual LUFS. Anotar PC/Android y no inferir preferencia poblacional.</p>'
        +''.join(items)+'</html>',encoding='utf-8')
    print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('folder',type=Path)
    run(parser.parse_args().folder.resolve())
