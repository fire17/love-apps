"""Local Workshop client. Protocol has no retry ledger. Never auto-retry a timeout."""
from pathlib import Path
import argparse,json,socket
def compact(data):
    return json.dumps(data,ensure_ascii=False,separators=(',',':'))
def request(addr,env,op,arg='',ticket=0):
    payload=dict(op=op,arg=arg if isinstance(arg,str) else compact(arg),ticket=ticket)
    if op!='stop':payload['env']=env
    data=((('@' if op!='stop' else '')+compact(payload))+'\n').encode()
    if len(data)>131073:raise ValueError('Frame exceeds 128 KiB')
    with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as s:
        s.settimeout(8);s.connect(str(addr));s.sendall(data)
        data=s.makefile('rb').readline()
        if not data:raise RuntimeError('Connection closed before acknowledgement. Check state before any retry.')
        return json.loads(data)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('socket')
    parser.add_argument('env')
    parser.add_argument('op',choices='stage review promote read put pin unpin rollback stop'.split())
    parser.add_argument('argument',nargs='?',default='',help='Workshop book for stage, name for review, JSON array of path/value facts for put')
    parser.add_argument('--ticket',type=int,default=0,help='Proposal number for review and promote, active generation for rollback')
    parser.add_argument('--revision',type=int,help='One-based revision to stage. Defaults to last.')
    a=parser.parse_args()
    arg=a.argument
    if a.op=='stage':
        book=json.loads(Path(arg).read_text())
        if book['format']!='love.workshop/1':parser.error('Expected Love Workshop file')
        if a.revision is not None and not 1<=a.revision<=len(book['revisions']):parser.error('Invalid revision number')
        arg=book['revisions'][-1 if a.revision is None else a.revision-1]['design']
    res=request(a.socket,a.env,a.op,arg,a.ticket)
    print(json.dumps(res,indent=2,ensure_ascii=False))
    raise SystemExit(0 if res['ok'] else 1)
