from pathlib import Path
import copy,json
base=Path('love/lab/designs')
base.mkdir(exist_ok=True)
def value(path,v,kind='input'):return dict(path=path,value=v,kind=kind,inputs=[])
def rule(path,kind,*refs):return dict(path=path,value='',kind=kind,inputs=list(refs))
def world(name,expected,**changes):return dict(name=name,expected=expected,facts=[dict(path=k,value=v) for k,v in changes.items()])
def draft(name,vision,expected,worlds,parts):
    return dict(vision=vision,plan=dict(name=name,output=parts[-1]['path'],expected=expected,parts=parts),worlds=worlds)
def book(name):return dict(format='love.workshop/1',title=name,revisions=[])
def step(o,d,label,why):
    o['revisions'].append(dict(title=label,note=why,design=copy.deepcopy(d)))
def save(o,slug):
    (base/(slug+'.json')).write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n')
b=book('Memory that forgets')
d=draft(b['title'],'Show the current project owner to an authorized reader. A correction must win immediately. A deletion must survive a stale wiki record.','Mira',[
world('New account','',**{'facts.owner':'','index.owner':''}),
world('Correction','Noor',**{'facts.owner':'Noor'}),
world('Access revoked','',**{'policy.read':'deny'}),
world('Deletion','',**{'facts.owner':''}),
world('Different alphabet','נועם',**{'facts.owner':'נועם'}),
world('Same facts again','נועם',**{'facts.owner':'נועם'})],
[value('facts.owner','Mira'),value('index.owner','Mira'),value('policy.read','allow'),value('wiki.lookup','Mira','mock'),rule('view.owner','first','wiki.lookup')])
step(b,d,'Sketch the missing reader','I gave the wiki a plausible answer so I could exercise the whole screen. The fixed response leaks an old name when access changes.')
d['plan']['parts'][-1]=rule('view.owner','visible','policy.read','wiki.lookup')
step(b,d,'Enforce visibility','I put a permission check on the output. The access test passes. A mock still hides changes to the source of truth.')
d['plan']['parts'][3]=rule('wiki.lookup','first','facts.owner','index.owner')
step(b,d,'Replace the mock','I connected the real input and the old index. Corrections win, but clearing the owner exposes the stale index. Select Deletion to reproduce it.')
d['plan']['parts'][3]=rule('wiki.lookup','first','facts.owner')
step(b,d,'Make deletion final','I removed the unsafe fallback from the lookup. The index remains available for inspection. A missing authoritative owner now stays empty.')
save(b,'memory')
b=book('Checkout after a lost reply')
d=draft(b['title'],'After a lost reply, show the recorded receipt before consulting inventory. Never propose a second capture when a receipt exists.','Reserve',[
world('Lost response','Receipt',**{'order.receipt':'R-7','stock.available':'false'}),
world('Retry while stocked','Receipt',**{'order.receipt':'R-7'}),
world('Sold out','Sold out',**{'stock.available':'false'}),
world('Private receipt','Denied',**{'order.receipt':'R-7','policy.owner':'false'}),
world('Another buyer','Denied',**{'policy.owner':'false'})],
[value('order.receipt',''),value('stock.available','true'),value('policy.owner','true'),value('action.start','Reserve'),value('action.empty','Sold out'),value('action.receipt','Receipt'),value('action.deny','Denied'),rule('inventory.next','choose','stock.available','action.start','action.empty'),rule('view.next','first','inventory.next')])
step(b,d,'Try inventory first','I started with the decision a new customer needs. When a customer retries, this rule loses a valid receipt.')
d['plan']['parts'][-1:]=[rule('receipt.found','present','order.receipt'),rule('order.next','choose','receipt.found','action.receipt','inventory.next'),rule('view.next','first','order.next')]
step(b,d,'Recover the receipt','I made the receipt take priority over stock. This exposes the missing ownership check.')
d['plan']['parts'][-1]=rule('view.next','choose','policy.owner','order.next','action.deny')
step(b,d,'Check ownership first','I put the ownership check at the boundary. These tests model decisions. No payment or reservation is sent.')
save(b,'checkout')
b=book('Should Love ship?')
d=draft(b['title'],'Keep the worldwide performance claim on hold until correctness, platform coverage and independent performance evidence all pass.','Hold',[
world('All evidence supplied','Publish',**{'proof.platforms':'true','proof.speed':'true'}),
world('Fast on one machine','Hold',**{'proof.speed':'true'}),
world('Coverage without speed','Hold',**{'proof.platforms':'true'}),
world('Broken compiler','Hold',**{'proof.compiler':'false','proof.platforms':'true','proof.speed':'true'}),
world('Failing runtime','Hold',**{'proof.runtime':'false','proof.platforms':'true','proof.speed':'true'})],
[value('proof.compiler','true'),value('proof.runtime','true'),value('proof.platforms','false'),value('proof.speed','false'),value('label.ship','Publish'),value('label.hold','Hold'),rule('proof.enough','all','proof.compiler','proof.runtime'),rule('verdict','choose','proof.enough','label.ship','label.hold')])
step(b,d,'Challenge a green test suite','I modeled our own decision from the 71b4369 records. Passing the selected tests alone gives a false positive. The missing platforms and uncertain timings matter.')
d['plan']['parts'][-2]['inputs'].append('proof.platforms')
step(b,d,'Require platform evidence','Complete coverage alone still says nothing about speed. The coverage-only World catches that mistake.')
d['plan']['parts'][-2]['inputs'].append('proof.speed')
step(b,d,'Separate speed from correctness','I required all four checks. The current evidence says Hold. Positive cases are hypothetical inputs for testing the rule.')
save(b,'release')
