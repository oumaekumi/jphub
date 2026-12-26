import pathlib, json,re
import lameenc,pyopenjtalk as jt, numpy as np
P=pathlib.Path
D=P('assets/prep')
out=D/'mock'
out.mkdir(exist_ok=True)
data=json.loads((D/'listening.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
def encode(x,path):
 if path.exists():return
 audio=[]
 for text in x:
  text=text.replace('一日券','いちにちけん').replace('林と申','はやしともう').replace('何時','なんじ').replace('四時','よじ').replace('七時','しちじ').replace('三十分','さんじゅっぷん').replace('二十分','にじゅっぷん').replace('十分もかか','じゅっぷんもかか')
  text=text.replace('一日あれば','いちにちあれば').replace('一日で','いちにちで').replace('一日遅い','いちにち遅い').replace('一日一','いちにち一')
  wav,rate=jt.tts(text,speed=.99)
  y=np.asarray(wav,dtype=float);y=np.int16(y/abs(y).max()*24500)
  audio.extend([y,np.zeros(int(rate*.24),dtype=np.int16)])
 enc=lameenc.Encoder();enc.set_bit_rate(64);enc.set_in_sample_rate(rate);enc.set_channels(1);enc.set_quality(4)
 path.write_bytes(enc.encode(np.concatenate(audio).tobytes())+enc.flush())
for i,items in enumerate(data):
 for j,(text,question,*opts) in enumerate(items):
  name=str(5-i)+'-'+str(j)
  if not text.startswith('@'):encode(([question,text,question] if len(opts)==4 else [text]),out/(name+'.mp3'))
  if len(opts)==3:
   for k,op in enumerate(opts):encode([op],out/(name+'-'+str(k)+'.mp3'))
 print(i,len(items),flush=True)
