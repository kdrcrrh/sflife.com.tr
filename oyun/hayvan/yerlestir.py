"""Üretilen figürleri oyuna koyar: python yerlestir.py (kukla/cikti ve hayvan/cikti -> assets, liste.json)"""
import json,os,sys
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));A=H+'/../app/src/main/assets/';K=H+'/../kukla/';C=os.environ.get('CIKTI',H+'/cikti')
sys.path[:0]=[H,K]
L=[x for x in json.load(open(A+'liste.json',encoding='utf-8')) if x['grup']!='hayvan']
from kukla import K as KISI
for x in L:
  ad=x['dosya'][2:-4]
  if x['dosya'][:2]!='k/' or os.path.exists(f'{K}kaynak/{ad}.png') or not os.path.exists(f'{K}cikti/{ad}.png'):continue
  im=Image.open(f'{K}cikti/{ad}.png');im.save(A+x['dosya'],optimize=True);x['boy']=round(im.height*KISI[ad.split('-')[0]]['olcek'])
from liste import HAYVAN
if all(os.path.exists(f'{C}/{a}.png') for a in HAYVAN):
  os.makedirs(A+'h',exist_ok=True)
  for a,c in HAYVAN.items():
    im=Image.open(f'{C}/{a}.png').convert('RGBA');k=min(1,380/max(im.size));im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS);im.save(f'{A}h/{a}.webp',quality=90,alpha_quality=95,method=6)
    L.append(dict(dosya=f'h/{a}.webp',grup='hayvan',boy=c['b']))
else:print('hayvan görselleri eksik, atlandı')
json.dump(L,open(A+'liste.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(L))
