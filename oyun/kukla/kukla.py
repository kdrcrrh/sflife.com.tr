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
def cizgi_bukum(src,kay,hed,W,HH,a=14,b=8,gen=26,bas=0,kok=1.,bol=None,sert=0):
  A=uzat(egri(kay),a,b);B=uzat(egri(hed),a,b);NA,NB=normal(A),normal(B)
  out=np.zeros((HH,W,4)); xs=B[:,0]*Z;ys=B[:,1]*Z
  x0,x1=int(max(0,xs.min()-gen*Z)),int(min(W,xs.max()+gen*Z));y0,y1=int(max(0,ys.min()-gen*Z)),int(min(HH,ys.max()+gen*Z))
  gy,gx=np.mgrid[y0:y1,x0:x1]; P=np.stack([(gx+.5)/Z,(gy+.5)/Z],-1)
  en=np.full(gx.shape,1e9);idx=np.zeros(gx.shape,int)
  for i in range(len(B)):
    d=(P[...,0]-B[i,0])**2+(P[...,1]-B[i,1])**2;m=d<en;en[m]=d[m];idx[m]=i
  s=((P-B[idx])*NB[idx]).sum(-1);kk=1+(kok-1)*np.clip(1-(idx-30)/95,0,1)**1.3;s=s/kk;S=A[idx]+s[...,None]*NA[idx]
  r=ornek(src,S[...,0]*Z-.5,S[...,1]*Z-.5);gg=np.interp(idx,[0,30,31 if sert else 60],[bas or gen,bas or gen,gen]);r[en>(gg*kk)**2]=0;
  if bol is not None: # (üst kol, ön kol) ayrı katman
    al=out.copy();e=(idx>30+bol*(len(B)-60))[...,None];out[y0:y1,x0:x1]=r*(~e);al[y0:y1,x0:x1]=r*e;return out,al
  out[y0:y1,x0:x1]=r;return out
def ust(a,b): # önceden çarpılmış alfa
  return b+a*(1-b[...,3:4])
def maske(poly,w,h,bul=.6):
  m=Image.new('L',(w,h));ImageDraw.Draw(m).polygon([(x*Z,y*Z) for x,y in poly],fill=255);return np.asarray(m.filter(ImageFilter.GaussianBlur(bul*Z)),float)/255
def doldur(rgb,m,cev=9,yum=1.6):
  # maskeyi çevre halkadaki tene uydurulan 2. derece renk yüzeyiyle kapatır; koyu pikselleri (kirpik, kaş, saç) saymaz
  h,w=m.shape;M=Image.fromarray((m*255).astype('uint8'));gen=np.asarray(M.filter(ImageFilter.MaxFilter(cev*Z//2*2+1)))>0
  hal=gen&~(np.asarray(M.filter(ImageFilter.MaxFilter(3)))>0);ys,xs=np.where(hal);c=rgb[ys,xs];l=c@[.3,.59,.11];R=c[:,0]-c[:,2]
  iyi=(l>np.percentile(l,62)-.09)&(l<np.percentile(l,97))&(R>.12)
  cx,cy=xs.mean(),ys.mean();f=lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y],-1);k=30.*Z
  B=f((xs-cx)/k,(ys-cy)/k)
  for _ in range(3):
    q=B[iyi];co=np.linalg.solve(q.T@q+np.diag([1e-6,.5,.5,8,8,8]),q.T@c[iyi]);e=np.abs(B@co-c).max(-1);iyi&=e<max(.05,np.percentile(e[iyi],85))
  y0,y1,x0,x1=max(ys.min()-3,0),ys.max()+4,max(xs.min()-3,0),xs.max()+4;GY,GX=np.mgrid[y0:y1,x0:x1];P=f((GX-cx)/k,(GY-cy)/k)@co
  mk=m[y0:y1,x0:x1];fark=rgb[y0:y1,x0:x1]-P;gec=(~mk)&(np.abs(fark).max(-1)<.2);w_=(gec|mk).astype(float);v=np.where(gec[...,None],fark,0.)
  gw=gec.astype(float)
  for _ in range(700):
    p=np.pad(v*w_[...,None],((1,1),(1,1),(0,0)));q=np.pad(w_,1);u=(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/np.maximum(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:],1e-6)[...,None]
    v=np.where(mk[...,None],u,v)
  a=np.asarray(M.filter(ImageFilter.GaussianBlur(.5*Z)),float)/255;a=np.where(mk,1,np.where(gec,a,0))[y0:y1,x0:x1] if False else np.where(mk,1.,0.)[...,None]
  yy,xx=GY.ravel(),GX.ravel();dol=np.clip(P+v,0,1).reshape(-1,3);a=a.reshape(-1,1)
  dol+=np.random.default_rng(3).normal(0,.004,len(yy))[:,None];rgb[yy,xx]=rgb[yy,xx]*(1-a)+dol*a
def bagli(b):
  # en kalın yerden başlayıp bağlı bölgeyi bulur, 2 px genişletir
  mf=lambda z,f:np.asarray(Image.fromarray((z*255).astype('uint8')).filter(f))>0
  c=np.asarray(Image.fromarray((b*255).astype('uint8')).filter(ImageFilter.MinFilter(5)))>0;c=c if c.any() else b
  for _ in range(60):
    y=mf(c,ImageFilter.MaxFilter(3))&b
    if (y==c).all():break
    c=y
  return mf(c,ImageFilter.MaxFilter(3))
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
  yz=elips(w,h,*{'anne':(87.5,64,32.5,48),'baba':(97,60,40,62),'zehra':(86,92,54,56)}[ad]);parc=[]
  kap=lambda i:goz in('kapali','gulen') or (goz=='kirp' and i==1)
  for i,(cx,cy,rx,ry) in enumerate(Y['kas']):
    if kas=='ayni' and not kap(i):parc.append(None);continue
    m=elips(w,h,cx,cy,rx+2,ry+1.2);o=rgb.copy();t=rgb.copy();doldur(t,m)
    fark=np.clip(((t-o)@[.3,.59,.11]-.12)*6,0,1)*m;fark*=(np.arange(h)[:,None]/Z<cy+(3.2 if ad=='baba' else 99));fark*=bagli(fark>.45);parc.append((o,fark,cx,cy))
  for i,(cx,cy,rx,ry) in enumerate(Y['goz']):
    kx,ky,krx,kry=Y['kas'][i]
    if kap(i): # göz çukuru + kapak çizgisi (kaş yerinde kalıyorsa ona dokunma)
      m=elips(w,h,cx,cy+1,rx+4,ry+4)|elips(w,h,(cx+kx)/2,(cy+ky)/2,rx+3,(cy-ky)/2+3)
      m&=yz
      doldur(rgb,m)
  if 1:
    for i,(cx,cy,rx,ry) in enumerate(Y['kas']):
      if parc[i] is None:continue
      m=elips(w,h,cx,cy,rx+3.5,ry+2.5)&yz;gx_,gy_,gr,gq=Y['goz'][i]
      if not kap(i):m&=~elips(w,h,gx_,gy_,gr+2,gq+2.5)
      doldur(rgb,m)
    for i,pr in enumerate(parc):
      if pr is None:continue
      o,a,cx,cy=pr
      s=1 if i==0 else -1; aci,dy={'ayni':(0,0),'uzgun':(-15*s,-.8),'kizgin':(15*s,2.2),'yukari':(0,-3.6),'tek':((0,-4) if i else (5,1))}[kas]
      c,sn=math.cos(math.radians(aci)),math.sin(math.radians(aci));gy,gx=np.mgrid[0:h,0:w];x=(gx+.5)/Z-cx;y=(gy+.5)/Z-cy-dy
      sx=(c*x+sn*y+cx)*Z-.5;sy=(-sn*x+c*y+cy)*Z-.5
      L=ornek(np.concatenate([o*a[...,None],a[...,None]],-1),sx,sy);rgb[:]=rgb*(1-L[...,3:])+L[...,:3]
  for i,(cx,cy,rx,ry) in enumerate(Y['goz']):
    if kap(i):
      b=-ry*.72 if goz!='kapali' else ry*.5;y0=cy+(3 if b<0 else 1)
      ten=rgb[int(cy*Z),int(cx*Z)];gol=tuple(int(v*255*f) for v,f in zip(ten,(.86,.74,.68)))
      boya(rgb,lambda d,q:kalin(d,q,yay(cx,y0-(ry*.62 if b<0 else ry*.95),rx*.8,-ry*.32),1.5,gol+(150,)),.7)
      def kir(d,q):
        kalin(d,q,yay(cx,y0,rx*.93,b),3.0 if ad!='baba' else 2.4,(48,27,20,255))
      boya(rgb,kir,.25)
    elif goz=='yana':
      gy,gx=np.mgrid[0:h,0:w];u=np.clip(1-(((gx+.5)/Z-cx)/(rx*.98))**2-(((gy+.5)/Z-cy)/(ry*.85))**2,0,1)
      o=rgb.copy();rgb[:]=ornek(o,gx-2.2*Z*u**.6,gy+1.4*Z*u**.6)
  if agiz!='ayni':
    cx,cy,rx,ry=Y['agiz'];mx,my=Y['mc']
    m=elips(w,h,cx,cy+(.5 if ad!='baba' else .6),rx+(9 if ad!='baba' else 3),ry+(5 if ad!='baba' else 2.4))
    if ad=='baba':m&=(np.arange(h)[:,None]/Z>88.6)
    else:m&=~elips(w,h,*((84.5,72,12.5,10.5) if ad=='anne' else (87,105,15,13)))&(np.arange(h)[:,None]/Z>(76 if ad=='anne' else 110))
    m&=yz
    if ad=='baba':m&=elips(w,h,97,96,24,14)
    doldur(rgb,m);L=rx/26 if ad=='zehra' else rx/22;lip=(176,84,66,235);koyu=(98,38,30,255)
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
  al=Image.fromarray((np.pad(n[...,3],2)*255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8));n[...,3]=np.minimum(n[...,3],np.asarray(al,float)[2:-2,2:-2]/255)
  if ad!='zehra': # parmak arasında kalan beyaz zemin
    q=n[...,:3].min(-1);yy=np.arange(h*Z)/Z;xx=np.arange(w*Z)/Z;e=(yy[:,None]>(291 if ad=='anne' else 296))&(yy[:,None]<350)&((xx[None]<42)|(xx[None]>(146 if ad=='anne' else 154)))
    n[...,3]*=1-e*np.clip((q-.74)*8,0,1)
  if ad=='anne': # topuk arkasında kalan açık zemin
    yy=(np.arange(h*Z)/Z)[:,None];q=n[...,:3].min(-1);kot=(yy>492)&(q>.42)&(n[...,0]-n[...,2]<.16)
    n[...,3]*=1-np.asarray(Image.fromarray((kot*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)),float)/255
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
    b=[np.array(q,float) for q in k['kol'][i]['bone']];s=-1 if i==0 else 1;hed=[b[0]+(np.array([-s*3.,5.]) if kol[i][0]>=70 else 0)];bel=len(kol[i])>4
    yuk=kol[i][0]>=70;gy,gx=np.mgrid[0:h*Z,0:w*Z]/Z;uz=np.hypot(gx-b[0][0],gy-b[0][1]);R0={'zehra':18,'anne':23,'baba':27}[ad]
    omuz=np.clip(((22 if yuk else R0)-uz)*1.2,0,1)*(1 if yuk else np.clip((b[0][1]+13-gy)/6,0,1));A=A*np.where((gy<b[0][1]+2),omuz if yuk else np.clip((R0-uz)*1.2,0,1),1)[...,None] # omuz başı gövdede de kalır
    if yuk or ad!='anne':sil=np.asarray(Image.fromarray((sil*255).astype('uint8')).filter(ImageFilter.MaxFilter(11 if ad=='baba' and i==0 else 5 if yuk else 3)),float)/255
    if ad=='zehra':sil=sil*(gy>=172)
    govde=govde*(1-sil*(1-(0 if yuk else omuz)))[...,None]
    ac=kol[i][:3];boyk=kol[i][3] if len(kol[i])>3 else (1,1)
    for j in range(3):hed.append(hed[-1]+yon(s*ac[j])*np.hypot(*(b[j+1]-b[j]))*(boyk[j] if j<2 else 1))
    Q=cizgi_bukum(tuval(A),[q+[PX,PY] for q in b],[q+[PX,PY] for q in hed],W,HH,a=9,b=10,gen=22 if ad!='zehra' else 24,bas=(15 if yuk else (9 if ad=='zehra' else 14)),kok=((1.45 if ad!='zehra' else 1.2) if yuk else 1.),bol=(.40 if bel else None))
    if bel:arka.append(Q[1]);onde.append(Q[0])
    else:(arka if yuk else onde).append(Q)
  if ad=='zehra' and kol: # el ardında kalan elbiseyi tamamla
    # elbise dış çizgisi (sol, sağ) ve kopyalanacak temiz iç şerit
    dis=[([225,250,300,340,362,392],[39.5,38.5,28,17,11,8.5]),([225,250,300,340,362,392],[131.5,132.5,143,153.5,160.5,162.5])]
    g=govde
    for i in (0,1):
      if kol[i] is None:continue
      for y in range(224*Z,389*Z):
        x=np.interp(y/Z,*dis[i])*Z;gen=int(np.interp(y/Z,[224,300,376],[12,22,26])*Z);t=np.arange(int(x),int(x)+gen) if i==0 else np.arange(int(x)-gen,int(x))
        kay=gen if i==0 else -gen;r=g[y,t+kay].copy();u=(np.arange(gen)/gen if i==0 else 1-np.arange(gen)/gen)
        r[:,:3]*=(1-.10*(1-np.clip(u*2.2,0,1))**2-.16*np.exp(-(u*gen/(1.1*Z))**2))[:,None]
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
  o=o.resize((W//Z,HH//Z),Image.LANCZOS);z=np.array(o)
  if ad!='zehra' and kol: # omuz ve dirsekte ince çıkıntılar
    A_=Image.fromarray(z[...,3]);ac=np.asarray(A_.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(9)));Y_,X_=np.mgrid[0:z.shape[0],0:z.shape[1]]
    b_=(Y_>PY+110)&(Y_<PY+275)&(np.abs(X_-PX-k['bacak']['orta'])<105);z[...,3]=np.where(b_,np.minimum(z[...,3],ac),z[...,3])
  # gövdeye bağlı olmayan kırıntıları at
  t=Image.fromarray(((z[...,3]>40)*255).astype('uint8')).copy();al=z[...,3]>40;ys,xs=np.where(al);j=np.argmin((ys-ys.mean())**2+(xs-xs.mean())**2)
  ImageDraw.floodfill(t,(int(xs[j]),int(ys[j])),128);bg=np.asarray(t.point(lambda v:255 if v==128 else 0).filter(ImageFilter.MaxFilter(5)))>0;z[~bg]=0
  z[z[...,3]<6]=0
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
def bacaklar(sol,sag,on=1,yan=0,kok=None,dy=0,sag_=True):
  """Her bacak (uyluk, baldır, ayak[, uyluk boyu, baldır boyu]); açı 0 aşağı, + sağa. on: önde duran bacak; yan: kalça kayması"""
  def f(G,k,ad,W,HH):
    b=k['bacak'];y0=b['kalca'];o=b['orta'];U=ayir(G,y0+3);gx=(np.arange(W)+.5)/Z-PX;R=[]
    if ad=='anne': # bacak kayınca açıkta kalan pantolon köşesi
      yy=((np.arange(HH)+.5)/Z-PY)[:,None];U=U*(1-((yy>y0-24)&(np.abs(gx[None]-o)>45)&(U[...,:3].max(-1)<.55*np.maximum(U[...,3],.01))))[...,None]
    for i,A in enumerate((sol,sag)):
      s=-1 if i==0 else 1;k_=1 if sag_ else s;S=G.copy();t_=int((y0+6+PY)*Z);S[:t_]=0;S[t_-16*Z:t_]=S[t_];S[:,(gx>=o) if k_<0 else (gx<o)]=0;c=o+k_*(24 if ad!='baba' else 29);c0=o+s*(24 if ad!='baba' else 29)-(6 if sag_ and i==0 and ad=='anne' else 0)
      K1=[(c,y0+8),(c,b['diz']),(c,b['bilek']),(c,516)];L=(A[3:]+(1,1))[:2] if len(A)>3 else (1,1);h=[np.array([c0-s*yan if kok is None else o+kok[i],y0+8.+dy])]
      for j in range(3):h.append(h[-1]+yon(A[j])*(K1[j+1][1]-K1[j][1])*(L[j] if j<2 else 1))
      q=cizgi_bukum(S,[(x+PX,y+PY) for x,y in K1],[p+[PX,PY] for p in h],W,HH,a=16,b=8,gen=46,bas=(25 if ad!='baba' else 28),sert=1)
      if i!=on:q[...,:3]*=.86
      R.append(q)
    kal=ayir(G,y0+22);gy=((np.arange(HH)+.5)/Z-PY)[:,None];kal=kal*np.maximum(gy<y0+9,0*gx[None]+np.clip((1-((gx[None]-o)/(47 if ad!='baba' else 53))**2-((gy-y0)/20)**2)*8,0,1))[...,None]
    if sag_ and ad=='anne':kal=kal*(gx>o-45)[None,:,None]
    R=ust(R[1-on] if ad=='zehra' else ust(R[1-on],kal),R[on]);return ust(R,U)
  return f
BACAK=dict(yuru=bacaklar((-7,-17,-8,1,.96),(12,3,8)),kos=bacaklar((-20,-82,-62,.95,.9),(42,6,18,.95,.95),1,4),
  otur=bacaklar((68,2,8,.85,.94),(74,-3,4,.8,.97),0,0,(-20,8),4),zipla=bacaklar((-16,-62,-50,.9,.85),(24,-10,-4,.9,.9),1,3),dans=bacaklar((-4,-2,-2),(20,8,16,.95,.95),0,sag_=False))
BL=(1.,.92),1 # el belde: ön kol gövdenin arkasında
DURUM=[ # ad, ayarlar
 ('elsallama',dict(kol=[None,(118,158,166)])),
 ('yurume',dict(kol=[(20,2,-4),(24,34,34)],bacak='yuru')),
 ('kosma',dict(kol=[(50,-22,-30,(.9,.85)),(44,118,124,(.9,.85))],bacak='kos',egim=-6,ifade='kahkaha')),
 ('oturma',dict(kol=[(9,-14,-22,(.95,.9)),(12,-22,-30,(.92,.86))],bacak='otur')),
 ('ziplama',dict(kol=[(132,158,160),(132,158,160)],bacak='zipla',ifade='kahkaha')),
 ('sevinc',dict(kol=[(136,164,166),(136,164,166)],ifade='kahkaha')),
 ('kahkaha',dict(ifade='kahkaha')),
 ('kucak',dict(kol=[(60,88,94),(60,88,94)],ifade='kahkaha')),
 ('gosterme',dict(kol=[None,(60,90,92)])),
 ('ellerbelde',dict(kol=[(48,-44,-50)+BL,(48,-44,-50)+BL])),
 ('dusunme',dict(kol=[None,(14,-152,-150,(.92,.95))],ifade='dusun')),
 ('saskin',dict(kol=[(40,152,160,(.9,.85)),(40,152,160,(.9,.85))],ifade='saskin')),
 ('uzgun',dict(ifade='uzgun')),
 ('kizgin',dict(kol=[(48,-44,-50)+BL,(48,-44,-50)+BL],ifade='kizgin')),
 ('uyuma',dict(ifade='uyku',egim=5)),
 ('gozkirpma',dict(kol=[None,(34,152,164,(.9,.88))],ifade='kirp')),
 ('dans',dict(kol=[(48,-44,-50)+BL,(126,152,156)],bacak='dans',egim=6,ifade='mutlu')),
]
if __name__=='__main__':
  from concurrent.futures import ProcessPoolExecutor as P
  os.makedirs(f'{H}/cikti',exist_ok=True);import sys
  isler=[(a,n) for a in K for n,_ in DURUM if len(sys.argv)<2 or n in sys.argv[1:]]
  def is_(t):uret(t[0],**dict(DURUM)[t[1]]).save(f'{H}/cikti/{t[0]}-{t[1]}.png',optimize=True)
  with P() as p:list(p.map(is_,isler))
