"""Kedi ve köpek figürleri: 3B çizgi film modeli (bpy/Cycles). Kullanım: python hayvan.py [ad ...] ; hepsi için adsız.
Gerekenler: pip install bpy scikit-image pillow . Ortam: TASLAK=1 hızlı deneme, CIKTI=klasör"""
import sys,os,math,numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes
H=os.path.dirname(os.path.abspath(__file__));CIK=os.environ.get('CIKTI',H+'/cikti');TAS=bool(os.environ.get('TASLAK'))
V=lambda *a:np.array(a,float)
def hexr(s):
  c=np.array([int(s[i:i+2],16) for i in (1,3,5)])/255.;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def don(yaw,pitch=0,roll=0):
  a,b,c=np.radians([yaw,pitch,roll]);Rz=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]])
  Rx=np.array([[1,0,0],[0,math.cos(b),-math.sin(b)],[0,math.sin(b),math.cos(b)]]);Ry=np.array([[math.cos(c),0,math.sin(c)],[0,1,0],[-math.sin(c),0,math.cos(c)]])
  return Rz@Rx@Ry
# ---- biçim: yumuşak birleşen parçalar
class Bicim:
  def __init__(s):s.p=[];s.oy=[]
  def el(s,tag,c,r,F=None,k=.12):s.p.append((tag,'e',V(*c),V(*(r if hasattr(r,'__len__') else (r,)*3)),F,k))
  def kap(s,tag,a,b,r1,r2,F=None,k=.12,ez=None):s.p.append((tag,'k',V(*a),(V(*b),r1,r2,ez),F,k))
  def zincir(s,tag,pts,r1,r2,F=None,k=.12):
    n=len(pts)-1
    for i in range(n):s.kap(tag,pts[i],pts[i+1],r1+(r2-r1)*i/n,r1+(r2-r1)*(i+1)/n,F,k)
def uzak(q,P):
  tag,t,a,b,F,k=q
  if F is not None:P=(P-F[1])@F[0] # yerel
  if t=='e':
    z=(P-a)/b;n=np.linalg.norm(z,axis=-1);m=np.linalg.norm(z/b,axis=-1)+1e-6;return n*(n-1)/m
  b,r1,r2,ez=b
  if ez is not None: # ez: (eksen, oran) — o eksende yassı
    e,o=ez;P=P-a;b=b-a;a0=np.zeros(3);n=P@e;P=P+np.multiply.outer(n*(1/o-1),e);n=b@e;b=b+e*n*(1/o-1);a=a0
  ab=b-a;t=np.clip(((P-a)@ab)/(ab@ab),0,1);d=np.linalg.norm(P-a-np.multiply.outer(t,ab),axis=-1)-(r1+(r2-r1)*t)
  return d if ez is None else d*max(ez[1],.55)
def alan(B,P):
  D=None
  for q in B.p:
    d=uzak(q,P).astype(np.float32)
    if D is None:D=d;continue
    k=q[5];h=np.maximum(k-np.abs(D-d),0)/k;D=np.minimum(D,d)-h*h*k*.25
  for q in B.oy:
    d=-uzak(q,P);k=q[5];h=np.maximum(k-np.abs(D-d),0)/k;D=np.maximum(D,d)+h*h*k*.25
  return D
def agcik(B,lo,hi,ad):
  h=.045 if TAS else .03
  ax=[np.arange(lo[i],hi[i]+h,h,dtype=np.float32) for i in range(3)];D=np.empty([len(a) for a in ax],np.float32)
  yy,zz=np.meshgrid(ax[1],ax[2],indexing='ij')
  for i0 in range(0,len(ax[0]),24):
    x=ax[0][i0:i0+24];P=np.stack([np.broadcast_to(x[:,None,None],(len(x),)+yy.shape),np.broadcast_to(yy,(len(x),)+yy.shape),np.broadcast_to(zz,(len(x),)+yy.shape)],-1).astype(np.float32);D[i0:i0+24]=alan(B,P)
  v,f,n,_=marching_cubes(D,0,spacing=(h,)*3);v=v+lo;n=-n if False else n
  me=bpy.data.meshes.new(ad);me.from_pydata(v.tolist(),[],f[:,::-1].tolist());me.update();me.shade_smooth()
  o=bpy.data.objects.new(ad,me);bpy.context.collection.objects.link(o)
  e=.01;g=np.stack([alan(B,v+V(*[e*(i==j) for j in range(3)]))-alan(B,v-V(*[e*(i==j) for j in range(3)])) for i in range(3)],-1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9
  return o,v,f,g
def agirlik(B,P,yum=.05):
  T={};mn=None;L=[]
  for q in B.p:
    d=uzak(q,P);L.append((q[0],d));mn=d if mn is None else np.minimum(mn,d)
  for t,d in L:
    w=np.exp(-np.clip(d-mn,0,3)/yum);T[t]=np.maximum(T.get(t,0),w)
  return T
def gurultu(P,f,tohum=0): # yumuşak rastgele alan ~[-1,1]
  r=np.random.default_rng(tohum);s=0
  for _ in range(9):
    d=r.normal(size=3);d/=np.linalg.norm(d);s=s+np.sin((P@d)*f*r.uniform(.6,1.5)+r.uniform(0,6.28))
  return s/3
# ---- malzeme
def mal(ad,renk,puruz=.5,kat=0.,sss=0.,yay=None):
  m=bpy.data.materials.new(ad);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];c=tuple(hexr(renk)) if isinstance(renk,str) else tuple(renk)
  b.inputs['Base Color'].default_value=c+(1,);b.inputs['Roughness'].default_value=puruz;b.inputs['Coat Weight'].default_value=kat;b.inputs['Coat Roughness'].default_value=.04
  if sss:b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(.1,.04,.03)
  if yay:b.inputs['Emission Color'].default_value=c+(1,);b.inputs['Emission Strength'].default_value=yay
  return m
def mal_renk(ad,puruz):
  m=mal(ad,(1,1,1),puruz);n=m.node_tree;a=n.nodes.new('ShaderNodeAttribute');a.attribute_name='renk';b=n.nodes['Principled BSDF'];n.links.new(a.outputs['Color'],b.inputs['Base Color']);b.inputs['Specular IOR Level'].default_value=.25
  b.inputs['Sheen Weight'].default_value=.15;return m
def renkver(o,C):
  a=o.data.color_attributes.new('renk','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).ravel())
def tup(pts,r,m,uc=None): # yumuşak uçlu çizgi
  c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=1;c.bevel_resolution=4;c.use_fill_caps=True;s=c.splines.new('POLY');s.points.add(len(pts)-1)
  for i,p in enumerate(pts):
    s.points[i].co=(*p,1);t=i/(len(pts)-1);s.points[i].radius=r*(1 if uc is None else max(.02,uc(t)))
  o=bpy.data.objects.new('t',c);bpy.context.collection.objects.link(o);c.materials.append(m);return o
def kure(c,r,m,R=None,n=48):
  import bmesh
  me=bpy.data.meshes.new('k');bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=1);bm.to_mesh(me);bm.free();me.shade_smooth();o=bpy.data.objects.new('k',me);bpy.context.collection.objects.link(o)
  S=np.diag(r if hasattr(r,'__len__') else (r,)*3);M=np.eye(4);M[:3,:3]=(R if R is not None else np.eye(3))@S;M[:3,3]=c
  me.materials.append(m)
  from mathutils import Matrix
  o.matrix_world=Matrix(M.tolist());return o
def tuy(v,f,n,uz,C,adet,yon,ince,dag,kiv,m,tohum=1):
  r=np.random.default_rng(tohum);a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]];al=np.linalg.norm(np.cross(b-a,c-a),axis=1)*(uz[f].mean(1)>.004)
  i=r.choice(len(f),adet,p=al/al.sum());u=r.random((adet,2));t=u.sum(1)>1;u[t]=1-u[t];w=np.stack([1-u.sum(1),u[:,0],u[:,1]],1)
  al3=lambda X:(X[f[i]]*(w[...,None] if X.ndim>1 else w)).sum(1)
  p=al3(v);N=al3(n);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;L=al3(uz)*r.uniform(.65,1.15,adet);K=al3(C)*r.uniform(.86,1.1,adet)[:,None]
  g=al3(yon);g=g-(g*N).sum(1,keepdims=True)*N;g=g+r.normal(0,dag,(adet,3));K0=4;S=np.linspace(0,1,K0)
  fz=r.uniform(0,6.28,adet);yan=np.cross(N,g);yan/=np.linalg.norm(yan,axis=1,keepdims=True)+1e-6
  P=np.stack([p+L[:,None]*(s*(1-.35*s)*N*.75+s**1.3*g)+(kiv*L*np.sin(s*7+fz)*s)[:,None]*yan-N*.012 for s in S],1)
  h=bpy.data.hair_curves.new('tuy');h.add_curves([K0]*adet);h.attributes['position'].data.foreach_set('vector',P.astype(np.float32).ravel())
  ra=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',(np.outer(np.ones(adet),ince*np.array([1,.9,.6,.12]))).astype(np.float32).ravel())
  k=h.attributes.new('renk','FLOAT_COLOR','CURVE');k.data.foreach_set('color',np.concatenate([np.clip(K,0,1),np.ones((adet,1))],1).astype(np.float32).ravel())
  o=bpy.data.objects.new('tuy',h);bpy.context.collection.objects.link(o);h.materials.append(m);return o
# ---- duruşlar. Hayvan -Y'ye bakar; baş yarıçapı ~1
def yap(c):
  kedi=c['tur']=='kedi';B=Bicim();dur=c['durus'];g=c.get('govde',1.);bl=c.get('bacak',1.);bk=c.get('kafa',1.)
  up=V(0,0,1);yer=0.
  sg=(-1,1)
  if dur in('otur','pati'):
    z0=.62+.95*bl;b=c.get('boy',1.)
    bas=V(0,-.28,z0+1.62*b*.88+(.1 if not kedi else 0));goz=don(*c.get('bak',(0,0,0)))
    B.kap('govde',(0,.55,.72),(0,.02,z0+.38),.70*g,.52*g);B.el('gogus',(0,-.2,z0+.05),(.46*g,.36*g,.5));B.kap('govde',(0,.0,z0+.3),bas+V(0,.12,-.35),.48*g,.5*bk)
    for s in sg:
      if dur=='pati' and s==c.get('el',1):
        e=V(s*.72,-.62,z0-.02);pz=V(s*.95,-1.0,z0+.55);B.kap('govde',(s*.36*g,-.15,z0+.0),e,.27,.2);B.kap('on',e,pz,.2,.17);B.el('pati',pz+V(0,-.05,.08),(.22,.2,.24))
      else:
        B.kap('on',(s*.34*g,-.2,z0-.05),(s*.31,-.38,.2),.27,.185);B.el('pati',(s*.31,-.5,.16),(.235,.3,.165),k=.08)
      B.el('govde',(s*.52*g,.42,.58),(.36,.56,.52));B.el('pati',(s*.66*g,-.18,.15),(.2,.4,.155),k=.08)
    kr=c.get('kuyruk','uzun');ks=(0,1.12*g,.35)
    T={'uzun':[ks,(.5,1.35,.22),(1.05,1.05,.2),(1.32,.5,.2),(1.3,.0,.22),(1.12,-.35,.26)],'yukari':[ks,(.35,1.5,.5),(.7,1.55,1.),(.95,1.4,1.5),(.9,1.25,1.95)],'kivrik':[(0,1.05,.7),(.1,1.35,1.1),(.2,1.35,1.55),(.3,1.05,1.72),(.35,.82,1.5)],'kisa':[(0,1.15,.55),(0,1.4,.75)],'sallama':[ks,(.6,1.4,.35),(1.1,1.35,.75),(1.45,1.2,1.2)]}[kr]
    tasma=(V(0,-.1,z0+.72*b),V(0,-.3,1.))
  elif dur in('ayakta','yuru','kos','oyun'):
    L=1.55*c.get('uzun',1.);z0=.45+.95*bl;on=0;ar=0
    if dur=='oyun':on=-.62*bl
    bas=V(0,-.62,z0+1.05+on*.9);goz=don(*c.get('bak',(-24,0,0)))
    a=V(0,0,z0+.12+on);h=V(0,L,z0+.12+ar);B.kap('govde',a,h,.56*g,.52*g);B.el('gogus',a+V(0,-.22,-.08),(.45*g,.36*g,.48*g));B.el('karin',(a+h)/2+V(0,0,-.16*g),(.42*g,L*.45,.42*g));B.kap('govde',a+V(0,-.1,.2),bas+V(0,.2,-.3),.46*g,.46*bk)
    S={'ayakta':[(0,0),(0,0),(0,0),(0,0)],'yuru':[(-.35,.0),(.28,.12),(.3,.12),(-.3,0)],'kos':[(-.85,.35),(-.62,.5),(.75,.35),(.95,.5)],'oyun':[(0,0)]*4}[dur]
    for i,s in enumerate(sg):
      y,z=S[i];y2,z2=S[2+i]
      if dur=='oyun':
        B.kap('on',a+V(s*.38*g,.05,-.15),(s*.4,-.75,.2),.27,.19);B.el('pati',(s*.4,-1.02,.16),(.23,.32,.165),k=.08)
      else:
        B.kap('on',a+V(s*.34*g,-.02,-.12),(s*.33,-.02+y,.22+z),.27,.185);B.el('pati',(s*.33,-.14+y*1.04,.16+z*.95),(.235,.31,.165),k=.08)
      B.el('govde',h+V(s*.36*g,.05,-.2),(.27,.42,.46));q=V(s*.36,L+.22+y2*.55,.62*bl+z2*.6);B.kap('govde',h+V(s*.38*g,.05,-.25),q,.3,.2);B.kap('arka',q,(s*.36,L+.1+y2,.22+z2),.2,.17);B.el('pati',(s*.36,L-.04+y2,.16+z2*.95),(.22,.31,.16),k=.08)
    kr=c.get('kuyruk','uzun');e=h+V(0,.48*g,.12)
    T={'uzun':[e,e+V(0,.4,.1),e+V(.05,.62,.5),e+V(.1,.6,1.),e+V(.2,.42,1.42),e+V(.32,.18,1.6)],'yukari':[e,e+V(0,.35,.2),e+V(.1,.55,.6),e+V(.15,.5,1.05)],'kivrik':[e+V(0,-.1,.2),e+V(.05,.1,.6),e+V(.1,-.05,.98),e+V(.2,-.38,.98),e+V(.26,-.45,.7)],'kisa':[e,e+V(0,.22,.22)],'sallama':[e,e+V(.1,.4,.2),e+V(.3,.65,.55),e+V(.5,.7,.95)]}[kr]
    tasma=(V(0,-.32,z0+.52+on*.95),V(0,-.75,1.))
  elif dur in('yat','sirt'):
    L=1.5*c.get('uzun',1.);bas=V(0,-.55,1.62*c.get('boy',1.));goz=don(*c.get('bak',(-20,0,0)))
    B.kap('govde',(0,.05,.62),(0,L,.58),.56*g,.6*g);B.el('gogus',(0,-.2,.62),(.45*g,.36*g,.46));B.kap('govde',(0,-.1,.8),bas+V(0,.2,-.3),.46*g,.46*bk)
    for s in sg:
      B.kap('on',(s*.4*g,.05,.4),(s*.36,-.85,.2),.26,.19);B.el('pati',(s*.36,-1.08,.17),(.23,.32,.165),k=.08);B.el('govde',(s*.52*g,L-.1,.48),(.34,.56,.46));B.el('pati',(s*.74*g,L-.62,.15),(.2,.38,.15),k=.08)
    kr=c.get('kuyruk','uzun');e=V(0,L+.5*g,.35)
    T={'uzun':[e,e+V(.4,.25,-.12),e+V(.95,.05,-.14),e+V(1.25,-.45,-.13),e+V(1.25,-.95,-.1)],'yukari':[e,e+V(.2,.3,.2),e+V(.4,.35,.65)],'kivrik':[e+V(0,-.1,.4),e+V(.05,.1,.75),e+V(.1,-.1,1.05),e+V(.2,-.4,1.)],'kisa':[e,e+V(0,.2,.2)],'sallama':[e,e+V(.4,.25,.05),e+V(.8,.3,.4),e+V(1.,.2,.8)]}[kr]
    tasma=(V(0,-.3,1.0*c.get('boy',1.)),V(0,-.75,1.))
  else: # uyu: kıvrılmış
    t=np.radians(np.linspace(-60,170,9));R=.78;pts=[(R*math.cos(x)*1.12,.75+R*math.sin(x),.55) for x in t];B.zincir('govde',pts,.56*g,.66*g,k=.2);B.el('govde',(-.1,.72,.45),(.7,.62,.45),k=.2)
    bas=V(.28,-.45,.80*bk);goz=don(-14,8,-16);B.kap('govde',pts[0],bas+V(.2,.25,-.1),.5*g,.5*bk)
    B.kap('on',(.75,-.25,.25),(-.45,-1.08,.17),.2,.17);B.el('pati',(-.62,-1.1,.16),(.27,.22,.155),k=.08);B.el('govde',(-.85,.35,.42),(.42,.55,.42),k=.15);B.el('pati',(-.72,-.35,.15),(.36,.22,.15),k=.08)
    T=[(-.95,1.2,.4),(-1.45,.75,.26),(-1.5,.1,.22),(-1.22,-.5,.2),(-.85,-.78,.2)] if c.get('kuyruk','uzun') not in('kisa',) else [(-.9,1.2,.5),(-1.15,1.35,.55)]
    tasma=None
  kk=c.get('kuyrukkalin',.17 if kedi else .16)
  # kuyruk: yumuşak eğri
  T=np.array(T,float);n=len(T);u=np.linspace(0,n-1,max(3,n*3));Tp=[]
  for x in u:
    i=min(int(x),n-2);q=x-i;p=[T[max(i-1,0)],T[i],T[i+1],T[min(i+2,n-1)]];Tp.append(.5*(2*p[1]+(p[2]-p[0])*q+(2*p[0]-5*p[1]+4*p[2]-p[3])*q*q+(3*p[1]-p[0]-3*p[2]+p[3])*q**3))
  B.zincir('kuyruk',Tp[:-3],kk,kk*c.get('kuyrukuc',.95),k=.06);B.zincir('kuyrukuc',Tp[-4:],kk*c.get('kuyrukuc',.95),kk*c.get('kuyrukuc',.95)*.7,k=.05)
  # ---- baş
  F=(goz*bk,bas) # yerel->dünya: p@R^T; uzak() (P-c)@R ile yerele döner (ölçek ayrıca)
  class Y: pass
  FF=(goz,bas);S=bk
  def el(tag,cc,r,k=.12):B.el(tag,V(*cc)*S,V(*(r if hasattr(r,'__len__') else (r,)*3))*S,FF,k)
  def kap(tag,a,b,r1,r2,k=.12,ez=None):B.kap(tag,V(*a)*S,V(*b)*S,r1*S,r2*S,FF,k,ez)
  yz=c.get('yanak',1.)
  if kedi:
    el('kafa',(0,0,.02),(1.02,.88,.86));B_=c.get('burunboy',1.)
    for s in sg:
      el('yanak',(s*.42*yz,-.36,-.3),(.5,.45,.4));el('agiz',(s*.155,-.80*B_,-.30),(.215,.2,.17),k=.07)
    el('agiz',(0,-.74*B_,-.47),(.2,.18,.13),k=.08);el('burun_u',(0,-.72*B_,-.12),(.16,.2,.17),k=.15)
    gx,gy,gz,gr=.40,-.655,.03,.27;nz=(0,-.985*B_,-.165);nr=(.085,.055,.06)
  else:
    sn=c.get('burunboy',1.);sk=c.get('burunkalin',1.)
    el('kafa',(0,.02,.08),(.92,.86,.84))
    for s in sg:el('yanak',(s*.36*yz,-.38,-.24),(.44,.42,.38));el('agiz',(s*.15*sk,-.62-.42*sn,-.36),(.215*sk,.24,.2*sk),k=.09)
    kap('burun_u',(0,-.45,-.16),(0,-.62-.42*sn,-.22),.36*sk,.22*sk,k=.18);el('agiz',(0,-.58-.36*sn,-.53),(.2*sk,.24,.12),k=.1)
    gx,gy,gz,gr=.345,-.66,.14,.215;nz=(0,-.86-.42*sn,-.14);nr=(.135*sk**.5,.09,.10)
  kul=c.get('kulak','dik');Kh=c.get('kulakboy',.82 if kedi else .9)
  for s in sg:
    if kul=='dik':
      a=V(s*(.56 if kedi else .5),.02,.55);b=V(s*(.80 if kedi else .66),.02,.55+.82*Kh);ey=V(0,1,0)
      kap('kulak',a,b,.40,.06,k=.1,ez=(ey,.42));q=(b-a)
      B.oy.append(('kulakic','k',(a+V(-s*.01,-.20,.17))*S,((b+V(-s*.015,-.09,-.13*Kh))*S,.27*S,.025*S,(ey,.5)),FF,.04))
    elif kul=='sarkik':
      ex=V(1,0,0);a=V(s*.70,.02,.50);m=V(s*.98,-.02,.18);b=V(s*(1.02+.06*Kh),-.10,.18-.72*Kh);kap('kulak',a,m,.2,.27,k=.1,ez=(ex,.45));kap('kulak',m,b,.27,.25,k=.05,ez=(ex,.42))
    elif kul=='yarim':
      ey=V(0,1,0);a=V(s*.5,.02,.6);m=V(s*.72,-.06,.6+.42*Kh);b=V(s*.92,-.38,.6+.2*Kh);kap('kulak',a,m,.32,.22,k=.1,ez=(ey,.45));kap('kulak',m,b,.21,.09,k=.05,ez=(ey,.6))
    elif kul=='yarasa':
      ey=V(0,1,0);a=V(s*.48,.02,.55);b=V(s*.64,.02,.62+.72*Kh);kap('kulak',a,b,.32,.19,k=.1,ez=(ey,.42));B.oy.append(('kulakic','k',(a+V(0,-.18,.08))*S,((b+V(0,-.12,-.05))*S,.2*S,.11*S,(ey,.5)),FF,.04))
    elif kul=='katlik': # kısa kıvrık (scottish)
      ey=V(0,1,0);a=V(s*.58,.02,.62);m=V(s*.72,-.02,.86);b=V(s*.80,-.34,.80);kap('kulak',a,m,.32,.24,k=.07,ez=(ey,.5));kap('kulak',m,b,.23,.09,k=.04,ez=(V(0,0,1),.5))
  W=lambda q:(goz@(V(*q)*S))+bas
  if c.get('perçem') : # tepe tüyü
    el('tepe',(0,-.1,.85),(.42,.4,.28),k=.15)
  # göz çukuru
  for s in sg:
    if dur=='uyu' or c.get('ifade')=='gulen' or (c.get('ifade')=='kirp' and s==c.get('kirpyan',1)):continue
    B.oy.append(('goz','e',V(s*gx,gy-.17,gz)*S,V(gr*.86,gr*.7,gr*.92)*S,FF,.06))
  allp=[]
  for q in B.p:
    pts=[q[2]] if q[1]=='e' else [q[2],q[3][0]];r=max(q[3]) if q[1]=='e' else max(q[3][1],q[3][2])
    for p in pts:
      p=p if q[4] is None else q[4][0]@p+q[4][1];allp+= [p-r-.1,p+r+.1]
  allp=np.array(allp);lo,hi=allp.min(0),allp.max(0)
  o,v,f,n=agcik(B,lo,hi,'govde');v[:,2]=np.maximum(v[:,2],0)
  o.data.vertices.foreach_set('co',v.astype(np.float32).ravel());o.data.update()
  # ---- renk
  T=agirlik(B,v);yl=((v-bas)@goz)/S;w=lambda t:T.get(t,np.zeros(len(v)))
  C=np.tile(hexr(c['renk']),(len(v),1));mix=lambda a,col,m:a*(1-m[:,None])+(hexr(col) if isinstance(col,str) else col)*m[:,None]
  bs=np.clip(np.maximum.reduce([w(t) for t in('kafa','yanak','agiz','burun_u','kulak','tepe')]),0,1);sm=lambda x,a,b:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
  if c.get('desen')=='tekir':
    q=gurultu(v,2.2,c.get('t',1))*.35;ek=v[:,1]*(1 if dur not in('otur','pati') else .35)+v[:,2]*(.15 if dur not in('otur','pati') else 1);d=np.sin(ek*11+q*3+np.abs(v[:,0])*1.5);m=sm(d,.15,.6)*(1-bs)*(1-w('gogus')*.8)
    kx=yl[:,0];kz=yl[:,2];al=sm(kz,.32,.5)*np.maximum.reduce([np.exp(-((np.abs(kx)-o_)/.055)**2) for o_ in(0.,.2)])*sm(kz,1.0,.8)
    ya=np.exp(-((kz+.12+.18*(np.abs(kx)-.8))/.05)**2)*sm(np.abs(kx),.62,.75)+np.exp(-((kz+.36+.12*(np.abs(kx)-.8))/.05)**2)*sm(np.abs(kx),.58,.72);m=np.clip(m+(al+ya)*bs*(1-w('kulak')),0,1)
    kt=np.clip(w('kuyruk')+w('kuyrukuc'),0,1);C=mix(C,c['renk2'],np.clip(m,0,1)*.85)
  if c.get('desen')=='benek':
    r=np.random.default_rng(c.get('t',3));i=r.choice(len(v),c.get('beneksayi',70));q=np.full(len(v),9.);R_=r.uniform(.06,.15,len(i))*c.get('benekboy',1)
    for j,k_ in enumerate(i):q=np.minimum(q,np.linalg.norm(v-v[k_],axis=1)/R_[j])
    C=mix(C,c['renk2'],sm(q,1.1,.85)*(1-w('agiz')*.8))
  if c.get('desen')=='yama':
    m=sm(gurultu(v,1.5,c.get('t',5)),.15,.28);C=mix(C,c['renk2'],m)
    if c.get('renk3'):C=mix(C,c['renk3'],sm(gurultu(v,1.7,c.get('t',5)+50),.3,.42))
  if c.get('semer'): # sırt
    m=sm(n[:,2]*.6+gurultu(v,3,2)*.12+(v[:,2]-v[:,2].min())*.0,.0,.25) if dur not in('otur','pati') else sm(n[:,1]+gurultu(v,3,2)*.12,-.25,.05)
    C=mix(C,c['semer'],np.clip(m*(1-bs)*(1-w('on'))*(1-w('pati')),0,1))
  if c.get('kafarenk'):C=mix(C,c['kafarenk'],np.clip(bs*sm(yl[:,2],-.75,-.55),0,1))
  if c.get('akit'): # alın akıtması + ağız çevresi
    C=mix(C,c['akit'],np.clip(bs*sm(np.abs(yl[:,0])-.05*0,.17+.0,.10)*sm(yl[:,1],-.2,-.4)*sm(yl[:,2],1.,.7),0,1))
  if c.get('agizrenk'):
    d=np.linalg.norm((yl-V(0,-.75,-.42))/V(.52,.6,.36),axis=1);C=mix(C,c['agizrenk'],sm(d,1.08,.88)*bs)
  if c.get('maske'): # siyam/pug: yüz ortası koyu
    d=np.linalg.norm((yl-V(0,-.85,-.18))/V(*c.get('maskeboy',(.62,.7,.52))),axis=1);C=mix(C,c['maske'],sm(d,1.15,.7)*bs)
  if c.get('husky'):
    d=np.minimum(np.linalg.norm((yl-V(.38,-.7,-.12))/V(.42,.6,.46),axis=1),np.linalg.norm((yl-V(-.38,-.7,-.12))/V(.42,.6,.46),axis=1));k_=np.minimum(np.linalg.norm((yl-V(.3,-.7,.5))/V(.17,.6,.1),axis=1),np.linalg.norm((yl-V(-.3,-.7,.5))/V(.17,.6,.1),axis=1))
    C=mix(C,c['husky'],np.clip(sm(d,1.05,.9)+sm(k_,1.1,.8)+sm(yl[:,2],-.3,-.42),0,1)*bs)
  if c.get('kas'):
    k_=np.minimum(np.linalg.norm((yl-V(.27,-.7,.46))/V(.12,.5,.09),axis=1),np.linalg.norm((yl-V(-.27,-.7,.46))/V(.12,.5,.09),axis=1));C=mix(C,c['kas'],sm(k_,1.1,.8)*bs)
  if c.get('gozyama'):
    s=c.get('gozyan',1);d=np.linalg.norm((yl-V(s*.42,-.6,.16))/V(.36,.6,.42),axis=1);C=mix(C,c['gozyama'],sm(d,1.1,.92)*bs)
  if c.get('gogusrenk'):C=mix(C,c['gogusrenk'],np.clip(w('gogus')*1.2+w('karin'),0,1)*sm(n[:,1]*1.-n[:,2]*.6+(0 if dur in('otur','pati') else 0),.35,-.15)*(1-bs))
  if c.get('patirenk'):C=mix(C,c['patirenk'],np.clip(w('pati')+w('arka')*c.get('corap',0)+w('on')*c.get('corap',0),0,1)*sm(v[:,2],c.get('patiyuk',.55)+.12,c.get('patiyuk',.55)) if dur!='pati' and dur!='kos' else np.clip(w('pati'),0,1))
  if c.get('kulakrenk'):C=mix(C,c['kulakrenk'],w('kulak')**2)
  if c.get('kuyrukrenk'):C=mix(C,c['kuyrukrenk'],np.clip(w('kuyruk')+w('kuyrukuc'),0,1))
  if c.get('uc'):C=mix(C,c['uc'],w('kuyrukuc'))
  ic=np.zeros(len(v))
  if kul in('dik','yarasa'):
    for q in B.oy:
      if q[0]=='kulakic':ic=np.maximum(ic,sm(uzak(q,v),.05,.0))
    ic=ic*sm(yl[:,2],.52,.7);C=mix(C,c.get('ic','#e9a49b'),ic*.9)
  yeni=C.copy();renkver(o,yeni*.93);o.data.materials.append(mal_renk('post',.75))
  # ---- tüy
  uz0=c.get('tuy',.085);uz=np.full(len(v),uz0);yuzm=np.clip(bs*sm(yl[:,1],.1,-.35),0,1)*(1-w('kulak'));uz=uz*(1-yuzm*c.get('yuzkisa',.45));uz*=1-.45*w('agiz');uz*=1-.35*w('pati');uz*=1-ic*.7
  if c.get('yele'):uz+=c['yele']*np.clip(w('gogus')+np.clip(1-np.abs(v[:,2]-bas[2]+.75)/.55,0,1)*(1-bs),0,1)
  if c.get('kabarik'):uz+=c['kabarik']*np.clip(w('kuyruk')+w('kuyrukuc'),0,1)
  if c.get('kulaktuy'):uz+=c['kulaktuy']*w('kulak')*(1-ic)
  if c.get('yanaktuy'):uz+=c['yanaktuy']*np.clip(w('yanak')*sm(np.abs(yl[:,0]),.55,.8),0,1)
  gz_=np.minimum.reduce([np.linalg.norm(yl-V(s*gx,gy-.08,gz),axis=1) for s in sg]);uz*=.25+.75*sm(gz_,gr*1.0,gr*1.7);uz*=.1+.9*sm(np.linalg.norm(yl-V(*nz),axis=1),.12,.3)
  if dur!='uyu' :uz*=.3+.7*sm(v[:,2],.0,.12)
  yon=np.tile(V(0,.35,-.75),(len(v),1));yb=(np.stack([np.sign(yl[:,0])*np.clip(np.abs(yl[:,0])*1.6,0,1)*.8,np.full(len(v),.75),yl[:,2]*.7],1))@goz.T;yon=yon*(1-bs[:,None])+yb*bs[:,None]
  ky=np.clip(w('kuyruk')+w('kuyrukuc'),0,1)
  tuy(v,f,n,uz,C,int(c.get('adet',150000)*(.35 if TAS else 1)),yon,c.get('ince',.0075)*(1.5 if TAS else 1),c.get('dag',.16),c.get('kivir',0),mal_renk('tuy',.55))
  bvh=BVHTree.FromPolygons([Vector(x) for x in v],f.tolist())
  def yuzey(x,z,ofs=.0): # başın önünden ışın
    a=W((x,-3,z));d=goz@V(0,1,0);h=bvh.ray_cast(Vector(a),Vector(d))
    return np.array(h[0])-d*ofs*S if h[0] else W((x,-.8,z))
  koyu=mal('koyu',c.get('cizgi','#2b1a16'),.45);ifade=c.get('ifade','mutlu')
  # ---- göz
  kapali=dur=='uyu' or ifade=='gulen'
  for s in sg:
    if kapali or (ifade=='kirp' and s==c.get('kirpyan',1)):
      yk=-1 if dur=='uyu' else 1;P=[yuzey(s*gx+t*gr*.95,gz-.02+yk*(.13*(1-t*t)-.05),.035) for t in np.linspace(-1,1,15)];tup(P,.034*S,koyu,lambda t:.35+.65*math.sin(math.pi*t)**.6);continue
    cc=W((s*gx,gy,gz));Rg=goz@don(s*(5 if kedi else 3)+c.get('sasi',0));kure(cc,gr*S*V(1,.92,1.06),goz_mal(c.get('goz','#8a5a24'),kedi),Rg)
    kure(W((s*gx-.085*gr/.27,gy-gr*.90,gz+.10*gr/.27)),gr*.17*S*V(1,.4,1),mal('isik','#ffffff',.3,yay=2.2),goz)
    kure(W((s*gx+.07*gr/.27,gy-gr*.90,gz-.10*gr/.27)),gr*.075*S*V(1,.4,1),mal('isik2','#ffffff',.3,yay=1.3),goz)
    # kapak çizgisi
    P=[W((s*gx+math.cos(a)*gr*1.02,gy-gr*.60+.30*gr*abs(math.cos(a)),gz+math.sin(a)*gr*1.06)) for a in np.radians(np.linspace(12,168,15) if True else 0)];tup(P,.03*S,koyu,lambda t:.4+.6*math.sin(math.pi*t)**.5)
  # ---- burun, ağız
  nm=mal('burun',c.get('burun','#d9828a' if kedi else '#1d1716'),.35,.6);kure(W(nz),V(*nr)*S,nm,goz)
  mz=nz[2]-nr[2]-(.0 if kedi else .02);acik=ifade in('acik','gulen') or c.get('dil')
  ax,az=(.20,.10) if kedi else (.27*c.get('burunkalin',1.),.12)
  for s in sg:
    P=[yuzey(s*ax*math.sin(t*math.pi/2),mz-.05-az*(math.sin(t*math.pi*.95)*.8+.12*0),.012) for t in np.linspace(0,1,14)];tup(P,.019*S,koyu,lambda t:1-.6*t**3)
  tup([yuzey(0,mz-t*.05-.0,.012) for t in np.linspace(0,1,4)],.018*S,koyu)
  if acik:
    q=yuzey(0,mz-az*.8-.12,0);kure(q,V(.13 if kedi else .17,.07,.10 if kedi else .13)*S,mal('agizici','#5d1c22',.6),goz)
    if kedi:kure(q+goz@V(0,-.035,-.03)*S,V(.085,.05,.06)*S,mal('dil','#ef8088',.4,.3),goz)
    else:
      dm=mal('dil','#ee7f88',.35,.4);D0=V(*((goz.T@(q-bas))/S));kure(W(D0+V(.0,-.06,-.12)),V(.115,.055,.19)*S,dm,goz@don(0,-12))
  if kedi or c.get('biyik'):
    bm=mal('biyik',c.get('biyikrenk','#ffffff'),.4)
    for s in sg:
      for j,(a,e) in enumerate(((.10,.10),(.0,-.02),(-.10,-.13))):
        p0=V(*((goz.T@(yuzey(s*.24,-.30+a*.45,0)-bas))/S));P=[np.maximum(W(p0+V(s*.85*t,-.10*t+.32*t*t,e*1.4*t-.16*t*t)),(-99,-99,.03)) for t in np.linspace(0,1,9)];tup(P,.0085*S,bm,lambda t:1-.8*t)
  # ---- tasma
  if c.get('tasma') and tasma is not None:
    m0,nn=tasma;nn=V(*nn);nn/=np.linalg.norm(nn);e1=V(1,0,0);e2=np.cross(nn,e1);tm=mal('tasma',c['tasma'],.4,.3);P=[]
    ek=c.get('tuy',.085)*.35+c.get('yele',0)*.4
    for a in np.linspace(0,2*np.pi,49):
      d=e1*math.cos(a)+e2*math.sin(a);h=None;pt=m0+d*2.2;hh=bvh.ray_cast(Vector(pt),Vector(-d));P.append(np.array(hh[0])+d*(.02+ek) if hh[0] else m0+d*.6)
    rr=np.array([np.linalg.norm(p-m0) for p in P]);rr=np.clip(rr,np.median(rr)*.85,np.median(rr)*1.15)[:-1];rr=sum(np.roll(rr,j) for j in range(-5,6))/11;rr=np.append(rr,rr[0]);P=[m0+(p-m0)/np.linalg.norm(p-m0)*r for p,r in zip(P,rr)]
    for z in(-.035,0,.035):tup([p+nn*z for p in P],.05,tm)
    on=min(P,key=lambda p:p[1]-abs(0*p[0]));kure(on+V(0,-.07,-.17),V(.115,.05,.115),mal('kunye',c.get('kunye','#f2c230'),.25,.6))
  if c.get('fiyonk'):
    fm=mal('fiyonk',c['fiyonk'],.45,.2);q=W((.40,-.50,.86))
    for s in sg:kure(q+goz@V(s*.22,-.03,.03)*S,V(.23,.11,.17)*S,fm,goz@don(0,0,-s*18))
    kure(q+goz@V(0,-.04,0)*S,V(.085,.09,.085)*S,fm)
  if c.get('top'):
    kure(V(*c.get('topyer',(-1.0,-1.3,.36))),.36,mal('top',c['top'],.4,.5))
  return v
def goz_mal(renk,kedi):
  m=bpy.data.materials.new('goz');m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.12;b.inputs['Coat Weight'].default_value=1;b.inputs['Coat Roughness'].default_value=.02
  tc=n.nodes.new('ShaderNodeTexCoord');sp=n.nodes.new('ShaderNodeSeparateXYZ');n.links.new(tc.outputs['Object'],sp.inputs[0]);cm=n.nodes.new('ShaderNodeCombineXYZ');n.links.new(sp.outputs['X'],cm.inputs[0]);n.links.new(sp.outputs['Z'],cm.inputs[1])
  ln=n.nodes.new('ShaderNodeVectorMath');ln.operation='LENGTH';n.links.new(cm.outputs[0],ln.inputs[0]);r=n.nodes.new('ShaderNodeValToRGB');n.links.new(ln.outputs['Value'],r.inputs[0])
  c=hexr(renk);E=[(0,(.004,.003,.003)),(.50,(.004,.003,.003)),(.54,c*.45),(.66,c),(.80,np.clip(c*1.5,0,1)),(.86,c*.3),(.90,(.02,.012,.01)),(.92,(.82,.80,.78))]
  if not kedi:E=[(0,(.004,.003,.003)),(.46,(.004,.003,.003)),(.50,c*.4),(.62,c),(.76,np.clip(c*1.5,0,1)),(.81,c*.3),(.84,(.02,.012,.01)),(.87,(.85,.83,.81))]
  el=r.color_ramp.elements
  while len(el)<len(E):el.new(.5)
  for x,(p,k) in zip(el,E):x.position=p;x.color=(*k,1)
  for x,(p,k) in zip(list(el),E):x.position=p;x.color=(*k,1)
  n.links.new(r.outputs[0],b.inputs['Base Color']);return m
def ciz(ad,c):
  bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;v=yap(c)
  yaw=c.get('yaw',{'otur':24,'pati':16,'ayakta':52,'yuru':55,'kos':62,'oyun':52,'yat':46,'uyu':8}[c['durus']]);R=don(yaw)
  # kamera: hayvan yerine kamerayı döndür
  D=R.T@V(0,-1,0);kam=V(0,0,0);D=D*math.cos(math.radians(9))+V(0,0,math.sin(math.radians(9)));sag=np.cross(-D,V(0,0,1));sag/=np.linalg.norm(sag);yuk=np.cross(sag,-D)
  X=v@sag;Yy=v@yuk;pay=.16+c.get('tuy',.085)+max(c.get('kabarik',0),c.get('yele',0),c.get('kulaktuy',0),c.get('yanaktuy',0))*1.1;x0,x1,y0,y1=X.min()-pay,X.max()+pay,Yy.min()-pay,Yy.max()+pay
  if c.get('top'):x0-=.5;y0-=.15;x1+=.1
  cd=bpy.data.cameras.new('k');cd.type='ORTHO';w,h=x1-x0,y1-y0;cd.ortho_scale=max(w,h);co=bpy.data.objects.new('k',cd);sc.collection.objects.link(co);sc.camera=co
  from mathutils import Matrix
  M=np.eye(4);M[:3,0]=sag;M[:3,1]=yuk;M[:3,2]=D;M[:3,3]=sag*(x0+x1)/2+yuk*(y0+y1)/2+D*12;co.matrix_world=Matrix(M.tolist())
  def isik(p,g,r,renk):
    l=bpy.data.lights.new('l','AREA');l.energy=g;l.size=r;l.color=renk;o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);q=sag*p[0]+yuk*p[2]+D*p[1]+V(0,0,1.3);z=(q-V(0,0,1.3));z/=np.linalg.norm(z);xx=np.cross(V(0,0,1),z);xx/=np.linalg.norm(xx);m=np.eye(4);m[:3,0]=xx;m[:3,1]=np.cross(z,xx);m[:3,2]=z;m[:3,3]=q;o.matrix_world=Matrix(m.tolist());o.visible_camera=False;o.visible_glossy=False
  isik((-4,5,5),620,3.2,(1,.95,.88));isik((5,4,1.5),190,5,(.88,.94,1));isik((3,-5,5),520,3,(1,.97,.92))
  wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(.92,.95,1,1);wd.node_tree.nodes['Background'].inputs[1].default_value=.55
  sc.render.engine='CYCLES';cy=sc.cycles;cy.device='CPU';cy.samples=14 if TAS else 56;cy.use_denoising=True;cy.max_bounces=5;sc.render.film_transparent=True;sc.view_settings.view_transform='Standard'
  try:sc.cycles_curves.shape='RIBBONS'
  except Exception:pass
  px=300 if TAS else 480;k=px/max(w,h);sc.render.resolution_x=int(w*k);sc.render.resolution_y=int(h*k);sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
  os.makedirs(CIK,exist_ok=True);sc.render.filepath=f'{CIK}/{ad}.png';sc.render.threads_mode='FIXED';sc.render.threads=int(os.environ.get('IPLIK','4'))
  bpy.ops.render.render(write_still=True)
  from PIL import Image
  im=Image.open(f'{CIK}/{ad}.png');a=im.getchannel('A').point(lambda x:0 if x<8 else x);im.putalpha(a);b=a.getbbox();im.crop(b).save(f'{CIK}/{ad}.png',optimize=True)
from liste import HAYVAN
if __name__=='__main__':
  for ad in sys.argv[1:] or list(HAYVAN):ciz(ad,HAYVAN[ad])
