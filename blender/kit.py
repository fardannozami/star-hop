"""Tiny soft-shape modelling kit on top of Blender's mesh API.
Blender axes: +Z up. Characters face +Y, so in the game (glTF, -Z forward) we see their backs."""
import bpy, math, random
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c]

class Part:
    """Accumulates coloured shapes; becomes one mesh object."""
    def __init__(s): s.v=[]; s.f=[]; s.c=[]; s.m=[]
    def add(s, vf, color, mat=0):
        v, f = vf; o = len(s.v); s.v += [tuple(p) for p in v]
        s.f += [tuple(i+o for i in q) for q in f]
        if callable(color): s.c += [lin(color(p)) for p in v]
        else: s.c += [lin(color)]*len(v)
        s.m += [mat]*len(f); return s

def grid_faces(nu, nv, wrap=True):
    f=[]
    for j in range(nv-1):
        for i in range(nu if wrap else nu-1):
            a=j*nu+i; b=j*nu+(i+1)%nu; f.append((a,b,b+nu,a+nu))
    return f

def ball(loc=(0,0,0), size=(1,1,1), seg=24, rings=16, box=1.0, fn=None, rot=None):
    """Ellipsoid; box<1 makes it a rounded cube; fn deforms unit points."""
    v=[]
    for j in range(rings+1):
        t=math.pi*j/rings
        for i in range(seg):
            a=2*math.pi*i/seg
            p=[math.sin(t)*math.cos(a), math.sin(t)*math.sin(a), -math.cos(t)]
            if box!=1: p=[math.copysign(abs(x)**box,x) for x in p]
            if fn: p=fn(p)
            v.append([p[k]*size[k] for k in range(3)])
    return place(v,loc,rot), grid_faces(seg,rings+1)

def rotm(r):
    x,y,z=r; cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    return np.array([[cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx],[sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx],[-sy,cy*sx,cy*cx]])
def place(v, loc, rot=None):
    v=np.array(v,float)
    if rot is not None: v=v@rotm(rot).T
    return (v+np.array(loc)).tolist()

def lathe(prof, seg=32, loc=(0,0,0), wave=0, amp=0, wstart=0, sq=1.0, rot=None):
    """Revolve [(r,z)]. wave/amp scallops the profile growing from index wstart."""
    v=[]; n=len(prof)
    for j,(r,z) in enumerate(prof):
        k = 0 if j<wstart else (j-wstart+1)/(n-wstart)
        for i in range(seg):
            a=2*math.pi*i/seg; rr=r*(1+amp*k*math.cos(wave*a))
            v.append([rr*math.cos(a), rr*math.sin(a)*sq, z])
    return place(v,loc,rot), grid_faces(seg,n)

def smooth_path(pts, n):
    P=np.array(pts,float)
    if len(P)==2: return [P[0]+(P[1]-P[0])*t for t in np.linspace(0,1,n)]
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
    for u in np.linspace(0,len(P)-1-1e-6,n):
        i=int(u); t=u-i; a,b,c,d=Q[i:i+4]
        out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return out

def tube(pts, radii, seg=14, n=14, groove=0, gamp=0, flat=1.0, caps=True):
    path=smooth_path(pts,n); R=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(radii)),radii)
    rows=[]; up=None
    for i,p in enumerate(path):
        t=path[min(i+1,n-1)]-path[max(i-1,0)]; t=t/np.linalg.norm(t)
        if up is None:
            up=np.array([0,1,0.]) if abs(t[1])<.9 else np.array([1,0,0.])
        s=np.cross(t,up); s/=np.linalg.norm(s); up=np.cross(s,t)
        rows.append((p,s,up,R[i],t))
    if caps:
        def cap(r,sg):
            p,s,u,q,t=r; return [(p+t*sg*q*math.sin(k)*.9,s,u,q*math.cos(k),t) for k in (.45,.95,1.4,1.57)]
        rows=cap(rows[0],-1)[::-1]+rows+cap(rows[-1],1)
    v=[]
    for p,s,u,q,_ in rows:
        for i in range(seg):
            a=2*math.pi*i/seg; g=1+gamp*math.cos(groove*a)
            v.append((p+q*g*(math.cos(a)*s+math.sin(a)*u*flat)).tolist())
    return v, grid_faces(seg,len(rows))

def torus(R,r,loc=(0,0,0),rot=None,seg=32,ring=12,arc=2*math.pi,sq=1):
    full=abs(arc-2*math.pi)<1e-6; n=seg if full else seg+1; v=[]
    for i in range(n):
        a=arc*i/seg
        for k in range(ring):
            b=2*math.pi*k/ring; v.append([(R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*sq*math.sin(b)])
    f=[]
    for i in range(seg):
        for k in range(ring):
            a=i*ring+k; b=i*ring+(k+1)%ring; c=((i+1)%n)*ring; f.append((a,c+k,c+(k+1)%ring,b))
    return place(v,loc,rot), f

def puff(outline, size, thick, loc=(0,0,0), rot=None, rings=7):
    """Inflated cushion from a star-convex outline lying in XZ, thickness along Y."""
    n=len(outline); v=[]; L=[]
    for k in range(rings*2-1):
        a=math.pi*k/(rings*2-2); s=max(math.sin(a),.001)**.7; L.append((s,-math.cos(a)*thick))
    for s,y in L:
        for x,z in outline: v.append([x*s*size,y,z*s*size])
    f=[tuple(reversed(q)) for q in grid_faces(n,len(L))]
    return place(v,loc,rot), f
def heart(n=48):
    return [(.062*16*math.sin(t)**3,.062*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))+.12) for t in (-2*math.pi*i/n for i in range(n))]
def star(n=60,inner=.55):
    o=[]
    for i in range(n):
        a=math.pi/2+2*math.pi*i/n; k=.5+.5*math.cos(5*(a-math.pi/2)); r=inner+(1-inner)*k**1.3; o.append((r*math.cos(a),r*math.sin(a)))
    return o[::-1]

def badge(P, loc, s, col='#ffd034', rot=None, mat=1):
    """Plump star. This is the game's signature shape."""
    P.add(puff(star(),s,s*.30,loc,rot),col,mat)

MATS=[]
def mats():
    if MATS: return MATS
    for n,r in (('matte',.78),('satin',.34),('glow',.5)):
        m=bpy.data.materials.new(n); m.use_nodes=True
        b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=r
        a=m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name='Color'
        m.node_tree.links.new(a.outputs['Color'],b.inputs['Base Color']); MATS.append(m)
    return MATS

RAYS=[]
random.seed(4)
while len(RAYS)<28:
    p=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized(); RAYS.append(p)

def emit(P, name, parent=None, loc=(0,0,0), ao=.30, reach=.30):
    """Part -> Blender object with softly baked ambient occlusion in its vertex colours."""
    me=bpy.data.meshes.new(name); me.from_pydata(P.v,[],P.f); me.update()
    for m in mats(): me.materials.append(m)
    if len(me.polygons)==len(P.m): me.polygons.foreach_set('material_index',P.m)
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    import bmesh
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); me.update()
    col=np.ones((len(P.v),4)); col[:,:3]=P.c
    if ao:
        t=BVHTree.FromPolygons([Vector(v) for v in P.v],P.f)
        for i,vt in enumerate(me.vertices):
            n=vt.normal; o=vt.co+n*.012; h=0;c=0
            for r in RAYS:
                d=r if r.dot(n)>0 else -r
                w=d.dot(n); c+=w
                q=t.ray_cast(o,d,reach)
                if q[0] is not None: h+=w*(1-q[3]/reach*.6)
            k=ao*h/max(c,1e-6)
            # occlusion leans slightly blue, like open-sky shade
            col[i,0]*=1-k*.85; col[i,1]*=1-k*.8; col[i,2]*=1-k*.6
    a=me.color_attributes.new('Color','FLOAT_COLOR','POINT'); a.data.foreach_set('color',col.ravel())
    me.color_attributes.active_color=a
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); ob.parent=parent; ob.location=loc
    return ob
def pivot(name,parent=None,loc=(0,0,0)):
    o=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(o); o.parent=parent; o.location=loc; return o
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
def save(name):
    import os
    r=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    bpy.ops.wm.save_as_mainfile(filepath=f'{r}/blender/{name}.blend',compress=True)
    bpy.ops.export_scene.gltf(filepath=f'{r}/public/assets/{name}.glb',export_format='GLB',export_vertex_color='ACTIVE',export_apply=True,export_animations=False,export_yup=True)
