import numpy as np, wave
import os
os.makedirs("sfx",exist_ok=True);os.chdir("sfx")
SR=44100; rng=np.random.default_rng(7)
def save(name,x,st=None):
    x=np.asarray(x,dtype=np.float64)
    if x.ndim==1: x=np.stack([x,x],1)
    x=x/max(1e-9,np.abs(x).max())*0.9
    with wave.open(name+'.wav','wb') as w:
        w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
def t(d): return np.arange(int(SR*d))/SR
def onepole(x,a):
    y=np.zeros_like(x);acc=0.0
    for i,v in enumerate(x): acc+=a[i] if np.ndim(a) else a*(v-acc); acc=acc if np.ndim(a) else acc; y[i]=acc
    return y
def lp(x,fc):  # time-varying one-pole lowpass
    fc=np.broadcast_to(fc,x.shape);a=1-np.exp(-2*np.pi*fc/SR);y=np.empty_like(x);s=0.0
    for i in range(len(x)): s+=a[i]*(x[i]-s);y[i]=s
    return y
def bp(x,fc): return lp(x,fc*1.6)-lp(x,fc*0.6)
# boom: pitch-dropping sine + click
T=t(1.6);f=38+90*np.exp(-T*9);ph=2*np.pi*np.cumsum(f)/SR
boom=np.sin(ph)*np.exp(-T*2.6)+0.35*np.tanh(3*np.sin(ph))*np.exp(-T*6)
boom[:300]+=rng.standard_normal(300)*np.linspace(1,0,300)*0.8
save('boom',boom)
# whoosh: noise sweep, stereo pan
T=t(0.9);n=rng.standard_normal(len(T));env=np.sin(np.pi*np.clip(T/0.9,0,1))**2
fc=300+5000*np.sin(np.pi*T/0.9)**3;w=bp(n,fc)*env;pan=T/0.9
save('whoosh',np.stack([w*(1-pan*0.7),w*(0.3+pan*0.7)],1))
# riser: 2s noise + detuned saws rising
T=t(2.0);n=rng.standard_normal(len(T));fc=200+9000*(T/2)**2.5;env=(T/2)**2
f0=110*2**(T/2*2);saw=sum(((np.cumsum(f0*d)/SR)%1*2-1) for d in (1,1.007,0.993))/3
r=bp(n,fc)*env*1.2+lp(saw,fc)*env*0.5;r[-200:]*=np.linspace(1,0,200)
save('riser',r)
# glitch: stuttered, bitcrushed chunks
T=t(0.45);src=np.sin(2*np.pi*np.cumsum(220+880*rng.random(len(T))**8)/SR)+0.6*rng.standard_normal(len(T))
g=np.zeros_like(T);pos=0
while pos<len(T):
    L=int(SR*rng.choice([0.012,0.025,0.04]));seg=src[pos:pos+L].copy();seg=np.round(seg*4)/4
    if rng.random()<0.3: seg*=0
    g[pos:pos+L]=seg[:len(g[pos:pos+L])];pos+=L
g*=np.exp(-T*3);save('glitch',g)
# tick: short high click for typing
T=t(0.05);tick=np.sin(2*np.pi*3200*T)*np.exp(-T*140)+0.3*rng.standard_normal(len(T))*np.exp(-T*300);save('tick',tick)
# impact: noise burst through closing lowpass + boom
T=t(1.4);n=rng.standard_normal(len(T));imp=lp(n,200+8000*np.exp(-T*8))*np.exp(-T*4)*1.5
imp[:len(boom)]+=0 if False else 0
f=45+120*np.exp(-T*12);imp+=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-T*3)*1.2
save('impact',imp)
# reverse swell (for pre-drop)
T=t(1.0);n=rng.standard_normal(len(T));sw=lp(n,300+6000*(T/1.0)**2)*(T/1.0)**3;sw[-100:]*=np.linspace(1,0,100);save('swell',sw)
print('ok')
