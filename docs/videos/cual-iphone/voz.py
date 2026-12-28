import sys; sys.path.insert(0,'py')
import wave,numpy as np
sys.path.insert(0,'py')
L=["El aifon catorce es casi el mismo que el trece.", "Misma pantalla, casi la misma cámara, y casi la misma batería.", "¿Y qué trae de nuevo?", "Si usted choca, lo detecta y puede pedir ayuda.", "El salto grande es el quince.", "Cámara de cuarenta y ocho megapíxeles.", "Y carga por u ese be ce.", "Entonces, ¿cuál le conviene?", "Para gastar menos, el trece.", "Para mejores fotos, el quince.", "¿Y el catorce?", "Solo si le sale casi al mismo precio que el trece.", "Envíeselo a ese amigo que no se decide.", "Y escríbanos: le decimos cuáles tenemos.", "Bayól Sel.", "Estamos en Santiago, Moca y Navarrete."]
v=sys.argv[1]
def save(i,x,sr):
    x=np.asarray(x,dtype=np.float32); w=wave.open(f'voz/{v}_{i:02d}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close(); return len(x)/sr
tot=0
if v.startswith('es_MX'):
    from piper import PiperVoice, SynthesisConfig
    p=PiperVoice.load(f'voz/{v}.onnx')
    for i,l in enumerate(L):
        a=np.concatenate([c.audio_float_array for c in p.synthesize(l,SynthesisConfig(length_scale=0.95))]); tot+=save(i,a,p.config.sample_rate)
else:
    from kokoro_onnx import Kokoro
    k=Kokoro('voz/kokoro.onnx','voz/voices.bin')
    for i,l in enumerate(L):
        a,sr=k.create(l,voice=v,speed=1.08,lang='es-419'); tot+=save(i,a,sr)
print(v,round(tot,1))
