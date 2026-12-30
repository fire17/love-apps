"""Usage from kit: uvx --with playwright python compare.py /path/to/agentwayz"""
from pathlib import Path
import json,os,sys,tempfile,time,statistics,subprocess
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
sys.path[:0]=[str(root/'tools'),str(root)]
from prove_atlas import serve,stop
from prove_phases import port

def measure(browser,url,wayz,i):
    p=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
    p.set_default_timeout(16000)
    p.on("pageerror",lambda e: print("error",str(e)[:120]))
    p.route('**/*',lambda route: route.continue_() if route.request.url.startswith(('file:','http://127.0.0.1:')) else route.abort())
    cd=p.context.new_cdp_session(p)
    cd.send('Performance.enable')
    def stats():return {m['name']:m['value'] for m in cd.send('Performance.getMetrics')['metrics']}
    p.goto(url)
    if wayz:
        p.wait_for_function("typeof app!=='undefined' && app.last?.g.places.size===5")
        p.keyboard.press('o')
    else:
        p.locator('.station').nth(4).wait_for()
        assert p.locator('.station').count()==5
    p.wait_for_timeout(1300)
    if i==0:p.screenshot(path='wayz-map.png' if wayz else 'canvas-map.png')
    p.evaluate("""()=>{window.intervalSamples=[]; window.activeTest=true;function frame(t){intervalSamples.push(t);if(window.activeTest)requestAnimationFrame(frame)}requestAnimationFrame(frame)}""")
    shifts=[]
    def center():
        return p.evaluate("() => app.last.cam.x*app.last.cam.k" if wayz else "() => document.querySelector('.station').getBoundingClientRect().x")
    before=stats()
    for _ in range(2):
        p.mouse.move(254,412)
        start=center()
        p.mouse.down()
        p.mouse.move(338,451,steps=16)
        shifts.append(abs(center()-start))
        assert shifts[-1]>45,shifts
        p.mouse.move(254,412,steps=16)
        p.mouse.up()
        p.wait_for_timeout(370)
    p.wait_for_timeout(850)
    after=stats()
    times=p.evaluate('()=>{window.activeTest=false;return window.intervalSamples}')
    dt=after['Timestamp']-before['Timestamp']
    out=dict(shifts=shifts,duration=dt,task_ms_per_second=1000*(after['TaskDuration']-before['TaskDuration'])/dt,heap_MiB=after['JSHeapUsedSize']/1048576,fps=1000*(len(times)-1)/(times[-1]-times[0]),intervals=[round(b-a,2) for a,b in zip(times,times[1:])])
    p.close()
    return out

with sync_playwright() as pw,tempfile.TemporaryDirectory(prefix='canvas-study-') as temp:
    home=Path(temp).resolve()
    env=dict(HOME=str(home),AGENTWAYZ_HOME=str(home/'.agentwayz'),CODEX_HOME=str(home/'.codex'),CLAUDE_CONFIG_DIR=str(home/'.claude'),WAYZ_PAGE=str(root/'agentwayz/page'))
    old=dict(os.environ);os.environ.update(env)
    from agentwayz import board
    assert home in board.HOME.parents
    t=time.time()-60
    board.put('flight','Player',[dict(op='map',title='Memory that forgets',goal='Respect deletion'),dict(op='crew',name='Player')],t=t)
    for j,(name,parents) in enumerate([('Facts',[]),('Index',[]),('Policy',[]),('Lookup',['facts','index']),('View',['policy','lookup'])]):
        board.put('flight','Player',[dict(op='place',title=name,id=name.lower(),after=parents)],t=t+j+1)
    board.put('flight','Player',[dict(op='drive',id='lookup',text='Read an owner')],t=t+20)
    address=port()
    server=serve(dict(os.environ),address)
    os.environ.clear();os.environ.update(old)
    try:
        urls={'Agent Wayz':f'http://127.0.0.1:{address}/app.html?streets#streets/live/flight','Love Architecture':Path('Love-Architecture-Canvas.html').resolve().as_uri()}
        browser=pw.chromium.launch(channel='chrome',headless=True,args=['--disable-background-networking'])
        data={name:[] for name in urls}
        for i in range(6):
            for name in list(urls)[::1 if i%2==0 else -1]:
                result=measure(browser,urls[name],name=='Agent Wayz',i)
                data[name].append(result)
                print(name,i,result['fps'],result['task_ms_per_second'],flush=True)
        med={name:[round(statistics.median(r[key] for r in trials),1) for key in ['fps','task_ms_per_second','heap_MiB']] for name,trials in data.items()}
        msg='Six trials per app in Chrome. Same five-node shape and two drag gestures. Median callback FPS, main-thread task ms/s and JS heap MiB were '+', '.join(map(str,med['Agent Wayz']))+' for Agent Wayz and '+', '.join(map(str,med['Love Architecture']))+' for Love. Wayz displays a synthetic session. Love displays an XO graph. Use this as an interaction comparison only.'
        Path('wayz.json').write_text(json.dumps(dict(summary=msg,chrome=browser.version,agentwayz=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip(),medians=med,raw=data),indent=2))
        browser.close()
    finally:stop(server)

