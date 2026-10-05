# Builds a reel's sound from its episode spec: swipes on whips, key ticks under every word, a hit on the strike,
# the product's own story sound under video shots, and the chime on the end card. Licensed SFX only.
import json,sys,wave,subprocess,random,numpy as np
ep_dir=sys.argv[1];SFX=sys.argv[2];R=48000;random.seed(11)
e=json.load(open(f"{ep_dir}/episode.json"));t=0
for s in e['shots']:s['a']=t;s['b']=t+s['len'];t+=s['len']
D=t
def load(p):
  w=wave.open(p);a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
  return a.reshape(-1,2) if w.getnchannels()==2 else np.stack([a,a],1)
import os
# The cut clips live in the scratchpad; if a fresh container lost them, cut them again from the product's own sprite.
SPRITE={'tick1':[.05,.112],'tick2':[.332,.117],'tick3':[.619,.122],'tick4':[.911,.097],'tick5':[1.178,.07],'tick6':[1.418,.077],'arrive1':[1.6651,.51],'arrive2':[2.3451,.51],'arrive3':[3.0251,.51],'depart':[3.7051,.93],'land':[4.8051,.33],'complete':[5.3051,2.03],'reveal':[7.5051,3.63]}
os.makedirs(f"{SFX}/cut",exist_ok=True)
for k,(o,l) in SPRITE.items():
  if not os.path.exists(f"{SFX}/cut/{k}.wav"):subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(o),'-t',str(l),'-i','/home/user/Archie-and-Anie/public/sfx/story.mp3','-ar',str(R),'-ac','1',f"{SFX}/cut/{k}.wav"],check=True)
C={k:load(f"{SFX}/cut/{k}.wav") for k in ['tick1','tick2','tick3','tick4','tick5','tick6','arrive1','arrive2','arrive3','depart','land','complete','reveal']}
out=np.zeros((int(D*R)+R,2),np.float32)
def put(k,at,g=1.,pan=0.,boost=2.0):
  s=C[k] if isinstance(k,str) else k;i=int(at*R)
  if i<0:s=s[-i:];i=0
  n=min(len(s),len(out)-i);l,r=1-max(pan,0),1+min(pan,0)
  out[i:i+n,0]+=s[:n,0]*g*l*boost;out[i:i+n,1]+=s[:n,1]*g*r*boost
def tick(at,g=.5):put(random.choice(['tick1','tick2','tick3','tick4','tick5','tick6']),at,g*random.uniform(.8,1.1),random.uniform(-.35,.35))
def nwords(h):return len([w for w in h.replace('<br>',' ').split(' ') if w])
for i,s in enumerate(e['shots']):
  a=s['a'];enter=s.get('enter','whip')
  if i>0 and enter=='whip':put('depart',a-.14,.7,(-.3,.3)[i%2])
  if enter=='punch':put('arrive2',a,.7);put('land',a+.02,.5)
  if s['type']=='text':
    if s.get('kicker'):
      for k in range(nwords(s['kicker'])):tick(a+.05+k*.07,.6)
    for k in range(nwords(s['lines'])):tick(a+.12+k*.07,.75)
    if 'strike' in s:x=a+s['strike'];put('depart',x-.08,.35);put('land',x+.18,1.0);put('arrive1',x+.2,.7)
    if s.get('after'):
      for k in range(nwords(s['after'])):tick(a+s.get('afterAt',1)+k*.07,.6)
  if s.get('head'):
    put('arrive3',a+.1,.25)
    for k in range(nwords(s['head'])):tick(a+.18+k*.07,.45)
  # Footage without its own sound (a screencast) keeps only the cut's SFX.
  if s['type']=='video' and 'Audio:' in subprocess.run(['ffmpeg','-hide_banner','-i',s['src']],capture_output=True,text=True).stderr:
    sp=s.get('speed',1);tmp=f"{ep_dir}/.shot{i}.wav"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(s['from']),'-t',str(s['len']*sp),'-i',s['src'],'-vn','-ac','2','-ar',str(R),'-af',f'atempo={sp}','-c:a','pcm_s16le',tmp],check=True)
    v=load(tmp);f=int(.12*R);v[:f]*=np.linspace(0,1,f)[:,None];v[-f:]*=np.linspace(1,0,f)[:,None];put(v,a,.9,boost=1)
  if s['type']=='end':
    put('complete',a+.1,.9);put('land',a+.3,.3);put('arrive3',a+1.0,.55)
out=out[:int(D*R)];f=int(.5*R);out[-f:]*=np.linspace(1,0,f)[:,None];out=np.tanh(out*1.1)/1.1
w=wave.open(f"{ep_dir}/mix.wav",'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(out,-1,1)*32767).astype(np.int16).tobytes());w.close()
print('mix',round(D,2))
