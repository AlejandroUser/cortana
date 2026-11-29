"""Verifica artefactos descargados contra índices oficiales; no ejecuta modelos."""
import email
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen
import zipfile

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT/'.local/voice-eval'

def getjson(url):
    with urlopen(url, timeout=30) as response:
        return json.load(response)

def main():
    installed = {}
    for line in (BASE/'requirements.lock.txt').read_text(encoding='utf-8-sig').splitlines():
        name, version = line.split('==')
        installed[name.lower().replace('_','-')] = version
    results, locks = [], []
    for wheel in sorted((BASE/'wheels').glob('*.whl')):
        with zipfile.ZipFile(wheel) as archive:
            metadata = email.message_from_bytes(archive.read(next(n for n in archive.namelist() if n.endswith('.dist-info/METADATA'))))
        name, version = metadata['Name'], metadata['Version']
        index = getjson(f'https://pypi.org/pypi/{name}/{version}/json')
        entry = next(x for x in index['urls'] if x['filename'] == wheel.name)
        actual = hashlib.sha256(wheel.read_bytes()).hexdigest()
        assert actual == entry['digests']['sha256'], wheel.name
        current = installed.get(name.lower().replace('_','-')) == version
        results.append({'name':name,'version':version,'filename':wheel.name,
            'bytes':wheel.stat().st_size,'url':entry['url'],'sha256':actual,
            'upstream_hash_verified':True,'installed':current,
            'license_expression':metadata['License-Expression'],
            'license_classifiers':[c for c in metadata.get_all('Classifier',[]) if c.startswith('License')],
            'license_field':(metadata['License'] or '')[:300]})
        if current:
            locks.append(f'{name}=={version} --hash=sha256:{actual}')
        print(f'Hash PyPI validado: {name} {version}', flush=True)
    for repo, revision, filename, local in [
        ('ggerganov/whisper.cpp','5359861c739e955e79d9a303bcbc70fb988958b1','ggml-base.bin','models/ggml-base.bin'),
        ('Systran/faster-whisper-base','ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66','model.bin','models/faster-base/model.bin'),
        ('rhasspy/piper-voices','e9ab671f2a0e50a701b34361136ba3e6a3a9eb0c','es/es_ES/carlfm/x_low/es_ES-carlfm-x_low.onnx','models/piper/es_ES-carlfm-x_low.onnx')]:
        index = getjson(f'https://huggingface.co/api/models/{repo}/revision/{revision}?blobs=true')
        entry = next(x for x in index['siblings'] if x['rfilename']==filename)
        actual = hashlib.sha256((BASE/local).read_bytes()).hexdigest()
        assert actual == entry['lfs']['sha256'], local
        results.append({'path':local,'revision':revision,'sha256':actual,'upstream_hash_verified':True})
        print(f'Hash LFS validado: {local}', flush=True)
    (BASE/'provenance-verified.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    target = ROOT/'src/voice/requirements-eval.txt'
    proposed = '# Windows x64 / Python 3.12; hashes verificados contra PyPI\n'+'\n'.join(sorted(locks))+'\n'
    if target.exists():
        if target.read_text(encoding='utf-8') != proposed:
            raise FileExistsError('Lock distinto; no sobrescribir sin revisión')
    else:
        target.write_text(proposed,encoding='utf-8')

if __name__ == '__main__':
    main()
