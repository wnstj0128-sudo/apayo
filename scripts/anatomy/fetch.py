"""Pinned sources: cache, SHA-256 verification, confined ZIP extraction."""
import pathlib,json,hashlib,urllib.request,zipfile
ROOT=pathlib.Path(__file__).resolve().parents[2]
RAW=ROOT/'assets/anatomy-raw'
def digest(path):
 h=hashlib.sha256()
 with path.open('rb') as f:
  for block in iter(lambda:f.read(1024*1024),b''): h.update(block)
 return h.hexdigest()
for source in json.loads((ROOT/'scripts/anatomy/sources.json').read_text())['files']:
 target=RAW/source['path'];target.parent.mkdir(parents=True,exist_ok=True)
 if not target.exists():
  temporary=target.with_suffix(target.suffix+'.download')
  print('Download',source['url'],flush=True)
  urllib.request.urlretrieve(source['url'],temporary)
  if digest(temporary)!=source['sha256']: raise RuntimeError('Source checksum mismatch: '+str(temporary))
  temporary.replace(target)
 if digest(target)!=source['sha256']: raise RuntimeError('Modified raw source: '+str(target))
 if target.name=='BodyParts3D_3.0_obj_95.zip':
  dest=(RAW/'bodyparts3d-v3/obj').resolve()
  with zipfile.ZipFile(target) as archive:
   for entry in archive.infolist():
    output=(dest/entry.filename).resolve()
    if not output.is_relative_to(dest):raise RuntimeError('Unsafe ZIP path')
    if not output.exists():archive.extract(entry,dest)
(RAW/'research').mkdir(exist_ok=True)
print('Pinned anatomy sources verified.')
