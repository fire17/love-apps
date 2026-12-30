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
    parser.add_argument('op',choices='stage_checked stage observe recovery review promote read put pin unpin rollback stop'.split())
    parser.add_argument('argument',nargs='?',default='',help='Replay book for stage_checked or stage, path for observe, name for review, JSON array of path/value facts for put')
    parser.add_argument('--ticket',type=int,default=0,help='Proposal number for review and promote, active generation for rollback')
    parser.add_argument('--revision',type=int,help='One-based revision to stage. Defaults to last.')
    a=parser.parse_args()
    arg=a.argument
    if a.op in ['stage','stage_checked']:
        book=json.loads(Path(arg).read_text())
        if book['format']!='love.timeline/1':parser.error('Expected a Replay history')
        if a.revision is not None and not 1<=a.revision<=len(book['revisions']):parser.error('Invalid revision number')
        arg=book['revisions'][-1 if a.revision is None else a.revision-1]['design']
        if a.op=='stage_checked':
            arg={'timeline':book['timeline'],'design':arg}
        elif not request(a.socket,a.env,'observe',arg['plan']['output'])['ok']:
            parser.error('Select a running checked environment. Use stage_checked for its first release.')
    res=request(a.socket,a.env,a.op,arg,a.ticket)
    print(json.dumps(res,indent=2,ensure_ascii=False))
    raise SystemExit(0 if res['ok'] else 1)
