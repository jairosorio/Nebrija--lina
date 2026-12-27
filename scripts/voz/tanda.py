from motor import *
import sys,traceback
yo=int(sys.argv[1]); L=json.load(open('lista.json')); B=biblioteca()
s=open('/home/claude/repo/paginas/celular/app.html').read(); dec=set(re.findall(r"\w+: '([^']*)'",re.search(r"const DECIDE = \{(.*?)\};",s)[1]))
J=[(x['f'],x['t'],{}) for x in L['largos']]+[('v/'+x['k'],x['t'],dict(crf='27',mr='650k')) for x in L['cortos'] if x['t'] not in dec and 'Hay 16' not in x['t']]
os.makedirs('sal/r',exist_ok=True); os.makedirs('sal/v',exist_ok=True)
for i,(f,t,k) in enumerate(J):
    o=f'sal/{f}.mp4'
    if i%2!=yo or os.path.exists(o): continue
    try: r=hacer(t,o+'.tmp.mp4',B,**k); os.rename(o+'.tmp.mp4',o); r['enc']=float(np.mean(r['enc'])); print(json.dumps(dict(f=f,**r),default=float,ensure_ascii=False),flush=True)
    except Exception: print('ERROR',f,traceback.format_exc()[-600:],flush=True)
print('FIN',len(J),flush=True)
