# Builds the soundtrack: two sections of the 120 BPM track cut on bar lines, plus every cue from the page.
import json,subprocess,sys
cues=json.load(open('out/cues.json'));dur=cues['duration'];cues=cues['cues']
files={'tick':'sfx/tick.wav','click':'sfx/click.wav','glitch':'sfx/glitch.wav','boom':'sfx/boom.wav','riser':'sfx/riser.wav','impact':'sfx/impact.wav','sparkle':'sfx/sparkle.wav','whoosh':'sfx/whoosh.wav','swell':'sfx/swell.wav','swipe':'sfx/swipe.wav','popwin1':'sfx/popwin1.wav','popwin2':'sfx/popwin2.wav','success1':'sfx/success1.wav','success2':'sfx/success2.wav','success3':'sfx/success3.wav'}
# risers and swells end on the hit: shift them so their tail lands at cue time + their length
LEN={}
used=sorted({c['s'] for c in cues});idx={s:i+1 for i,s in enumerate(used)}
args=['ffmpeg','-loglevel','error','-y','-i','music/funky.mp3']
for s in used:args+=['-i',files[s]]
count={s:sum(1 for c in cues if c['s']==s) for s in used}
f=[]
beat0=0.115  # first downbeat in the track
f.append(f"[0:a]atrim=start={beat0}:end={beat0+24},asetpts=PTS-STARTPTS,afade=t=out:st=23.985:d=0.015[ma]")
f.append(f"[0:a]atrim=start={beat0+108}:end={beat0+108+dur-24+0.5},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.012,afade=t=out:st={dur-24-1.8}:d=1.8[mb]")
f.append("[ma][mb]concat=n=2:v=0:a=1,volume=-3dB[music]")
for s in used:f.append(f"[{idx[s]}:a]aformat=sample_rates=44100:channel_layouts=stereo,asplit={count[s]}"+''.join(f"[{s}{i}]" for i in range(count[s])) if count[s]>1 else f"[{idx[s]}:a]aformat=sample_rates=44100:channel_layouts=stereo[{s}0]")
k={s:0 for s in used};labels=[]
for j,c in enumerate(cues):
 s=c['s'];t=max(0,c['t']-(LEN.get(s,0) if s in LEN else 0));ms=int(t*1000);lab=f"c{j}"
 f.append(f"[{s}{k[s]}]adelay={ms}|{ms},volume={c['g']}dB[{lab}]");k[s]+=1;labels.append(lab)
f.append(f"[music]{''.join(f'[{l}]' for l in labels)}amix=inputs={len(labels)+1}:normalize=0:dropout_transition=0,atrim=0:{dur},alimiter=limit=0.9:attack=3:release=60,loudnorm=I=-14:TP=-1.2:LRA=11[out]")
open('out/mix.txt','w').write(';\n'.join(f))
args+=['-filter_complex_script','out/mix.txt','-map','[out]','-c:a','aac','-b:a','256k','-ar','48000','out/audio.m4a']
subprocess.run(args,check=True);print('audio ok')
