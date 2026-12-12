import numpy as np, subprocess, os
SR=48000; DUR=52.0; N=int(SR*DUR); rng=np.random.default_rng(1904)
sfx=np.zeros(N); events=[]
def add(sig,at,name):
    i=int(at*SR); j=min(N,i+len(sig)); sfx[i:j]+=sig[:j-i]; events.append(f"{at:.2f}s {name}")
def env(n,a=.01,d=.3):
    t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/d)
def whoosh(at,dur=1.1,vol=.5):
    n=int(SR*dur); x=rng.standard_normal(n)
    # simple one-pole lowpass sweep approximation via cumulative filtering in chunks
    y=np.zeros(n); a=np.linspace(.02,.35,n); acc=0.0
    for i in range(n): acc+=a[i]*(x[i]-acc); y[i]=acc
    e=np.sin(np.pi*np.arange(n)/n)**2; add(y*e*vol*2.2,at,'whoosh')
def ding(at,f=1320,vol=.32):
    n=int(SR*1.4); t=np.arange(n)/SR
    add((np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.01*t)+.22*np.sin(2*np.pi*f*2.99*t))*env(n,.004,.5)*vol,at,'ding')
def swell(at,dur=2.2,vol=.3):
    n=int(SR*dur); t=np.arange(n)/SR; e=np.sin(np.pi*t/dur)**2
    add((np.sin(2*np.pi*196*t)+np.sin(2*np.pi*294*t)+np.sin(2*np.pi*392*t))/3*e*vol,at,'swell')
def click(at,vol=.25):
    n=int(SR*.09); t=np.arange(n)/SR
    add(np.sin(2*np.pi*2100*t)*np.exp(-t/.018)*vol,at,'click')
for at in [7.2,11.8,19.8,26.8,30.6,38.6,46.6]: whoosh(at)
for at,f in [(1.0,1180),(20.9,1320),(35.1,1470)]: ding(at,f)
for at in [24.4,46.9]: swell(at)
for at in [5.0,12.9,17.3,31.7,39.2]: click(at)
# coded ambient pad, chord changes every 6.5s, kept ~22 dB under voice
pad=np.zeros(N); chords=[[110,164.8,261.6],[87.3,130.8,220],[98,146.8,246.9],[110,164.8,329.6]]
for ci in range(8):
    start=int(ci*6.5*SR); n=min(int(7.2*SR),N-start); t=np.arange(n)/SR
    e=np.minimum(1,t/1.6)*np.minimum(1,(7.2-t)/1.6)
    sig=sum(np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*f*2*t) for f in chords[ci%4])/4
    pad[start:start+n]+=sig*e*.16
def write_wav(path,x):
    import wave
    stereo=np.stack([x,x],axis=1); pcm=(np.clip(stereo,-1,1)*32767).astype('<i2')
    with wave.open(path,'wb') as w:
        w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm.tobytes())
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
write_wav('sfx-pad.wav',sfx+pad)
open('sfx-events.txt','w').write('\n'.join(events)+f"\n{len(events)} coded events + coded pad\n")
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i','voiceover.mp3','-i','sfx-pad.wav',
 '-filter_complex','[0:a]adelay=800|800,acompressor=threshold=-26dB:ratio=8:attack=2:release=120:makeup=10[vo];'
 '[1:a]volume=0.85[fx];[vo][fx]amix=inputs=2:duration=longest:normalize=0,atrim=0:52,'
 'afade=t=out:st=50.6:d=1.4[a]','-map','[a]','mix-pre.wav'],check=True)
import json
meas=subprocess.run(['ffmpeg','-hide_banner','-i','mix-pre.wav','-vn','-af','loudnorm=print_format=json','-f','null','-'],
 capture_output=True,text=True).stderr
m=json.loads(meas[meas.rindex('{'):meas.rindex('}')+1])
ln=(f"loudnorm=I=-14.5:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
    f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i','mix-pre.wav','-af',ln,
 '-c:a','libmp3lame','-b:a','192k','public/audio/roman.mp3'],check=True)
print(len(events),'events')
