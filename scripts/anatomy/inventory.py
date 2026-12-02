"""Read-only inventory of downloaded research anatomy; no source modifications."""
import pathlib, json, re, struct, collections, hashlib
ROOT=pathlib.Path(__file__).resolve().parents[2]
raw=ROOT/'assets/anatomy-raw'
names=dict(line.strip().split('\t',1) for line in (raw/'bodyparts3d-v3/parts_list_e.txt').read_text().splitlines()[1:] if '\t' in line)
records=[]
for path in sorted((raw/'bodyparts3d-v3/obj').rglob('*.obj')):
    text=path.read_text()
    def header(key):
        match=re.search(r'^# '+key+r' : (.+)$',text,re.M)
        return match.group(1).strip() if match else None
    records.append(dict(file=path.name,path=str(path.relative_to(ROOT)).replace('\\','/'),name=names.get(path.stem),concept=path.stem,vertices=text.count('\nv '),triangles=text.count('\nf '),normals=text.count('\nvn '),uv=text.count('\nvt '),bytes=path.stat().st_size))
(raw/'research/male-objects.json').write_text(json.dumps(records,indent=2))
print('Male',len(records),'objects;',sum(r['triangles'] for r in records),'triangles')
with (raw/'hra-female/source.glb').open('rb') as f:
    header=f.read(20); data=json.loads(f.read(struct.unpack_from('<I',header,12)[0]))
nodes=data['nodes']
def walk(i,path):
    n=nodes[i]; path=path+[n.get('name',str(i))]
    if 'mesh' in n:
        m=data['meshes'][n['mesh']]
        tris=sum(data['accessors'][p['indices']]['count']//3 if 'indices' in p else data['accessors'][p['attributes']['POSITION']]['count']//3 for p in m['primitives'])
        yield dict(index=i,name=n.get('name'),path=path,triangles=tris)
    for child in n.get('children',[]): yield from walk(child,path)
female=[r for i in data['scenes'][0]['nodes'] for r in walk(i,[])]
(raw/'research/female-objects.json').write_text(json.dumps(female,indent=2))
print('Female',len(female),'mesh nodes;',sum(r['triangles'] for r in female),'triangles')
for r in female:
    if any(s in r['name'].lower() for s in ['skin','appendix','colon','jejunum','ileum','gallbladder']): print(r['name'],r['triangles'])
