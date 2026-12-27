"""Props for the beach, snow and night worlds. The candy world lives in props.py."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
HOT,WHITE,CREAM,TEAL,LEMON,SKY,DARK='#ff7f45','#ffffff','#fff3e0','#58c7b8','#ffd34d','#a9d8ff','#3a3358'
reset(); X=[0]
def done(P,name,**k):
    emit(P,name,None,(X[0],0,0),**k); X[0]+=4
def face(P,x,y,z,s=1,ink='#5b3140'):
    for k in(1,-1):
        P.add(ball((x+k*.13*s,y,z),(.030*s,.018*s,.042*s),12,8),ink); P.add(ball((x+k*.225*s,y+.012,z-.055*s),(.042*s,.014*s,.026*s),12,8),'#ffa58f')
    P.add(tube([(x-.045*s,y-.004,z-.03*s),(x,y-.008,z-.062*s),(x+.045*s,y-.004,z-.03*s)],[.010*s]*3,8,8),ink)
def bands(axis,n,cols): return lambda p:cols[int((math.atan2(p[axis],p[0])/(2*math.pi)%1)*n)%len(cols)]

# ===== beach. NOTE: obstacles are seen from -Y, so their faces live at negative Y.
P=Part(); C='#ff6f52'                                                               # jump over: a wide, sleepy crab
P.add(ball((0,0,.30),(.52,.34,.25),32,18),C,1); P.add(ball((0,-.10,.20),(.40,.26,.15)),'#ffc9a8')
for s in(1,-1):
    P.add(tube([(s*.42,-.05,.28),(s*.62,-.10,.34),(s*.72,-.12,.42)],[.06,.055,.05],10,10),C); P.add(ball((s*.76,-.13,.50),(.17,.11,.14),18,12),C,1); P.add(ball((s*.76,-.15,.62),(.06,.10,.09),12,8),CREAM)
    P.add(tube([(s*.16,-.10,.46),(s*.18,-.14,.62)],[.035,.035],8,6),C); P.add(ball((s*.18,-.15,.66),(.085,.075,.085),14,10),WHITE); P.add(ball((s*.18,-.218,.66),(.036,.018,.045),10,8),'#5b3140')
    for k in range(3): P.add(tube([(s*(.30+k*.09),.05*k,.18),(s*(.48+k*.09),.05*k-.05,.14),(s*(.52+k*.09),.05*k-.08,.02)],[.045,.04,.03],8,8),C)
P.add(tube([(-.07,-.335,.32),(0,-.345,.275),(.07,-.335,.32)],[.015]*3,8,8),'#5b3140'); done(P,'crab')
P=Part(); S,S2='#f0c479','#e2ad5c'                                                  # go around: sandcastle
P.add(lathe([(.001,0),(.72,0),(.70,.12),(.62,.62),(.001,.66)],36),S)
for x,y,h,r in((-.42,-.20,.98,.21),(.42,-.20,.98,.21),(0,.12,1.42,.30)):
    P.add(lathe([(r*1.1,.2),(r,h),(r*1.2,h+.05),(r*1.2,h+.16),(.001,h+.16)],24,(x,y,0)),S)
    for k in range(6): P.add(ball((x+r*math.cos(k*1.047),y+r*math.sin(k*1.047),h+.20),(r*.28,)*3,10,8,.6),S2)
P.add(ball((0,-.60,.20),(.17,.10,.24),20,12,.8),'#a8743a'); P.add(tube([(0,.12,1.5),(0,.12,2.02)],[.018,.018],8,4),WHITE); badge(P,(0,.10,2.05),.20)
for x,z in((-.42,.62),(.42,.62)): P.add(ball((x,-.42,z),(.06,.03,.06),12,8),TEAL,1)
face(P,0,-.655,.52,1.15); done(P,'sandcastle')
P=Part(); P.add(tube([(0,0,0),(.12,0,.9),(.42,0,2.1),(.62,0,2.75)],[.19,.14,.11,.10],14,40),lambda p:'#c99a66' if math.sin(p[2]*17)>-.3 else '#a97a4a')
for k in range(8):
    a=k*math.pi/4+.2; g=('#4fbf82','#72d296')[k%2]
    P.add(ball((.62,0,2.80),(.62,.17,.05),22,10,fn=lambda p:[p[0]+1,p[1]*(1-.25*p[0]),p[2]+(p[0]+1)*2.2-(p[0]+1)**2*3.1-abs(p[1])*1.4],rot=(0,0,a)),g)
for a in(.3,2.3,4.4): P.add(ball((.62+.15*math.cos(a),.15*math.sin(a),2.66),(.12,.12,.13),14,10),'#8a5a35')
done(P,'palm')
P=Part(); P.add(tube([(0,0,-.1),(0,0,2.1)],[.045,.045],10,6),WHITE)
P.add(ball((0,0,1.62),(1.15,1.15,.62),48,20,fn=lambda p:[p[0],p[1],p[2] if p[2]>0 else p[2]*.02]),bands(1,8,(HOT,WHITE)),1); P.add(ball((0,0,2.26),(.09,.09,.09),12,8),LEMON,1)
P.add(ball((.55,-.75,.05),(.42,.85,.05),24,8,.4,rot=(0,0,.25)),lambda p:TEAL if math.sin(p[1]*9)>0 else CREAM); done(P,'umbrella')
P=Part(); P.add(ball((0,0,.42),(.42,.42,.42),48,24,rot=(.5,.35,0)),lambda p:(HOT,WHITE,SKY,WHITE,LEMON,WHITE)[int((math.atan2(p[1],p[0])/(2*math.pi)%1)*6)%6],1); done(P,'beachball')
P=Part(); P.add(ball((0,0,.30),(.42,.13,.34),56,16,fn=lambda p:[p[0]*(1+.05*math.cos(9*math.atan2(p[0],p[2]+1))),p[1],p[2]*(1 if p[2]>0 else .85)]),lambda p:'#ffb59c' if math.sin(math.atan2(p[0],p[2])*16)>0 else '#ffe0d0',1)
P.add(ball((0,0,.02),(.16,.12,.07)),'#ffb59c',1); done(P,'shell')

# ===== snow
P=Part()                                                                            # jump over: three snowballs in scarves
for x,r,c in((-.60,.28,HOT),(0,.33,TEAL),(.60,.28,'#5a9bea')):
    P.add(ball((x,0,r*.92),(r,r,r*.95),28,18),'#f4faff'); P.add(ball((x,0,r*1.62),(r*.62,r*.62,r*.42),20,12),c); P.add(ball((x,0,r*2.08),(r*.2,)*3,10,8),WHITE); face(P,x,-r-.002,r*.98,.75)
done(P,'snowballs')
P=Part(); P.add(ball((0,0,.52),(.60,.56,.54),32,20),'#f4faff'); P.add(ball((0,0,1.30),(.43,.41,.40),30,18),'#f9fcff')      # go around: snowman
P.add(torus(.37,.10,(0,0,.98),None,36,12),HOT); P.add(ball((.24,-.40,.78),(.10,.06,.24),14,10,.7,rot=(0,.15,0)),HOT)
P.add(lathe([(.001,0),(.44,0),(.46,.05),(.29,.07),(.27,.42),(.001,.45)],32,(0,0,1.60)),'#3f6fb5',1); P.add(torus(.285,.035,(0,0,1.71),None,32,8),LEMON)
P.add(tube([(0,-.40,1.30),(0,-.68,1.27)],[.065,.012],10,8),'#ff8f3a')
for z in(.42,.66): P.add(ball((0,-.55 if z<.5 else -.535,z),(.05,.03,.05),12,8),'#4a5a80')
for s in(1,-1):
    P.add(tube([(s*.50,0,.72),(s*.74,-.05,.98)],[.035,.025],8,6),'#9a6b45'); P.add(ball((s*.76,-.05,1.02),(.10,.08,.11),12,8),TEAL)
    P.add(ball((s*.15,-.385,1.40),(.038,.022,.052),12,8),'#3a3358'); P.add(ball((s*.26,-.345,1.27),(.055,.02,.035),12,8),'#ffa58f')
done(P,'snowman')
P=Part(); P.add(tube([(0,0,0),(0,0,.7)],[.15,.13]),'#a97a55')
for z,r,h in((.45,.95,1.15),(1.10,.75,1.05),(1.75,.52,1.00)):
    P.add(lathe([(.001,z+.06),(r*.9,z),(r,z+.10),(r*.55,z+h*.48),(.02,z+h)],40,wave=9,amp=0),lambda p,z=z,h=h,r=r:'#ffffff' if p[2]>z+h*.40+.05*math.sin(math.atan2(p[1],p[0])*7) else '#4fae9a')
badge(P,(0,0,2.86),.22); done(P,'pine')
P=Part(); P.add(ball((0,0,0),(1.35,1.35,1.15),56,32,fn=lambda p:[p[0],p[1],max(p[2],-.02)]),lambda p:'#cfe6fb' if (p[2]*3.6)%1<.14 or ((math.atan2(p[1],p[0])*2.6+(.5 if int(p[2]*3.6)%2 else 0))%1<.10 and p[2]<.95) else '#f6fbff')
P.add(torus(.50,.16,(0,-1.28,.06),(math.pi/2,0,0),32,12,arc=math.pi),WHITE); P.add(ball((0,-1.24,.06),(.48,.10,.48),24,14,fn=lambda p:[p[0],p[1],max(p[2],0)]),'#5b86c4'); done(P,'igloo')
P=Part(); D='#3f5a8f'
P.add(ball((0,0,.48),(.32,.29,.46)),D); P.add(ball((0,-.09,.42),(.24,.23,.36)),WHITE); P.add(ball((0,-.13,.72),(.21,.17,.15)),WHITE); P.add(tube([(0,-.27,.70),(0,-.38,.68)],[.055,.015],10,6),'#ff9c35')
for s in(1,-1):
    P.add(ball((s*.31,-.02,.46),(.06,.12,.24),14,10,rot=(0,-s*.35,0)),D); P.add(ball((s*.13,-.12,.04),(.11,.16,.05),12,8),'#ff9c35'); P.add(ball((s*.10,-.285,.78),(.028,.018,.038),10,8),'#2a2745')
P.add(torus(.25,.06,(0,-.02,.60),None,28,10),HOT); done(P,'penguin')
P=Part()
for x,y,h,r,t in((0,0,1.5,.26,0),(.32,-.05,.95,.19,.28),(-.32,.04,1.1,.20,-.25),(.10,-.25,.6,.14,.1)): P.add(lathe([(r*.8,0),(r,h*.55),(.01,h)],6,(x,y,0),rot=(0,t,0)),lambda p:'#e9f7ff' if p[2]>.7 else '#9fd4f7',1)
done(P,'ice')

# ===== night, among the stars
P=Part()                                                                            # jump over: three small planets
for x,r,c,c2 in((-.60,.25,'#ff9d6b','#ffc49a'),(0,.29,'#6fd6c8','#b4f0e4'),(.60,.25,'#ffd34d','#ffeaa0')):
    P.add(ball((x,0,r+.06),(r,r,r),28,18),lambda p,c=c,c2=c2,x=x:c if math.sin(p[2]*26+(p[0]-x)*4)>-.2 else c2,2); P.add(torus(r*1.32,.035,(x,0,r+.06),(.38,.18,0),40,8,sq=.6),'#fff6dc',2); face(P,x,-r-.003,r+.12,.72)
done(P,'planets')
P=Part(); P.add(lathe([(.001,.24),(.30,.26),(.46,.62),(.48,1.02),(.36,1.52),(.16,1.86),(.01,1.98)],40),lambda p:HOT if p[2]>1.42 else '#f7f8ff',1)      # go around: rocket
P.add(torus(.40,.035,(0,0,1.40),None,36,8),LEMON); P.add(ball((0,-.42,1.16),(.20,.07,.20),24,12),'#8fd6ff',2); P.add(torus(.20,.04,(0,-.44,1.16),(math.pi/2-.14,0,0),28,10),LEMON,1)
for a in(-math.pi/2,math.pi/6,5*math.pi/6): P.add(ball((.50*math.cos(a),.50*math.sin(a),.34),(.24,.06,.34),18,12,.8,rot=(0,.35,a)),HOT,1)
P.add(lathe([(.001,-.02),(.16,.06),(.22,.26),(.001,.28)],24),LEMON,2); face(P,0,-.485,.80,1.25); done(P,'rocket')
P=Part(); P.add(ball((0,0,1.9),(.72,.72,.72),40,26),lambda p:('#ff9fb0','#ffc7b8','#ffe0c4')[int((p[2]*4.2+.25*math.sin(p[0]*4))%3)],2); P.add(torus(1.14,.11,(0,0,1.9),(.35,.22,0),64,10,sq=.35),'#ffe7a8',2); done(P,'saturn',ao=.1)
P=Part()
for x,y,h,r,t in((0,0,1.5,.27,.05),(.34,-.06,.95,.2,.32),(-.34,.04,1.15,.2,-.3),(-.08,-.28,.6,.15,-.1)): P.add(lathe([(r*.7,0),(r,h*.6),(.01,h)],6,(x,y,0),rot=(0,t,0)),lambda p:'#c6f6ff' if p[2]>.75 else '#79a8ff',2)
done(P,'crystal')
P=Part(); P.add(tube([(0,0,0),(0,0,1.5)],[.06,.05],10,8),'#8f93d8')
P.add(tube([(.62*math.cos(a),0,2.1+.62*math.sin(a)) for a in [math.pi*(.32+k*.17) for k in range(9)]],[.02,.13,.20,.24,.26,.24,.20,.13,.02],16,40,flat=.7),'#ffe48a',2); badge(P,(.22,-.02,2.12),.24,mat=2); done(P,'moonlamp',ao=.1)
P=Part()
for x,y,h,r,c in((0,0,.95,.52,'#6fe0d0'),(.52,-.15,.55,.32,'#ff9fb0'),(-.45,-.1,.42,.27,'#ffd76a')):
    P.add(tube([(x*.7,y,0),(x,y,h)],[.12,.09],12,10),'#f1ecff'); P.add(ball((x,y,h),(r,r,r*.8),28,16,fn=lambda p:[p[0],p[1],p[2] if p[2]>0 else p[2]*.2]),c,2)
    for a in range(5): P.add(ball((x+r*.62*math.cos(a*1.26+.9),y+r*.62*math.sin(a*1.26+.9),h+r*.60),(r*.15,r*.15,r*.08),10,6),WHITE,2)
done(P,'glowshroom')
save('worlds'); print('saved worlds')
