import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def hx(a,b,t):
    a,b=a.lstrip('#'),b.lstrip('#'); return '#'+''.join('%02x'%round(int(a[i:i+2],16)*(1-t)+int(b[i:i+2],16)*t) for i in (0,2,4))

def character(name, S, leg, body, head, skin, hair, style, top, trim, bottom, shoe, dress=True, extra=None, sock='#ffffff', wide=1.0):
    """S: overall scale. leg/body: lengths. head: radius."""
    root=pivot(name); root.scale=(S,)*3
    hips=pivot('hips',root,(0,0,leg)); torso=pivot('torso',hips)
    w=.17*wide
    # ---- torso
    P=Part()
    if dress:
        P.add(lathe([(.001,body+.02),(.07,body+.015),(w*.80,body-.03),(w*.98,body-.10),(w*.98,body*.55),(w*.92,body*.38),(w*.95,body*.28)],32,sq=.82),top)
        P.add(torus(.085,.028,(0,0,body+.0),sq=.8),trim)                       # collar
    else:
        P.add(lathe([(.001,body+.02),(.07,body+.015),(w*.9,body-.03),(w*1.1,body-.11),(w*1.1,body*.5),(w*1.08,body*.12),(w*1.0,-.02),(w*.8,-.06),(.001,-.07)],32,sq=.80),
              lambda p: top if p[2]>body*.16 else bottom)
        P.add(torus(.085,.026,(0,0,body+.0),sq=.8),trim)
        P.add(lathe([(w*1.12,body*.12),(w*1.15,body*.16),(w*1.12,body*.21)],32,sq=.80),trim)
    if extra=='rocket':                                            # rocket backpack: what the player looks at all game
        P.add(ball((0,-.235,body*.55),(.155,.095,.185),24,16,.7),'#ffffff'); P.add(torus(.105,.020,(0,-.318,body*.60),(math.pi/2,0,0),24,8),'#2f86dc',1); badge(P,(0,-.325,body*.60),.088)
        for s in(1,-1):
            x=s*.185; P.add(lathe([(.001,.27),(.030,.245),(.062,.17),(.074,.06),(.074,-.13),(.060,-.15)],22,(x,-.25,body*.52)),lambda p:'#ff7a3d' if p[2]>body*.52+.13 else '#3d9be9',1)
            P.add(lathe([(.040,-.14),(.070,-.205),(.055,-.205),(.001,-.15)],22,(x,-.25,body*.52)),'#4a5a70'); P.add(ball((x,-.25,body*.52-.235),(.045,.045,.085),14,10),lambda p:'#ffd034' if p[2]>body*.52-.25 else '#ff8a3d',2)
            P.add(ball((x+s*.075,-.25,body*.52-.09),(.055,.018,.075),12,8,rot=(0,-s*.5,0)),'#ff7a3d',1)
            P.add(tube([(s*.10,-.14,body-.02),(s*.12,.02,body+.03),(s*.12,.15,body*.75),(s*.12,.10,body*.35)],[.020]*4,8,14,flat=.6),'#ff7a3d')
    if extra=='bunnybag':
        P.add(ball((0,-.25,body*.52),(.19,.11,.20),box=.75),'#ffd074')
        P.add(ball((0,-.345,body*.42),(.12,.04,.09),box=.75),'#fff0cf')
        for s in(1,-1):
            P.add(tube([(s*.07,-.25,body*.52+.17),(s*.09,-.27,body*.52+.30),(s*.12,-.30,body*.52+.38)],[.035,.045,.035],flat=.6),'#ffd074')
            P.add(ball((s*.06,-.355,body*.60),(.018,.012,.022),10,8),'#5b3a45')
            P.add(tube([(s*.12,-.16,body-.02),(s*.13,.02,body+.03),(s*.13,.15,body*.75),(s*.13,.10,body*.35)],[.022,.022,.022,.022],8,14,flat=.6),'#e89a3c')
        P.add(ball((0,-.36,body*.55),(.02,.014,.015),10,8),'#5b3a45')
    if extra=='wings':
        for s in(1,-1):
            for (x,z,a,b,r) in((.23,.10,.22,.13,.65),(.17,-.07,.15,.095,-.35)):
                P.add(ball((s*x,-.22,body*.62+z),(a,.03,b),20,12,rot=(0,-s*r,0)),lambda p,s=s:hx('#ffffff','#8fdcd0',min(1,abs(p[0])/.42)),1)
        P.add(puff(star(),.085,.045,(0,-.20,body*.62)),'#ffd034',1)
    if extra=='cape':
        v=[];nu,nv=15,9
        for j in range(nv):
            t=j/(nv-1)
            for i in range(nu):
                u=i/(nu-1)*2-1; W=.15+.17*t
                v.append([u*W,-.155-.16*t+.10*u*u*(1-t*.4)+.018*math.cos(u*9)*t,body-.02-t*(body+.12)])
        f=grid_faces(nu,nv,False); P.add((v,f),'#ff7a3d',1); P.add(([[a,b+.018,c] for a,b,c in v],[tuple(reversed(q)) for q in f]),'#ffc79a',1)
        P.add(puff(star(),.11,.03,(0,-.25,body*.42),(-.22,0,0)),'#fff3b8',1)
        P.add(torus(.105,.03,(0,0,body-.01),sq=.8),'#ff7a3d',1)
    emit(P,'torsoMesh',torso)
    # ---- skirt swings on its own pivot
    if dress:
        sk=pivot('skirt',torso,(0,0,body*.32)); L=leg*(.62 if dress is True else dress); R=.30*wide+.05*(L>.35)
        prof=lambda k,dz:[(w*.90,0.0),(w*1.12,-L*.10),(R*.82*k,-L*.34),(R*.97*k,-L*.62),(R*1.03*k,-L*.86+dz),(R*1.02*k,-L*.98+dz),(R*.90*k,-L*.98+dz)]
        P=Part()
        P.add(lathe(prof(.95,-.055),64,wave=16,amp=.05,wstart=3,sq=.92),'#ffffff')
        P.add(lathe(prof(1,0),64,wave=8,amp=.075,wstart=2,sq=.92),lambda p:bottom if p[2]>-L*.80 else trim)
        P.add(lathe([(w*.93,.03),(w*1.02,.01),(w*1.02,-.03),(w*.93,-.05)],32,sq=.86),trim,1)
        emit(P,'skirtMesh',sk)
    # ---- arms (her right is +X)
    arm=body*.50
    for sd,s in(('R',1),('L',-1)):
        a=pivot('arm'+sd,torso,(s*(w*.98),0,body-.085)); P=Part()
        P.add(tube([(0,0,0),(s*.02,0,-arm)],[.050*wide,.043*wide]),skin)
        P.add(ball((s*.012,0,-.028),(.088*wide,.086*wide,.082),20,14,fn=lambda p:[p[0]*(1+.05*math.cos(8*math.atan2(p[1],p[0]))),p[1],p[2]]),top)
        P.add(torus(.058*wide,.017,(s*.014,0,-.095),seg=20,ring=8),trim)
        emit(P,'arm%sMesh'%sd,a)
        fa=pivot('fore'+sd,a,(s*.02,0,-arm)); P=Part()
        P.add(tube([(0,0,0),(0,.01,-arm*.80)],[.043*wide,.036*wide]),skin)
        P.add(ball((0,.012,-arm*.98),(.050*wide,.046*wide,.056*wide),16,12),skin)
        P.add(ball((-s*.04,.03,-arm*.92),(.018,.018,.032),10,8,rot=(0,s*.5,0)),skin)
        emit(P,'fore%sMesh'%sd,fa)
    # ---- legs
    th=leg*.50; sh=leg*.50
    for sd,s in(('R',1),('L',-1)):
        l=pivot('leg'+sd,hips,(s*.085*wide,0,0)); P=Part()
        c=skin if dress else bottom; r=.066*wide if dress else .082*wide
        P.add(tube([(0,0,.02),(0,0,-th)],[r*1.12,r]),c); emit(P,'leg%sMesh'%sd,l)
        k=pivot('shin'+sd,l,(0,0,-th)); P=Part()
        P.add(tube([(0,0,0),(0,0,-sh+.07)],[r,r*.86],18,12),lambda p:(sock if p[2]<-sh*.38 else c) if dress else c)
        if dress: P.add(torus(r*.98,.016,(0,0,-sh*.38),seg=20,ring=8),trim)
        else: P.add(torus(r*.95,.020,(0,0,-sh+.10),seg=20,ring=8),trim)
        P.add(ball((0,.045,-sh+.058),(.080*wide,.125*wide,.062),22,14,box=.85),shoe,1)
        P.add(ball((0,.045,-sh+.022),(.088*wide,.134*wide,.024),22,10,box=.7),'#ffffff')
        P.add(puff(star(),.040,.014,(0,-.085*wide,-sh+.070)),'#ffffff')   # heel star: players see their own heels
        emit(P,'shin%sMesh'%sd,k)
    # ---- head
    hd=pivot('head',torso,(0,0,body+.01)); H=head; cz=H*.93; P=Part(); hi=hx(hair,'#ffb7a8',.22)
    P.add(tube([(0,0,-.03),(0,0,.06)],[.05,.05]),skin)
    P.add(ball((0,0,cz),(H*1.03,H*.97,H*.94),36,26),skin)
    for s in(1,-1):
        P.add(ball((s*H*.385,H*.865,cz-H*.10),(H*.105,H*.05,H*.155),18,14,rot=(-.05,0,-s*.38)),'#4a2b33')
        P.add(ball((s*H*.415,H*.912,cz-H*.03),(H*.036,H*.018,H*.048),10,8),'#ffffff',2)
        P.add(ball((s*H*.350,H*.922,cz-H*.16),(H*.020,H*.012,H*.026),8,6),'#ffffff',2)
        P.add(ball((s*H*.60,H*.735,cz-H*.31),(H*.125,H*.035,H*.075),14,10,rot=(0,0,-s*.68)),'#ff9fb4')
        P.add(tube([(s*H*.27,H*.94,cz+H*.13),(s*H*.38,H*.915,cz+H*.165),(s*H*.49,H*.86,cz+H*.13)],[H*.016,H*.022,H*.014],8,8),hx(hair,'#4a2b33',.4))
        if style!='hijab': P.add(ball((s*H*1.0,0,cz-H*.12),(H*.12,H*.10,H*.17),12,10),skin)
    P.add(ball((0,H*.985,cz-H*.20),(H*.045,H*.04,H*.035),10,8),hx(skin,'#ff9f9f',.25))
    P.add(tube([(-H*.15,H*.91,cz-H*.345),(-H*.07,H*.925,cz-H*.405),(H*.07,H*.925,cz-H*.405),(H*.15,H*.91,cz-H*.345)],[H*.020]*4,8,12),'#b84a62')
    if style=='hijab':
        def fn(p):
            x,y,z=p
            d=math.hypot(x/.76,(z+.08)/.82); k=1.12
            if y>0: k=.90+.22*min(1,max(0,(d-.93)/.13))
            return [x*k,y*k,z*k+(.03 if y<0 else 0)]
        P.add(ball((0,-H*.02,cz),(H,H*.98,H*.98),64,48,fn=fn),hair)
        P.add(lathe([(H*.62,cz-H*.72),(H*.70,cz-H*.92),(H*.88,cz-H*1.15),(H*1.12,cz-H*1.50),(H*1.24,cz-H*1.86),(H*1.17,cz-H*1.90)],64,wave=11,amp=.05,wstart=2,sq=.86),lambda p:hair if p[2]>cz-H*1.80 else '#ffffff')
        P.add(puff(star(),.055,.03,(H*.60,H*.42,cz-H*1.02),(-.3,0,-1.0)),'#ffd034',1)
    else:
        low={'pigtails':-.78,'long':-.75,'bob':-.72,'short':-.66,'boy':-.66}[style]
        def fn(p):
            x,y,z=p; a=math.atan2(x,-y)          # 0 = straight back
            k=1.115+.012*math.cos(26*a)*(1-abs(z)**6)
            front=y>.12*(1-z)                     # face opening
            edge=.40-.30*x*x+.05*math.sin(x*7)
            if y>-.02:
                t=(edge-z)/.10 if y>.18 else (-.02-z+.30*(1-min(1,y/.18)*0))/.18
                if y>.18: k-= .27*min(1,max(0,t))
                else: k-=.27*min(1,max(0,(-.10-z)/.14))
            if z<low: k-=.30*min(1,(low-z)/.16)
            if style=='pigtails' and y<.2 and z>low: k-=.035*math.exp(-(x/.045)**2)   # centre parting
            return [x*k,y*k,z*k]
        P.add(ball((0,-H*.03,cz+H*.02),(H,H,H*.98),72,48,fn=fn),lambda p:hx(hair,'#ffb7a8',.30*math.exp(-(((p[2]-cz)/H-.62-.10*math.cos(p[0]/H*3))/.10)**2)*max(0,1-(p[0]/H/.85)**2)))
        for i in range(6 if style in('pigtails','bob','long') else 5):              # fringe
            n=5 if style in('pigtails','bob','long') else 4; u=i/n*2-1
            P.add(ball((u*H*.66,H*(.90-.42*u*u),cz+H*(.50-.10*u*u)),(H*.21,H*.13,H*.25),14,12,rot=(-.35,u*.5,-u*.75)),hair)
        if style=='pigtails': 
            for s in(1,-1): P.add(ball((s*H*.93,-H*.25,cz+H*.30),(H*.20,H*.20,H*.20),14,12),hair)
        if style=='bob':
            P.add(ball((0,-H*.12,cz-H*.35),(H*1.16,H*1.02,H*.58),56,24,fn=lambda p:[p[0],p[1]*(1 if p[1]<0 else .45),p[2]*(1 if p[2]>0 else .85)]),hair)
            P.add(torus(H*1.13,H*.055,(0,-H*.06,cz+H*.10),(math.radians(68),0,0),arc=math.pi),'#2fb3a3',1); badge(P,(H*.62,-H*.12,cz+H*1.02),H*.24,rot=(0,.5,0))
        if style=='long':
            P.add(torus(H*1.12,H*.05,(0,-H*.02,cz+H*.12),(math.radians(72),0,0),arc=math.pi),'#ffffff',1)
        if style in('short','boy'):
            for i in range(5): P.add(ball(((i-2)*H*.26,-H*.05+H*.12*(i%2),cz+H*(1.03-.05*abs(i-2))),(H*.20,H*.26,H*.13),12,10,rot=(.35,(i-2)*.28,0)),hair)
        if style=='boy':
            P.add(ball((0,-H*.08,cz+H*.36),(H*1.17,H*1.14,H*.86),40,20,fn=lambda p:[p[0],p[1],max(p[2],-.12)]),'#fff0b3')
            P.add(ball((0,H*.98,cz+H*.34),(H*.62,H*.42,H*.05),24,10),'#2f86dc'); P.add(ball((0,-H*.08,cz+H*1.22),(H*.10,)*3,12,8),'#2f86dc')
            for s in(1,-1): P.add(ball((s*H*.62,-H*.10,cz+H*1.14),(H*.24,H*.13,H*.24),18,12),'#fff0b3')
    emit(P,'headMesh',hd)
    if style=='pigtails':
        for sd,s in(('R',1),('L',-1)):
            t=pivot('tail'+sd,hd,(s*H*1.10,-H*.28,cz+H*.34)); P=Part()
            P.add(tube([(0,0,0),(s*H*.42,-H*.08,-H*.12),(s*H*.62,-H*.14,-H*.62),(s*H*.46,-H*.10,-H*1.12),(s*H*.60,-H*.10,-H*1.42)],[H*.13,H*.27,H*.32,H*.20,H*.035],30,22,groove=7,gamp=.07),lambda p:hx(hair,'#ffb7a8',.30*math.exp(-((p[2]/H+.32)/.13)**2)))
            P.add(torus(H*.17,H*.085,(s*H*.05,0,-H*.02),(0,math.pi/2,0),20,10),'#ffd034',1); emit(P,'tail%sMesh'%sd,t)
    if style=='long':
        t=pivot('tailR',hd,(0,-H*.62,cz-H*.10)); P=Part()
        P.add(tube([(0,0,H*.35),(0,-H*.22,-H*.35),(0,-H*.20,-H*1.05),(0,-H*.34,-H*1.75),(0,-H*.24,-H*2.15)],[H*.70,H*.86,H*.80,H*.58,H*.10],48,26,groove=11,gamp=.045,flat=.42),lambda p:hx(hair,'#ffb7a8',.22*math.exp(-((p[2]/H+1.35)/.16)**2)))
        P.add(ball((0,-H*.40,-H*.70),(H*.80,H*.34,H*.11),30,10),'#ffd034',1); emit(P,'tailRMesh',t)
    return root

if __name__=='__main__':
    only=sys.argv[1:] or ['girl','boy','mama','hijab','papa','friendgirl','friendboy']
    skin='#f7c9a4'
    C=dict(
     girl=lambda:character('girl',1.0,.40,.40,.305,skin,'#5a3630','pigtails','#fff6e0','#ffd034','#3d8fdc','#ff7a3d',dress=False,extra='rocket'),
     boy=lambda:character('boy',1.0,.40,.40,.305,skin,'#4a302c','short','#fff6e0','#ffd034','#3d8fdc','#ff7a3d',dress=False,extra='rocket'),
     mama=lambda:character('mama',1.12,.66,.50,.270,skin,'#6b4036','long','#fffaf0','#ffd98a','#4db8ab','#ffffff',dress=.66),
     hijab=lambda:character('hijab',1.12,.66,.50,.255,skin,'#4db8ab','hijab','#fffaf0','#ffd98a','#fff3dc','#2f86dc',dress=.80),
     papa=lambda:character('papa',1.18,.70,.54,.255,'#eebb92','#3f2a2a','short','#ff9a5c','#ffffff','#4a6fa5','#ffffff',dress=False,extra='bunnybag',wide=1.22),
     friendgirl=lambda:character('friendgirl',1.0,.40,.40,.305,skin,'#7a4a34','bob','#ffffff','#ffd034','#3fb9a8','#2f86dc',dress=False,extra='wings'),
     friendboy=lambda:character('friendboy',1.02,.42,.40,.300,skin,'#4a302c','boy','#ffffff','#a9e3d0','#5cbf8a','#2f86dc',dress=False,extra='cape',wide=1.05))
    for n in only: reset(); C[n](); save(n); print('saved',n)
