import sys; sys.path.insert(0,'py')
import numpy as np,wave,json,glob
D=["El iPhone 14 es casi el mismo que el 13.","Misma pantalla, casi la misma cámara y casi la misma batería.","¿Y qué trae de nuevo?","Si usted choca, lo detecta y puede pedir ayuda.","El salto grande es el 15.","Cámara de 48 megapíxeles.","Y carga por USB-C.","Entonces, ¿cuál le conviene?","Para gastar menos, el 13.","Para mejores fotos, el 15.","¿Y el 14?","Solo si le sale casi al mismo precio que el 13.","Envíeselo a ese amigo que no se decide.","Y escríbanos: le decimos cuáles tenemos.","Bayol Cell.","Estamos en Santiago, Moca y Navarrete."]
gap=[.12,.2,.35,.15,.55,.3,.2,.35,.22,.22,.25,.18,.4,.4,.35,.25]
J=json.load(open('voz/em_alex.json')); sr=24000; t=0; tr=[];out=[]
for i,(d,j) in enumerate(zip(D,J)):
    w=wave.open(j['f']);x=np.frombuffer(w.readframes(1<<30),'<i2').astype(np.float32)/32768
    e=np.convolve(np.abs(x),np.ones(480)/480,'same'); k=np.where(e>.006)[0]; a=max(0,k[0]-600); b=min(len(x),k[-1]+1800); x=x[a:b].copy(); x[-400:]*=np.linspace(1,0,400)
    t+=gap[i]; ds=d.split(); ws=[[q[0],max(0,q[1]-a/sr),max(0,q[2]-a/sr)] for q in j['w']]; L=len(x)/sr
    if len(ws)==len(ds): st=[q[1] for q in ws]
    else:
        c=np.cumsum([0]+[len(q)+1 for q in ds]); st=[L*v/c[-1] for v in c[:-1]]
    st[0]=0; out.append(dict(s=round(t,3),e=round(t+L,3),w=[[q,round(t+min(v,L),3)] for q,v in zip(ds,st)],ok=len(ws)==len(ds)))
    tr.append((t,x)); t+=L
T=round(t+1.9,2); y=np.zeros(int(T*sr)+10,np.float32)
for s,x in tr: y[int(s*sr):int(s*sr)+len(x)]+=x
w=wave.open('voz.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());w.close()
json.dump(dict(T=T,L=out),open('tiempos.json','w'),ensure_ascii=False)
print(T)
for i,o in enumerate(out): print(i,o['s'],o['e'],o['ok'],' '.join(f"{a}@{b}" for a,b in o['w']))
