import cv2,numpy as np,glob,sys,os
D='/home/claude/repo/paginas/celular/lina/'
v=cv2.VideoCapture(D+'escucha-media.mp4'); I=[]
while True:
    k,a=v.read()
    if not k: break
    I.append(cv2.cvtColor(cv2.resize(a,(180,320),interpolation=3),6).astype(float))
rep=I[0]; print('quieta: cuadros',len(I))
def mira(f):
    v=cv2.VideoCapture(f);F=[]
    while True:
        k,a=v.read()
        if not k: break
        F.append(cv2.cvtColor(cv2.resize(a,(180,320),interpolation=3),6).astype(float))
    d=[np.abs(F[i]-F[i-1]).mean() for i in range(1,len(F))]
    c=0
    for x in d[::-1]:
        if x<.12: c+=1
        else: break
    mx=0;r=0
    for x in d:
        r=r+1 if x<.12 else 0; mx=max(mx,r)
    m=min(np.abs(F[-1]-i).mean() for i in I[::10]); m0=min(np.abs(F[0]-i).mean() for i in I[::10])
    return round(m,1),c,round(m0,1),mx
if __name__=='__main__':
    H=[mira(D+'r/'+n+'.mp4') for n in ['online','dinero','titulo','g-ade','gracias']]; print('HeyGen (lejos del reposo al final, congelado al final, al inicio, congelado max)',H)
    fs=sorted(glob.glob('sal/r/*.mp4')+glob.glob('sal/v/*.mp4')); M=[mira(f) for f in fs]
    A=np.array(M); print(len(fs),'final lejos',np.percentile(A[:,0],[10,50,90]),'congelado final',np.percentile(A[:,1],[10,50,90]),'inicio',np.percentile(A[:,2],[10,50,90]),'congelado max',np.percentile(A[:,3],[10,50,90])); print('final malo',sum((A[:,0]>4)|(A[:,1]>5)))
