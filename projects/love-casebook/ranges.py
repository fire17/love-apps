"""Check all takeover points using an independent simulator and each compiler's products."""
from pathlib import Path
import json,subprocess,sys
from oracle import trace,verdict
def main():
    report={}
    for p in sorted(Path('cases').glob('*.love.json')):
        c=json.loads(p.read_text())
        expected=[]
        for n in range(1,len(c['actions'])+1):
            r=dict(c,**{'from':n})
            expected.append(verdict(r,trace(r,True))[0])
        process=subprocess.run(['node','run.cjs',str(p),'--scan'],capture_output=True,check=False)
        assert process.returncode==(0 if expected[c['from']-1]==1 else 1)
        got=json.loads(process.stdout)
        assert got['statusAtEachStep']==expected
        stock=subprocess.run(['node','run.cjs',str(p),'--scan','--stock'],capture_output=True,check=False)
        assert stock.returncode==process.returncode and stock.stdout==process.stdout
        report[p.name]=dict(steps=len(expected),passed=expected.count(1),failed=expected.count(2),unchecked=expected.count(3),ranges=got['passingRanges'])
        print(p.name,report[p.name])
    Path('ranges.json').write_text(json.dumps(report,indent=2))
if __name__=='__main__': main()
