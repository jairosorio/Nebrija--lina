import cv2,numpy as np,subprocess,sys
R='/home/claude/repo/paginas/celular/lina/r/'
cam=cv2.imread('campus.jpg'); pu=cv2.imread('puerta.jpg')
PNG={}
def capa(k):
    if k not in PNG: a=cv2.imread(f'l_{k}.png',-1).astype(np.float32); PNG[k]=(a[...,:3],a[...,3:]/255)
    return PNG[k]
deg=np.clip((np.arange(1280)-360)/340,0,1)[:,None,None].astype(np.float32)
def corte(im,x,y,w):
    h=w*1280/720; M=np.float32([[720/w,0,-x*720/w],[0,1280/h,-y*1280/h]]); return cv2.warpAffine(im,M,(720,1280),flags=cv2.INTER_AREA if w>720 else cv2.INTER_CUBIC)
pf=cv2.GaussianBlur(pu,(0,0),5)
def poner(o,k,a=1.):
    c,m=capa(k); m=m*a; return o*(1-m)+c*m
def escena(k,t,d):
    u=min(1,max(0,t/d)); s=u
    if k=='campus':
        w=870; x=230+s*430; o=corte(cam,x,cam.shape[0]-w*1280/720-0 if w*1280/720<cam.shape[0] else 0,w).astype(np.float32); o=o*(1-.72*deg); return poner(o,'pie',min(1,max(0,(t-.3)/.5)))
    w=900-60*s; o=corte(pf,(1300-w)/2,30,w).astype(np.float32)*.36; o=o*(1-.3*deg); o[...,0]*=.72; o[...,1]*=.86
    if k=='cifras':
        a=[min(1,max(0,(t-z)/.4)) for z in (.1,1.3,3.0)]
        o=poner(o,'cif1',a[0]) if a[1]==0 else o
        if a[1]>0 and a[2]==0: o=poner(poner(o,'cif1',1-a[1]),'cif2',a[1]) if a[1]<1 else poner(o,'cif2')
        if a[2]>0: o=poner(poner(o,'cif2',1-a[2]),'cif3',a[2]) if a[2]<1 else poner(o,'cif3')
        return o
    return poner(o,k,min(1,t/.35))
P={'universidad':[('campus',2.9,7.2),('cifras',7.4,12.6),('elio',12.8,18.05),('empleo',21.6,27.6),('estre',31.2,35.8)],
'por-que-nebrija':[('empleo',6.5,11.7)],
'ventaja':[('campus',5.2,7.2),('empleo',7.35,10.8),('estre',11.0,15.9)],
'internacional':[('campus',1.0,5.95),('inter',6.2,9.15),('estre2',9.4,13.6)],
'confianza':[('campus',4.7,9.7)]}
D=.4
def hacer(n):
    v=cv2.VideoCapture(R+n+'.mp4'); sal=n+'-2.mp4'
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r','25','-i','-','-i',R+n+'.mp4','-map','0:v','-map','1:a','-c:a','copy','-c:v','libx264','-preset','slow','-crf','23','-maxrate','1000k','-bufsize','2000k','-pix_fmt','yuv420p','-movflags','+faststart',sal],stdin=subprocess.PIPE); i=0
    while True:
        k,f=v.read()
        if not k: break
        t=i/25; o=f.astype(np.float32)
        for e,a,b in P[n]:
            if a<=t<=b:
                g=escena(e,t-a,b-a); m=min(1,(t-a)/D,(b-t)/D); m=m*m*(3-2*m); o=o*(1-m)+g*m
        p.stdin.write(np.clip(o,0,255).astype(np.uint8).tobytes()); i+=1
    p.stdin.close(); p.wait(); print(n,i,i/25)
if __name__=='__main__':
    for n in sys.argv[1:] or P: hacer(n)
