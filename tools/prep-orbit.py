"""Bake original connected components into sanitized GLB vertex labels + tiny center tables.
Run once on optimized display models, never engineering source. Idempotent.
"""
import itertools, json, struct, pathlib, math, sys
def bake(p):
 data=p.read_bytes()
 offs=20+struct.unpack_from('<I',data,12)[0]
 j=json.loads(data[20:offs]); binary=bytearray(data[offs+8:]); total=0
 if 'orbitCenters' in j['meshes'][0]['primitives'][0].get('extras',{}):return
 for mesh in j['meshes']:
  for primitive in mesh['primitives']:
   def read(k):
    a=j['accessors'][k]; v=j['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0)
    fmt='<'+{'SCALAR':'','VEC3':'3'}[a['type']]+{5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']]
    stride=v.get('byteStride',struct.calcsize(fmt))
    return [struct.unpack_from(fmt,binary,off+i*stride) for i in range(a['count'])]
   pos=read(primitive['attributes']['POSITION']);inds=[x[0] for x in read(primitive['indices'])];parent=list(range(len(pos)));seen={}
   def root(x):
    while x!=parent[x]:parent[x]=parent[parent[x]];x=parent[x]
    return x
   def join(a,b):parent[root(b)]=root(a)
   for i,pt in enumerate(pos):
    key=tuple(math.floor(n*1e5+.5) for n in pt);join(seen.setdefault(key,i),i)
   for a,b,c in zip(inds[::3],inds[1::3],inds[2::3]):join(a,b);join(a,c)
   bounds={}; ids={}; vid=[]
   for i,pt in enumerate(pos):
    r=root(i);vid.append(ids.setdefault(r,len(ids)));lo,hi=bounds.setdefault(r,(list(pt),list(pt)))
    for k in range(3):lo[k]=min(lo[k],pt[k]);hi[k]=max(hi[k],pt[k])
   centers=[[round((a+b)*.5,5) for a,b in zip(lo,hi)] for lo,hi in bounds.values()];n=len(centers);total+=n
   # CAD surface islands are largely contiguous in the existing vertex order.
   # RLE fits in a few dozen entries instead of transmitting four bytes per vertex.
   runs=[(key,len(list(items))) for key,items in itertools.groupby(vid)]
   primitive.setdefault('extras',{}).update(orbitCenters=centers,orbitRuns=[v for pair in runs for v in pair])
 j['buffers'][0]['byteLength']=len(binary);s=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();s+=b' '*(-len(s)%4)
 p.write_bytes(b'glTF'+struct.pack('<II',2,28+len(s)+len(binary))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
 print(p.name,total,(p.stat().st_size-len(data)))
for p in pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'assets/models').glob('*.glb'):bake(p)
