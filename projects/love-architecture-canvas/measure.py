"""Paired native wall time. Both products run every example transition in each pass."""
from oracle import designs,transitions,native,encode
import json,time,random,statistics as st,platform,os,hashlib
from pathlib import Path
requests=[encode(q) for d in designs() for q in transitions(d)]
tools=['stock','fork']
drivers={name:native(name) for name in tools}
baseline=[drivers['stock'](q) for q in requests]
assert all(drivers['fork'](q)==r for q,r in zip(requests,baseline))
record=dict(platform=platform.platform(),count=len(requests),initial_load=os.getloadavg(),seed=97134,sha256={name:hashlib.sha256(Path('bin',name,'workbench.dylib').read_bytes()).hexdigest() for name in tools},pairs=[])
rng=random.Random(record['seed'])
for i in range(16):
    order=tools[::1 if i%2==0 else -1]
    seq=list(range(len(requests)))
    rng.shuffle(seq)
    buffers=[requests[j] for j in seq]
    entry=dict(order=order)
    for tool in order:
        invoke=drivers[tool]
        start=time.perf_counter_ns()
        results=[invoke(data) for data in buffers]
        duration=time.perf_counter_ns()-start
        assert all(reply==baseline[j] for j,reply in zip(seq,results))
        entry[tool]=duration
        del results
    record['pairs'].append(entry)
record['final_load']=os.getloadavg()
summaries={name:round(st.median(e[name] for e in record['pairs'])/len(requests)/1000,3) for name in tools}
record['median_batch_us_per_request']=summaries
print('16 pairs x',len(requests),'transitions. Median batch time in us per call',summaries)
print('Equal native products:',len(set(record['sha256'].values()))==1)
Path('paired.json').write_text(json.dumps(record,indent=2)+'\n')
