"""Reproduce craft-families.json from external snapshots (offline, no CI downloads).
Place the files below in a directory, using the URLs in the manifest:
guarantee-coe.json, guarantee-coe-en.json, guarantee-repoe-mods.json,
guarantee-repoe-ru.json, guarantee-repoe-bases.json.
Run: python3 src/features/crafting/generate-family-audit.py /path/to/snapshots
The full external datasets are deliberately not vendored.
"""
import json,re,collections,sys,hashlib
from pathlib import Path
source=Path(sys.argv[1])
data=Path(__file__).parent/'data'

j=json.loads(open(source/'guarantee-coe.json').read()[8:].rstrip(';')); l=json.loads(open(source/'guarantee-coe-en.json').read()[8:].rstrip(';'))
r=json.load(open(source/'guarantee-repoe-mods.json'));ru=json.load(open(source/'guarantee-repoe-ru.json'))
rb=json.load(open(source/'guarantee-repoe-bases.json')); sim=json.load(open(data/'craft-sim.json'))
byid={i['id']:i for i in j['mods']['entries']}; gg={i['id']:i for i in j['modgroups']['entries']}; ff={i['id']:i['key'] for i in j['families']['entries']}; itemids={i['id']:i for i in j['items']['entries']}
ess={l[e['label']]: e for e in j['essences']['entries']}
def shape(v):
 return tuple(sorted(' '.join(re.sub(r'\[(?:[^\]|]*\|)?([^\]]*)\]',r'\1',p).lower().replace('—','-').replace('–','-').split()) for p in v.splitlines()))
def family(mid):
 m=byid[mid]; g=gg[m['group']]; return sorted(ff[x] for x in g['families'])
def modinfo(mid):
 m=byid[mid]; md=r.get(m['key'],{}); return [m['key'],md.get('text'),md.get('groups'),family(mid),gg[m['group']]['type'],md.get('generation_type')]
out=[]
for e in sim['essences']:
 name=e['name']; ce=ess.get(name); byclass=j['essences']['byessences'].get(str(ce['id']),{}) if ce else {}; mids=list(set(mid for ms in byclass.values() for mid in ms))
 for effect in e['effects']:
  exact=[mid for mid in mids if byid[mid]['key'] in r and shape(r[byid[mid]['key']]['text'] or '')==shape(effect['text'])]
  if exact: 
   same=[mid for mid in exact if sorted(r[byid[mid]['key']]['groups'])==family(mid) and gg[byid[mid]['group']]['type']==(1 if r[byid[mid]['key']]['generation_type']=='prefix' else 2)]
   if not same: print('DISAGREE',name,effect['on'],exact)
  else: 
   same=[]
   print('NO EXACT',name,effect['on'])
  out.append((name,effect['on'],effect['text'],exact,same))
print('summary',len(out),sum(bool(x[3]) for x in out),sum(bool(x[4]) for x in out))
lookup=collections.defaultdict(list)
for m in j['mods']['entries']:
 if m['key'] not in r:continue
 md=r[m['key']]
 if md.get('domain') not in ('item','desecrated') or md.get('generation_type') not in ('prefix','suffix') or not md.get('text') or not md.get('groups'):continue
 if sorted(md['groups'])!=family(m['id']):continue
 lookup[(md['groups'][0],shape(md['text']),md['required_level'],'p' if md['generation_type']=='prefix' else 's')].append(m)
found=[]
for m in sim['mods']:
 a=lookup[(m['group'],shape(m['text']),m['level'],m['affix'])]
 gs={tuple(family(x['id'])) for x in a}
 if len(gs)==1 and len(next(iter(gs)))>1:found.append((m['group'],m['text'],next(iter(gs)),[x['key'] for x in a]))

# Map RePoE class names from game's CoE enum IDs. Shield families are all equal
# in any verified per-currency row; ambiguous differing candidates are refused.
localcls=sorted({b['cls'] for b in sim['bases']})
def actual_cls(x):
 x=j['enums']['classes'][int(x)]
 return 'Shield' if x in ('TowerShield','Targe','CrestShield') else x
rows=[]
for name,on,text,exact,same in out:
 ce=ess[name]
 ci=itemids[ce['item']]
 identity=rb.get(ci['key'],{}).get('name')==name
 byclass=j['essences']['byessences'][str(ce['id'])]
 classmap=collections.defaultdict(list)
 for c,mids in byclass.items():
  target=actual_cls(c)
  if target not in localcls:continue
  for mid in mids:
   if mid in same:
    raw=r[byid[mid]['key']]
    classmap[target].append(dict(id=byid[mid]['key'],coeId=mid,groups=raw['groups'],ruAvailable=bool(ru.get(byid[mid]['key'],{}).get('text')),affix='p' if raw['generation_type']=='prefix' else 's'))
 verified={}
 for c,opts in sorted(classmap.items()):
  unique=list({o['id']:o for o in opts}.values())
  if identity and len({(tuple(sorted(o['groups'])),o['affix']) for o in unique})==1:
   verified[c]=unique
 legacy=next(x for e in sim['essences'] if e['name']==name for x in e['effects'] if x['on']==on and x['text']==text)
 rows.append(dict(currency=name,on=on,text=text,legacyGroup=legacy['group'],status='verified' if verified else 'unverified',classes=verified, sourceClasses=sorted(actual_cls(c) for c,mids in byclass.items() if any(mid in exact for mid in mids)), candidates=[byid[mid]['key'] for mid in (same or exact or sorted({mid for ms in byclass.values() for mid in ms}))] if not verified else [], source=f"https://poe2db.tw/us/{name.replace(' ','_').replace(chr(39),'')}"))
nat=[]
for group,text,groups,ids in found:
 mod=next(m for m in sim['mods'] if m['group']==group and m['text']==text)
 nat.append(dict(group=group,text=text,groups=groups,affix=mod['affix'],level=mod['level'],ids=ids))
unverified_multi=[]
multi=[(k,v) for k,v in r.items() if len(v.get('groups',[]))>1]
for m in sim['mods']:
 a=[(k,md) for k,md in multi if md['groups'][0]==m['group'] and md['required_level']==m['level'] and shape(md.get('text') or '')==shape(m['text'])]
 if a and not any(n['group']==m['group'] and n['text']==m['text'] for n in nat):unverified_multi.append(dict(group=m['group'],text=m['text'],ids=[x[0] for x in a]))
meta=dict(schema=1,patch='1.0.1.1',checked='2027-01-02',sources=['https://beta.craftofexile.com/json/poe2/1.0.1.1/data.json?v=1798743863','https://beta.craftofexile.com/json/poe2/1.0.1.1/localization/english.json?v=1798743863','https://repoe-fork.github.io/poe2/mods.json','https://repoe-fork.github.io/poe2/Russian/mods.min.json','https://repoe-fork.github.io/poe2/base_items.json','https://poe2db.tw/us/Alloy','https://poe2db.tw/us/Essence'],effects=rows,natural=nat,naturalUnverified=unverified_multi)
meta['sourceSha256']={name:hashlib.sha256((source/name).read_bytes()).hexdigest() for name in ['guarantee-coe.json','guarantee-coe-en.json','guarantee-repoe-mods.json','guarantee-repoe-ru.json','guarantee-repoe-bases.json']}
(data/'craft-families.json').write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':'))+'\n')
print('verified',sum(x['status']=='verified' for x in rows),'unverified natural',unverified_multi)
