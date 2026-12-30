# Var olan karakterlerden yeni duruş ve ifade üretir (önden duran resim -> kukla).
import numpy as np, math, sys, os
from PIL import Image, ImageDraw, ImageFilter
Z=2; PX,PY=150,150   # büyütme, tuval payı
H=os.path.dirname(os.path.abspath(__file__))
K={
 'anne':dict(
  kol=[dict(poly=[(20,143),(33,150),(36,185),(33,220),(28,250),(25,285),(24,300),(24,345),(-3,345),(-3,200),(8,160)],bone=[(30,152),(16,225),(12,287),(14,336)]),
       dict(poly=[(150,143),(139,150),(136,185),(137,220),(143,250),(148,285),(147,300),(146,345),(178,345),(178,200),(166,160)],bone=[(143,152),(157,225),(161,287),(158,336)])],
  bacak=dict(kalca=312,diz=385,bilek=478,orta=86),yuz=dict(goz=[(67,59,11,9.5),(102,59,11,9.5)],kas=[(65,43.5,13,6),(103,43,13.5,6)],agiz=(84.5,91,22,10),mc=(84.5,91)),olcek=440/520),
 'baba':dict(
  kol=[dict(poly=[(30,140),(41,150),(43,180),(43.5,220),(43.5,260),(42,290),(41,300),(40,352),(2,352),(2,220),(18,160)],bone=[(37,154),(24,225),(23,292),(24,346)]),
       dict(poly=[(161,134),(161,140),(153,150),(152,180),(152,220),(155,260),(156,290),(156,300),(154,352),(199,352),(199,200),(186,134)],bone=[(157,154),(171,225),(174,292),(170,346)])],
  bacak=dict(kalca=312,diz=390,bilek=478,orta=98),yuz=dict(goz=[(80,61,9.5,9),(115,61,9.5,9)],kas=[(79,46,13.5,8),(117,46,14,8)],agiz=(97,91.6,20,4.6),mc=(97,92)),olcek=475/520),
 'zehra':dict(
  kol=[dict(poly=[(30,172),(38,180),(40,205),(39.5,232),(36,250),(30,280),(24,308),(26,330),(25,362),(-3,362),(-3,190),(16,180)],bone=[(33,184),(23,245),(13,305),(16,356)]),
       dict(poly=[(140,172),(134,180),(132,205),(132,232),(136,250),(141,280),(147,308),(145,330),(146,362),(175,362),(175,190),(156,180)],bone=[(139,184),(149,245),(158,305),(156,356)])],
  bacak=dict(kalca=404,diz=425,bilek=462,orta=87),yuz=dict(goz=[(60,89,14.5,11.5),(112,89,14.5,11.5)],kas=[(59,69,19,8.5),(115,69,18.5,8.5)],agiz=(87,124.5,26,8),mc=(87,124)),olcek=300/520),
}
def ornek(img,x,y):
  h,w=img.shape[:2]; x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=(x-x0)[...,None];fy=(y-y0)[...,None]
  def g(i,j):
    ok=(i>=0)&(i<w)&(j>=0)&(j<h); return img[np.clip(j,0,h-1),np.clip(i,0,w-1)]*ok[...,None]
  return (g(x0,y0)*(1-fx)+g(x0+1,y0)*fx)*(1-fy)+(g(x0,y0+1)*(1-fx)+g(x0+1,y0+1)*fx)*fy
def egri(p,n=260,yum=.22):
  # köşeleri yuvarlatılmış çizgi; kemik başına eşit örnek
  p=[np.array(a,float) for a in p]; out=[];m=n//(len(p)-1)
  for i in range(len(p)-1): out+= [p[i]+(p[i+1]-p[i])*t for t in np.linspace(0,1,m,endpoint=False)]
  out=np.array(out+[p[-1]]); k=int(m*yum)*2+1; q=np.pad(out,((k//2,k//2),(0,0)),'reflect',reflect_type='odd'); ker=np.hanning(k+2)[1:-1];ker/=ker.sum()
  return np.stack([np.convolve(q[:,i],ker,'valid') for i in (0,1)],1)
def uzat(c,a,b,n=30):
  d0=c[0]-c[3];d0/=np.hypot(*d0);d1=c[-1]-c[-4];d1/=np.hypot(*d1)
  return np.concatenate([[c[0]+d0*a*(1-i/n) for i in range(n)],c,[c[-1]+d1*b*(i+1)/n for i in range(n)]])
def normal(c):
  t=np.gradient(c,axis=0);t/=np.hypot(t[:,0],t[:,1])[:,None]+1e-9;return np.stack([-t[:,1],t[:,0]],1)
def cizgi_bukum(src,kay,hed,W,HH,a=14,b=8,gen=26,bas=0):
  A=uzat(egri(kay),a,b);B=uzat(egri(hed),a,b);NA,NB=normal(A),normal(B)
  out=np.zeros((HH,W,4)); xs=B[:,0]*Z;ys=B[:,1]*Z
  x0,x1=int(max(0,xs.min()-gen*Z)),int(min(W,xs.max()+gen*Z));y0,y1=int(max(0,ys.min()-gen*Z)),int(min(HH,ys.max()+gen*Z))
  gy,gx=np.mgrid[y0:y1,x0:x1]; P=np.stack([(gx+.5)/Z,(gy+.5)/Z],-1)
  en=np.full(gx.shape,1e9);idx=np.zeros(gx.shape,int)
  for i in range(len(B)):
    d=(P[...,0]-B[i,0])**2+(P[...,1]-B[i,1])**2;m=d<en;en[m]=d[m];idx[m]=i
  s=((P-B[idx])*NB[idx]).sum(-1);S=A[idx]+s[...,None]*NA[idx]
  r=ornek(src,S[...,0]*Z-.5,S[...,1]*Z-.5);gg=np.interp(idx,[0,30,60],[bas or gen,bas or gen,gen]);r[en>gg*gg]=0;out[y0:y1,x0:x1]=r;return out
def ust(a,b): # önceden çarpılmış alfa
  return b+a*(1-b[...,3:4])
def maske(poly,w,h,bul=.6):
  m=Image.new('L',(w,h));ImageDraw.Draw(m).polygon([(x*Z,y*Z) for x,y in poly],fill=255);return np.asarray(m.filter(ImageFilter.GaussianBlur(bul*Z)),float)/255
def doldur(rgb,m,it=500):
  # Laplace dolgu: maskeli yeri çevresindeki tenle kapatır
  ys,xs=np.where(m);y0,y1,x0,x1=ys.min()-2,ys.max()+3,xs.min()-2,xs.max()+3;r=rgb[y0:y1,x0:x1].copy();k=m[y0:y1,x0:x1]
  r[k]=r[~k].mean(0)
  for _ in range(it):
    o=(np.roll(r,1,0)+np.roll(r,-1,0)+np.roll(r,1,1)+np.roll(r,-1,1))/4;r[k]=o[k]
  rng=np.random.default_rng(3);rgb[y0:y1,x0:x1][k]=(r+rng.normal(0,.006,r.shape[:2])[...,None])[k]
def elips(w,h,cx,cy,rx,ry):
  gy,gx=np.mgrid[0:h,0:w];return (((gx+.5)/Z-cx)/rx)**2+(((gy+.5)/Z-cy)/ry)**2<1
def boya(rgb,ciz,bul=.35):
  h,w=rgb.shape[:2];q=3;L=Image.new('RGBA',(w*q,h*q),(0,0,0,0));ciz(ImageDraw.Draw(L),Z*q);L=L.resize((w,h),Image.LANCZOS).filter(ImageFilter.GaussianBlur(bul*Z))
  l=np.asarray(L,float)/255;a=l[...,3:4];c=np.where(a>.004,l[...,:3],0);rgb[:]=rgb*(1-a)+c*a
def yay(cx,cy,g,b,n=40): return [(cx+g*t,cy+b*(1-t*t)) for t in np.linspace(-1,1,n)]
def kalin(d,q,p,w,renk):
  # uçlara doğru incelen çizgi
  n=len(p)
  for i,(x,y) in enumerate(p):
    r=w*(.35+.65*math.sin(math.pi*(i+.5)/n))/2;d.ellipse([(x-r)*q,(y-r)*q,(x+r)*q,(y+r)*q],fill=renk)
def yuz(im,ad,ifade):
  if ifade=='mutlu':return im
  Y=K[ad]['yuz'];im=im.copy();rgb=im[...,:3];h,w=rgb.shape[:2]
  goz,kas,agiz,kaska={'uzgun':('acik','uzgun','uzgun',0),'saskin':('acik','yukari','o',0),'kizgin':('acik','kizgin','duz',0),
   'uyku':('kapali','ayni','ayni',0),'kirp':('kirp','ayni','ayni',0),'kahkaha':('gulen','yukari','acik',0),'dusun':('yana','tek','yan',0)}[ifade]
  if kas!='ayni':
    parc=[]
    for cx,cy,rx,ry in Y['kas']:
      m=elips(w,h,cx,cy,rx+2.5,ry+3.5);o=rgb.copy();doldur(rgb,m);fark=np.clip((rgb-o).max(-1)*4-.12,0,1)*m;parc.append((o,fark,cx,cy))
    for i,(o,a,cx,cy) in enumerate(parc):
      s=1 if i==0 else -1; aci,dy={'uzgun':(-16*s,-.5),'kizgin':(17*s,3.0),'yukari':(0,-4.5),'tek':((0,-5) if i else (6,1.5))}[kas]
      # ekran koordinatında döndür
      c,sn=math.cos(math.radians(aci)),math.sin(math.radians(aci));gy,gx=np.mgrid[0:h,0:w];x=(gx+.5)/Z-cx;y=(gy+.5)/Z-cy-dy
      sx=(c*x+sn*y+cx)*Z-.5;sy=(-sn*x+c*y+cy)*Z-.5
      L=ornek(np.concatenate([o*a[...,None],a[...,None]],-1),sx,sy);rgb[:]=rgb*(1-L[...,3:])+L[...,:3]
  for i,(cx,cy,rx,ry) in enumerate(Y['goz']):
    kap=goz in('kapali','gulen') or (goz=='kirp' and i==1)
    if kap:
      doldur(rgb,elips(w,h,cx,cy-.6,rx+3.2,ry+3.2),900);b=-ry*.75 if goz!='kapali' else ry*.55
      boya(rgb,lambda d,q:kalin(d,q,yay(cx,cy+(2.5 if b<0 else 0),rx*.88,b),2.6,(52,28,20,255)),.25)
    elif goz=='yana':
      m=elips(w,h,cx,cy,rx*.98,ry*.8);gy,gx=np.mgrid[0:h,0:w];u=np.clip(1-(((gx+.5)/Z-cx)/(rx*.98))**2-(((gy+.5)/Z-cy)/(ry*.85))**2,0,1)
      o=rgb.copy();rgb[:]=ornek(o,gx-2.6*Z*u**.6,gy+2.2*Z*u**.6)
  if agiz!='ayni':
    cx,cy,rx,ry=Y['agiz'];mx,my=Y['mc']
    doldur(rgb,elips(w,h,cx,cy,rx+1.5,ry+1.2),900);L=rx/26 if ad=='zehra' else rx/22;lip=(176,84,66,235);koyu=(98,38,30,255)
    if agiz=='uzgun':boya(rgb,lambda d,q:(kalin(d,q,yay(mx,my+4.0*L,12*L,-5*L),3.4*L,lip),kalin(d,q,yay(mx,my+3.0*L,13*L,-5*L),1.6*L,koyu)))
    if agiz=='duz':boya(rgb,lambda d,q:(kalin(d,q,yay(mx,my+2.4*L,10*L,-2.4*L),3.4*L,lip),kalin(d,q,yay(mx,my+1.4*L,11*L,-2.4*L),1.7*L,koyu)))
    if agiz=='yan':boya(rgb,lambda d,q:(kalin(d,q,[(mx+x*L,my+(1.8-x*.12)*L) for x in np.linspace(-6,10,40)],3.2*L,lip),kalin(d,q,[(mx+x*L,my+(.8-x*.12)*L) for x in np.linspace(-7,11,40)],1.6*L,koyu)))
    if agiz=='o':
      e=lambda d,q,x,y,a,b,c:d.ellipse([(x-a)*q,(y-b)*q,(x+a)*q,(y+b)*q],fill=c)
      boya(rgb,lambda d,q:(e(d,q,mx,my+2.5*L,6.8*L,7.6*L,lip),e(d,q,mx,my+2.3*L,5.2*L,6*L,(84,24,24,255)),e(d,q,mx,my+5.6*L,3.4*L,2.4*L,(196,88,84,255))))
    if agiz=='acik':
      g,b=16*L,13*L;ys=my-4*L if ad!='baba' else my-1.5
      sek=lambda k,bb:[(mx+g*k*t,ys+1.6*L*(1-t*t)) for t in np.linspace(-1,1,40)]+[(mx+g*k*t,ys+bb*(1-abs(t)**2.4)) for t in np.linspace(1,-1,40)]
      def c(d,q):
        s=lambda p:[(x*q,y*q) for x,y in p]
        d.polygon(s([(mx+(x-mx)*1.1,ys-1.3*L+(y-ys)*1.16) for x,y in sek(1,b)]),fill=lip);d.polygon(s(sek(1,b)),fill=(92,24,26,255))
        d.polygon(s([(mx+g*.62*t,ys+b*.97*(1-abs(t*.62)**2.4)) for t in np.linspace(-1,1,30)]+[(mx+g*.62*t,ys+b*(.74-.14*(1-t*t))) for t in np.linspace(1,-1,30)]),fill=(206,96,90,255))
        d.polygon(s([(mx+g*.88*t,ys+1.6*L*(1-t*t)+.5) for t in np.linspace(-1,1,30)]+[(mx+g*.88*t,ys+(1.4+3.4*(1-t*t))*L) for t in np.linspace(1,-1,30)]),fill=(250,246,240,255))
      boya(rgb,c)
  return im
def yon(a): a=math.radians(a);return np.array([math.sin(a),math.cos(a)]) # 0 aşağı, + sağa
def uret(ad,kol=None,ifade='mutlu',bacak=None,egim=0,on=(1,1)):
  """kol: [(omuz,dirsek,el) sol, sağ] mutlak açı; 0 aşağı, 90 dışa, 180 yukarı (iki yan için de dışa artı)"""
  k=K[ad];a=Image.open(f'{H}/kaynak/{ad}-ayakta.png').convert('RGBA')
  if ad=='baba': # eski kesimden kalan beyaz leke
    p=a.load()
    for y in range(462,482):
      for x in range(a.width):
        r,g,b,al=p[x,y]
        if (x<46 or x>78 and x<118 or x>150) and min(r,g,b)>205:p[x,y]=(0,0,0,0)
  w,h=a.size;n=np.asarray(a.resize((w*Z,h*Z),Image.LANCZOS),float)/255;n=yuz(n,ad,ifade)
  if ad!='zehra': # parmak arasında kalan beyaz zemin
    q=n[...,:3].min(-1);yy=np.arange(h*Z)/Z;xx=np.arange(w*Z)/Z;e=(yy[:,None]>(291 if ad=='anne' else 296))&(yy[:,None]<350)&((xx[None]<42)|(xx[None]>(146 if ad=='anne' else 154)))
    n[...,3]*=1-e*np.clip((q-.74)*8,0,1)
  if ad=='zehra': # yeşil kenar artığı
    g=n[...,1]-np.maximum(n[...,0],n[...,2]);m=g>.03;n[...,1][m]-=g[m]
  pm=n.copy();pm[...,:3]*=pm[...,3:]
  W,HH=(w+2*PX)*Z,(h+2*PY)*Z
  tuval=lambda z:np.pad(z,((PY*Z,PY*Z),(PX*Z,PX*Z),(0,0)))
  govde=pm;onde=[];arka=[]
  for i in (0,1):
    if not kol or kol[i] is None:continue
    m=maske(k['kol'][i]['poly'],w*Z,h*Z);A=pm*m[...,None]
    sil=m
    if ad=='zehra': # kol yalnız ten (kol ucu) ve kumaş (kısa kol); elbiseyi eline karıştırma
      yy=(np.arange(h*Z)/Z)[:,None];c=n[...,:3];ten=np.clip((c[...,0]-c[...,2]-.10)*9,0,1)
      ten=np.asarray(Image.fromarray((ten*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)),float)/255
      A=pm*(m*np.where(yy<228,1,ten))[...,None]
      A[(yy[:,0]>=230),:,:]*=1
      g_=np.asarray(Image.fromarray((ten*m*255).astype('uint8')).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1)),float)/255
      sil=np.where(yy<228,m,np.maximum(g_,m*(yy<250)))
    b=[np.array(q,float) for q in k['kol'][i]['bone']];s=-1 if i==0 else 1;hed=[b[0]+0]
    yuk=kol[i][0]>=70;gy,gx=np.mgrid[0:h*Z,0:w*Z]/Z;uz=np.hypot(gx-b[0][0],gy-b[0][1]);R0=13 if ad=='zehra' else 15
    omuz=np.clip(((22 if yuk else R0)-uz)*1.2,0,1);A=A*np.where((gy<b[0][1]+2),omuz,1)[...,None] # omuz başı gövdede de kalır
    if yuk or ad=='zehra':sil=np.asarray(Image.fromarray((sil*255).astype('uint8')).filter(ImageFilter.MaxFilter(5 if yuk else 3)),float)/255
    if ad=='zehra':sil=sil*(gy>=172)
    govde=govde*(1-sil*(1-(0 if yuk else omuz)))[...,None]
    ac=kol[i][:3];boyk=kol[i][3] if len(kol[i])>3 else (1,1)
    for j in range(3):hed.append(hed[-1]+yon(s*ac[j])*np.hypot(*(b[j+1]-b[j]))*(boyk[j] if j<2 else 1))
    Q=cizgi_bukum(tuval(A),[q+[PX,PY] for q in b],[q+[PX,PY] for q in hed],W,HH,a=9,b=10,gen=22 if ad!='zehra' else 24,bas=(12 if yuk else 9))
    (arka if yuk else onde).append(Q)
  if ad=='zehra' and kol: # el ardında kalan elbiseyi tamamla
    # elbise dış çizgisi (sol, sağ) ve kopyalanacak temiz iç şerit
    dis=[([225,250,300,340,362,392],[39.5,38.5,28,17,11,8.5]),([225,250,300,340,362,392],[131.5,132.5,143,153.5,160.5,162.5])]
    g=govde
    for i in (0,1):
      if kol[i] is None:continue
      for y in range(224*Z,389*Z):
        x=np.interp(y/Z,*dis[i])*Z;gen=int(np.interp(y/Z,[224,300,376],[12,22,26])*Z);t=np.arange(int(x),int(x)+gen) if i==0 else np.arange(int(x)-gen,int(x))
        kay=gen if i==0 else -gen;r=g[y,t+kay].copy();u=(np.arange(gen)/gen if i==0 else 1-np.arange(gen)/gen)
        r[:,:3]*=(1-.14*(1-np.clip(u*2.2,0,1))**2)[:,None]
        bos=np.clip(1-g[y,t,3],0,1)[:,None];kapa=np.maximum(bos,np.clip((1-u)*2.4,0,1)[:,None])
        g[y,t]=g[y,t]*(1-kapa)+r*kapa
        if True:
          if i==0:g[y,:int(x)]=0
          else:g[y,int(x):]=0
  G=tuval(govde)
  if bacak:G=BACAK[bacak](G,k,ad,W,HH)
  R=np.zeros((HH,W,4))
  for q in arka:R=ust(R,q)
  R=ust(R,G)
  for q in onde:R=ust(R,q)
  al=R[...,3:];rg=np.where(al>1e-3,R[...,:3]/np.maximum(al,1e-3),0)
  o=Image.fromarray((np.clip(np.concatenate([rg*al,al],-1),0,1)*255).astype('uint8'),'RGBA')
  o=o.rotate(egim,Image.BICUBIC) if egim else o
  o=o.resize((W//Z,HH//Z),Image.LANCZOS);z=np.asarray(o,float);al=z[...,3:];z=np.concatenate([np.clip(np.where(al>0,z[...,:3]*255/np.maximum(al,1),0),0,255),al],-1);z[z[...,3]<6]=0
  o=Image.fromarray(z.astype('uint8'),'RGBA');return o.crop(o.getchannel('A').getbbox())
def dikey(G,k,yan,harita,kay=0,dar=1):
  # bir bacağı dikeyde sıkıştırır: harita = [(hedef y, kaynak y)...]
  HH,W=G.shape[:2];gy,gx=np.mgrid[0:HH,0:W];y=(gy+.5)/Z-PY;x=(gx+.5)/Z-PX;hy=[p[0] for p in harita];ky=[p[1] for p in harita]
  sy=np.interp(y,hy,ky,left=-999,right=9999);o=k['bacak']['orta'];t=np.clip((sy-hy[0])/60,0,1)
  mer=o+(-1 if yan==0 else 1)*30;sx=mer+(x-mer-kay*t)/(1-(1-dar)*t)
  r=ornek(G,(sx+PX)*Z-.5,(sy+PY)*Z-.5);yer=(sx<o) if yan==0 else (sx>=o);r[~yer]=0;r[y<hy[0]]=0;return r
def ayir(G,y0):
  U=G.copy();U[int((y0+PY)*Z):]=0;return U
def yuru(kisa,dizk,kay=0):
  def f(G,k,ad,W,HH):
    b=k['bacak'];y0=b['kalca'];U=ayir(G,y0+(3 if ad=='zehra' else 0));L0=dikey(G,k,0,[(y0,y0),(521,521)],-3)
    if ad=='zehra':hy=[(y0,y0),(521-kisa*.6,521)]
    else:hy=[(y0,y0),(b['diz']+4,b['diz']),(b['bilek']-kisa,b['bilek']),(521-kisa,521)]
    L1=dikey(G,k,1,hy,kay,.94);L1[...,:3]*=.9;return ust(ust(L1,L0),U)
  return f
def otur(G,k,ad,W,HH):
  b=k['bacak'];y0=b['kalca']-2;d=b['diz']-y0;U=ayir(G,y0+1);hy=[(y0,y0),(y0+d*.42,b['diz']-6),(y0+d*.42+(521-b['diz'])*.9,521)]
  A=ust(dikey(G,k,0,hy,-12,1.1),dikey(G,k,1,hy,12,1.1));Y=(np.arange(HH)+.5)/Z-PY;g=np.ones(HH);m=Y>y0;g[m]=1-.13*np.exp(-((Y[m]-y0-d*.62)/7)**2)+.07*np.exp(-((Y[m]-y0-d*.36)/8)**2);A[...,:3]*=g[:,None,None];return ust(A,U)
def zipla(G,k,ad,W,HH):
  b=k['bacak'];y0=b['kalca'];o=b['orta'];U=ayir(G,y0+3);R=np.zeros_like(G);gx=(np.arange(W)+.5)/Z-PX
  for s in (-1,1):
    S=G.copy();S[:int((y0+(-2 if ad=='zehra' else 5)+PY)*Z)]=0;S[:,(gx>=o) if s<0 else (gx<o)]=0;c=o+s*(23 if ad!='baba' else 29);dz=b['diz'];K1=[(c,y0-6),(c,dz),(c,b['bilek']),(c,516)]
    a1,a2=(26,-14) if ad!='zehra' else (14,-10);h=[np.array(K1[0],float)]
    for j,a in enumerate((a1,a2,a2-6)):h.append(h[-1]+yon(s*a)*(K1[j+1][1]-K1[j][1])*(.9 if j<2 else 1))
    R=ust(R,cizgi_bukum(S,[(x+PX,y+PY) for x,y in K1],[p+[PX,PY] for p in h],W,HH,a=4,b=8,gen=42))
  return ust(ust(ayir(G,y0+16),R),U)
BACAK=dict(yuru=yuru(16,0),kos=yuru(62,0,4),otur=otur,zipla=zipla)
B=(4,8,8)
DURUM=[ # ad, ayarlar
 ('elsallama',dict(kol=[None,(122,168,172)])),
 ('yurume',dict(kol=[(20,-6,-6),(26,40,40)],bacak='yuru')),
 ('kosma',dict(kol=[(34,-62,-70,(.8,.75)),(48,128,132,(.75,.8))],bacak='kos',egim=-4,ifade='kahkaha')),
 ('oturma',dict(kol=[(14,-24,-34,(.9,.85)),(14,-24,-34,(.9,.85))],bacak='otur')),
 ('ziplama',dict(kol=[(138,160,160),(138,160,160)],bacak='zipla',ifade='kahkaha')),
 ('sevinc',dict(kol=[(140,172,172),(140,172,172)],ifade='kahkaha')),
 ('kahkaha',dict(ifade='kahkaha')),
 ('kucak',dict(kol=[(74,92,96),(74,92,96)],ifade='kahkaha')),
 ('gosterme',dict(kol=[None,(84,94,94)])),
 ('ellerbelde',dict(kol=[(52,-46,-60,(.85,.72)),(52,-46,-60,(.85,.72))])),
 ('dusunme',dict(kol=[None,(18,-148,-150,(.9,.95))],ifade='dusun')),
 ('saskin',dict(kol=[(48,150,158,(.8,.8)),(48,150,158,(.8,.8))],ifade='saskin')),
 ('uzgun',dict(ifade='uzgun')),
 ('kizgin',dict(kol=[(52,-46,-60,(.85,.72)),(52,-46,-60,(.85,.72))],ifade='kizgin')),
 ('uyuma',dict(ifade='uyku',egim=5)),
 ('gozkirpma',dict(kol=[None,(40,150,165,(.8,.85))],ifade='kirp')),
 ('dans',dict(kol=[(60,-60,-66,(.9,.8)),(128,150,150)],bacak='yuru',egim=7,ifade='mutlu')),
]
if __name__=='__main__':
  from concurrent.futures import ProcessPoolExecutor as P
  os.makedirs(f'{H}/cikti',exist_ok=True);isler=[(a,n) for a in K for n,_ in DURUM]
  def is_(t):uret(t[0],**dict(DURUM)[t[1]]).save(f'{H}/cikti/{t[0]}-{t[1]}.png',optimize=True)
  with P() as p:list(p.map(is_,isler))
  for a in K:
    S=Image.new('RGB',(9*215,2*400),'#cde')
    for i,(n,_) in enumerate(DURUM):
      q=Image.open(f'{H}/cikti/{a}-{n}.png');q=q.resize((int(q.width*.62),int(q.height*.62)),3);x,y=i%9*215,i//9*400;S.paste(q,(x+(215-q.width)//2,y+385-q.height),q);ImageDraw.Draw(S).text((x+5,y+386),n,fill='black')
    S.save(f'{H}/{a}.png')
