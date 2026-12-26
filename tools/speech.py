"""Render original Japanese prompts using HTS voice Mei (see CREDITS.md)."""
import json, re, pathlib, hashlib
import pyopenjtalk as jt, numpy as np, lameenc
P=pathlib.Path
D=P('assets/audio')
D.mkdir(exist_ok=True)
results={}
for text,sound in json.loads(P('.work/text.json').read_text('utf8')).items():
    # Preserve key readings that may be ambiguous without context.
    for word,yomi in [('林です','はやしです'),('朱鷺','とき'),('林さん','はやしさん'),('何で学校','なんで学校'),('行きは','ゆきは'),('一日中','いちにちじゅう'),('一日休','いちにち休'),('日本の','にほんの'),('日本へ','にほんへ'),('日本に','にほんに'),('一人で','ひとりで'),('一泊','いっぱく'),('何人','なんにん'),('一杯','いっぱい'),('二杯','にはい'),('一冊','いっさつ'),('二冊','にさつ'),('三冊','さんさつ'),('三本','さんぼん'),('一度','いちど'),('二度','にど'),('二回','にかい'),('一回','いっかい'),('三回','さんかい'),('一週間','いっしゅうかん'),('二週間','にしゅうかん'),('四時','よじ'),('七時','しちじ'),('九時','くじ')]:
        sound=sound.replace(word,yomi)
    sound=sound.replace('何ですか','なんですか').replace('辛い','からい').replace('日本人','にほんじん').replace('何も','なにも').replace('何時','なんじ')
    sound={'は':'ハ', 'へ':'ヘ', '歯':'ハ', '冊':'サツ', '二冊':'ニサツ'}.get(text,sound)
    key=hashlib.sha256(sound.encode()).hexdigest()[:12]
    path=D/(key+'.mp3')
    kana=jt.g2p(sound,kana=True)
    results[text]=[key,kana]
    if path.exists():continue
    wav,rate=jt.tts(sound,speed=.94)
    wav=np.asarray(wav,dtype=float)
    if abs(wav).max()<1: raise ValueError(text)
    nz=np.where(abs(wav)>abs(wav).max()*.01)[0]
    wav=wav[max(0,nz[0]-5000):nz[-1]+8200]
    pcm=np.int16(wav/abs(wav).max()*27700)
    enc=lameenc.Encoder()
    enc.set_bit_rate(64)
    enc.set_in_sample_rate(rate)
    enc.set_channels(1)
    enc.set_quality(3)
    path.write_bytes(enc.encode(pcm.tobytes())+enc.flush())
P('audio.js').write_text('const audioMap='+json.dumps(results,ensure_ascii=False,indent=None)+';\n','utf8')
print(len(results),'utterances')
