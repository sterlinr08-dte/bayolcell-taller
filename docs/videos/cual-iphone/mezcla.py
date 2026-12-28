import json,subprocess,os
T=json.load(open('tiempos.json'));L=T['L'];D=T['T'];w=lambda i,k:L[i]['w'][k][1];s=lambda i:L[i]['s']
X='/root/.claude/skills/media-use/audio/assets/sfx/'
ch=w(3,2)+.34
ev=[('whoosh-short',w(0,6)-.12,.30),('pop',w(0,6),.55),('pop',w(1,0),.45),('whoosh-short',w(1,3)-.1,.28),('pop',w(1,3)+.1,.42),('click',w(1,8),.4),('pop',w(2,1),.42),('whoosh',s(3)-.8,.34),('impact-bass-1',ch-.02,.75),('pop',w(3,4)+.3,.5),('notification',w(3,7)-.1,.28),('whoosh-short',s(4)-.45,.34),('impact-bass-2',w(4,5)-.0,.8),('whoosh-short',s(5)-.1,.26),('click',w(5,2)+.12,.75),('click-soft',w(6,3)+.0,.8),('pop',w(6,3)+.06,.45),('whoosh-short',s(7)-.3,.3),('pop',w(8,1),.42),('pop',w(9,1),.42),('pop',w(10,0),.42),('click-soft',s(11)-.16,.4),('pop',w(11,6)+.35,.5),('whoosh-short',s(12)-.38,.2),('whoosh-short',s(12)+.75,.16),('pop',w(12,3)+.12,.55),('whoosh-short',s(13)-.4,.3),('pop',w(13,1),.42),('impact-bass-1',s(14)-.12,.2),('pop',w(15,2),.42),('pop',w(15,3),.42),('pop',w(15,5),.42)]
def pico(f):
    import array
    b=array.array('h',subprocess.run(['ffmpeg','-v','error','-i',X+f+'.mp3','-ac','1','-ar','8000','-f','s16le','-'],capture_output=True).stdout.__bytes__());m=max(map(abs,b));return next(i for i,v in enumerate(b) if abs(v)>=m*.85)/8000
P={f:pico(f) for f in {e[0] for e in ev}};print({k:round(v,2) for k,v in P.items()})
inp=['-i','voz.wav','-ss','0','-i','mus/NoFrillsSalsa.mp3'];f=[]
for i,(n,t,v) in enumerate(ev):
    inp+=['-i',X+n+'.mp3'];a=t-(P[n] if P[n]<.9 else .9);d=max(0,a);f.append(f"[{i+2}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start={max(0,-a):.3f}:duration=2.2,asetpts=PTS-STARTPTS,volume={v},adelay={int(d*1000)}:all=1[e{i}]")
f.append("[0:a]aresample=48000,highpass=f=80,equalizer=f=3000:t=q:w=1.2:g=2.5,acompressor=threshold=0.1:ratio=3:attack=8:release=120:makeup=2,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,aformat=channel_layouts=stereo,asplit[v][k]")
f.append(f"[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{D},asetpts=PTS-STARTPTS,loudnorm=I=-22:TP=-3,aresample=48000,volume=1.0,afade=t=out:st={D-1.5}:d=1.5[m0];[m0][k]sidechaincompress=threshold=0.03:ratio=5:attack=30:release=350[m]")
f.append(''.join(f'[e{i}]' for i in range(len(ev)))+f"amix=inputs={len(ev)}:normalize=0[fx]");f.append(f"[v][m][fx]amix=inputs=3:normalize=0:duration=longest,atrim=0:{D},alimiter=limit=0.84:level=0,volume=1.1,alimiter=limit=0.86:level=0,volume=-1.6dB,apad,atrim=0:{D}[o]")
subprocess.run(['ffmpeg','-y','-v','error',*inp,'-filter_complex',';'.join(f),'-map','[o]','-ar','48000','film/assets/mezcla.wav'],check=True)
