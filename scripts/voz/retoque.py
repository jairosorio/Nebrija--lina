from motor import *
import sys,traceback
yo=int(sys.argv[1]); B=biblioteca()
for i,o in enumerate(sorted(glob.glob('sal/r/*.mp4')+glob.glob('sal/v/*.mp4'))):
    n=o.replace('sal/','nuevo/',1)
    if i%2!=yo or os.path.exists(n): continue
    try: rehacer(o,n+'.t.mp4',B,**(dict(crf='27',mr='650k') if '/v/' in o else {})); os.rename(n+'.t.mp4',n)
    except Exception: print('ERROR',o,traceback.format_exc()[-400:],flush=True)
print('FIN',flush=True)
