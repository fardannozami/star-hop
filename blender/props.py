import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
SKYB,HOT,WHITE,CREAM,MINT,TEAL,LEMON,SKY='#7cc4f5','#ff7f45','#ffffff','#fff3e0','#a9e8c8','#58c7b8','#ffd34d','#a9d8ff'
random.seed(7); X=[0]
def done(P,name,**k):
    emit(P,name,None,(X[0],0,0),**k); X[0]+=4
def spiral(a,b,n=6,tw=5): return lambda p:a if math.sin(math.atan2(p[2],p[0])*n/2+math.hypot(p[0],p[2])*tw)>0 else b
def sprinkles(P,pts):
    for (x,y,z),c in zip(pts,[WHITE,LEMON,MINT,TEAL,SKY,HOT]*20):
        P.add(tube([(x-.03,y,z),(x+.03,y+.015,z+.01)],[.014,.014],8,4,caps=True),c)
def face(P,y,z,s=1):
    for k in(1,-1):
        P.add(ball((k*.13*s,y,z),(.030*s,.018*s,.042*s),12,8),'#5b3140'); P.add(ball((k*.225*s,y+.012,z-.055*s),(.042*s,.014*s,.026*s),12,8),'#ffa58f')
    P.add(tube([(-.045*s,y-.004,z-.03*s),(0,y-.008,z-.062*s),(.045*s,y-.004,z-.03*s)],[.010*s]*3,8,8),'#5b3140')

# NOTE: obstacles are seen from -Y (the camera side) so their faces live at negative Y.
# --- jump over these (low, one lane wide = 1.9)
P=Part(); P.add(tube([(-.62,0,.26),(.62,0,.26)],[.26,.26],36,40),lambda p:HOT if math.sin(p[0]*11+math.atan2(p[2]-.26,p[1])*1)>0 else WHITE,1)
for s in(1,-1): P.add(lathe([(.05,0),(.12,.06),(.27,.22),(.29,.27),(.02,.16)],40,(s*.70,0,.26),12,.16,1,rot=(0,s*math.pi/2,0)),'#ffd9a8',1)
face(P,-.262,.30,1.0); done(P,'candy')
P=Part()
for i,(c,x) in enumerate((('#cfe8ff',-.60),(WHITE,0),('#d9f5ec',.60))):
    P.add(ball((x,0,.23),(.29,.27,.23),28,18,.72),c); face(P,-.262,.25,.8)
    for v in range(0): pass
P2=Part(); P2=P; 
for x in(-.60,.60):
    face(P2,0,0,.001)
done(P,'marshmallow')
P=Part()
for x,c,h,r in((-.58,HOT,.30,.33),(0,TEAL,.38,.36),(.58,'#ffb938',.28,.32)):
    P.add(tube([(x,0,0),(x,0,h*.75)],[.13,.10]),CREAM); P.add(ball((x,0,h*.72),(r,r,.25),28,16,fn=lambda p:[p[0],p[1],p[2] if p[2]>0 else p[2]*.25]),c)
    for a in range(5): P.add(ball((x+r*.62*math.cos(a*1.26+.3),r*.62*math.sin(a*1.26+.3),h*.72+.195),(.06,.06,.022),10,6),WHITE)
done(P,'mushrooms')
P=Part()
for x,g in((-.60,'#7cc4f5'),(0,'#fff0c2'),(.60,'#8fd9b6')):
    P.add(torus(.18,.115,(x,0,.29),(math.pi/2,0,0),32,16),'#f0bd86'); P.add(torus(.18,.118,(x,-.022,.29),(math.pi/2,0,0),32,16,sq=.92),g)
    sprinkles(P,[(x+.18*math.cos(a)*(1+.2*(i%2)),-.135,.29+.18*math.sin(a)*(1+.2*(i%2))) for i,a in enumerate([k*.9 for k in range(7)])])
done(P,'donuts')
# --- go around these (tall)
P=Part(); P.add(lathe([(.001,0),(.46,0),(.50,.10),(.66,.70),(.60,.70)],64,wave=20,amp=.035,wstart=1),'#8fd0f5')
for z,r,h in((.80,.68,.24),(1.10,.52,.21),(1.36,.34,.18),(1.56,.17,.15)): P.add(ball((0,0,z),(r,r,h),40,16,fn=lambda p:[p[0]*(1+.05*math.cos(9*math.atan2(p[1],p[0])+p[2]*3)),p[1]*(1+.05*math.cos(9*math.atan2(p[1],p[0])+p[2]*3)),p[2]]),'#fffafc')
P.add(ball((0,0,1.78),(.16,.16,.15),20,14),'#f2554a',1); P.add(tube([(0,0,1.9),(.05,0,2.02),(.14,0,2.08)],[.014,.014,.012],8,8),MINT)
sprinkles(P,[(.58*math.cos(a),.58*math.sin(a)*1.0,.93) for a in [k*.55 for k in range(11)]]+[(.43*math.cos(a),.43*math.sin(a),1.22) for a in [k*.7 for k in range(9)]])
face(P,-.63,.44,1.5); done(P,'cupcake')
P=Part(); B='#e9b57c'; M='#fff1da'
P.add(ball((0,0,.50),(.46,.40,.50)),B); P.add(ball((0,-.13,.48),(.33,.30,.38)),M); P.add(ball((0,-.02,1.22),(.45,.41,.39),30,20),B)
for s in(1,-1):
    P.add(ball((s*.34,.02,1.53),(.16,.10,.16)),B); P.add(ball((s*.34,-.05,1.53),(.10,.06,.10)),HOT)
    P.add(ball((s*.46,-.12,.66),(.13,.14,.27),rot=(.5,-s*.5,0)),B); P.add(ball((s*.32,-.38,.16),(.17,.25,.17)),B); P.add(ball((s*.32,-.60,.17),(.11,.04,.11)),HOT)
P.add(ball((0,-.36,1.12),(.18,.11,.13)),M); P.add(ball((0,-.46,1.17),(.045,.03,.034),12,8),'#5b3140')
face(P,-.405,1.30,1.25); badge(P,(0,-.36,.86),.24); done(P,'teddy')
P=Part()
for z,w,h,c,r,a in((0,1.10,.62,WHITE,HOT,0),(.62,.84,.52,SKYB,WHITE,.25),(1.14,.60,.42,TEAL,WHITE,-.2)):
    P.add(ball((0,0,z+h/2),(w/2,w/2,h/2),36,24,.28,rot=(0,0,a)),c)
    for q in(0,math.pi/2): P.add(ball((0,0,z+h/2),(w*.09,w/2+.012,h/2+.012),16,24,.28,rot=(0,0,a+q)),r,1)
badge(P,(0,0,1.68),.34); done(P,'gifts')
# --- reach up / collect
P=Part(); P.add(ball((0,0,.02),(.31,.31,.37),24,18),lambda p:'#fff0c0' if (p[0]+.13)**2+(p[2]-.17)**2<.006 and p[1]<0 else HOT,1); P.add(lathe([(.001,.06),(.05,0),(.001,0)],12,(0,0,-.33)),HOT,1)
P.add(tube([(0,0,-.34),(.04,0,-.6),(-.03,0,-.85),(.02,0,-1.1)],[.007]*4,6,14),WHITE); done(P,'balloon',ao=0)
P=Part(); badge(P,(0,0,0),.36); done(P,'star',ao=0)
# --- scenery
for nm,a,b in(('lolly',HOT,WHITE),('lolly2',TEAL,WHITE)):
    P=Part(); P.add(tube([(0,0,0),(0,0,1.7)],[.07,.07]),WHITE); P.add(ball((0,0,2.35),(.78,.20,.78),144,90,.92),(lambda a,b:lambda p:a if math.sin(math.atan2(p[2]-2.35,p[0])*3+math.hypot(p[0],p[2]-2.35)*9)>0 else b)(a,b),1); badge(P,(0,-.10,1.55),.26); done(P,nm)
for nm,c,c2 in(('cotton','#8fd9a0','#dff6dd'),('cotton2','#6cc9a0','#c8f0d2'),('cotton3','#ffd26b','#fff3c4')):
    P=Part(); P.add(tube([(0,0,0),(.05,0,.7),(0,0,1.4)],[.16,.11,.10]),'#d9a878'); L=[(0,0,1.95,.72)]+[(.52*math.cos(k*1.05),.52*math.sin(k*1.05),1.62+.18*(k%2),.42) for k in range(6)]+[(.2,.1,2.5,.45),(-.25,-.1,2.4,.38)]
    for x,y,z,r in L: P.add(ball((x,y,z),(r,r,r*.92),22,14),(lambda c,c2:lambda p:c2 if False else hexmix(c,c2,(p[2]-1.3)/1.6))(c,c2)) if False else P.add(ball((x,y,z),(r,r,r*.92),22,14),lambda p,c=c,c2=c2:'#'+''.join('%02x'%round(int(c[i:i+2],16)*(1-min(1,max(0,(p[2]-1.3)/1.5)))+int(c2[i:i+2],16)*min(1,max(0,(p[2]-1.3)/1.5))) for i in(1,3,5)))
    done(P,nm)
P=Part(); P.add(lathe([(.001,0),(.10,.02),(.52,1.25),(.56,1.27),(.50,1.33)],32,(0,0,0)),lambda p:'#f3c48f' if math.sin(math.atan2(p[1],p[0])*10+p[2]*14)*math.sin(math.atan2(p[1],p[0])*10-p[2]*14)>-.35 else '#dfa468')
for z,r,c in((1.45,.60,'#8fd0f5'),(1.98,.50,'#fffafc'),(2.42,.37,'#c9f0e2')): P.add(ball((0,0,z),(r,r,r*.8),32,18,fn=lambda p:[p[0]*(1+.03*math.cos(11*math.atan2(p[1],p[0]))),p[1]*(1+.03*math.cos(11*math.atan2(p[1],p[0]))),p[2]]),c)
P.add(ball((0,0,2.80),(.15,.15,.14)),'#f2554a',1); done(P,'icecream')
P=Part()
for x,y,z,r in((0,0,.32,.62),(.62,.05,.22,.44),(-.64,0,.24,.46),(1.05,0,.10,.26),(-1.08,0,.12,.28),(.22,-.25,.16,.42),(-.28,-.22,.14,.40)): P.add(ball((x,y,z),(r,r*.8,r*.78),22,14),lambda p:'#ffffff' if p[2]>.22 else '#e6f3ff')
done(P,'cloud',ao=.14)
P=Part(); P.add(lathe([(.001,0),(.95,0),(1.02,.15),(1.02,1.25),(.95,1.4),(.001,1.4)],48),CREAM); P.add(ball((0,0,1.35),(1.42,1.42,1.05),48,24,fn=lambda p:[p[0],p[1],p[2] if p[2]>0 else p[2]*.16]),SKYB)
for a,b,r in((0,.95,.0),(.9,.60,1),(2.0,.62,1),(3.1,.58,1),(4.2,.62,1),(5.3,.60,1)):
    q=1.42*math.cos(b) if r else 0; P.add(ball((q*math.cos(a),q*math.sin(a),1.35+1.05*(math.sin(b) if r else 1)-.03),(.24,.24,.09),18,8),WHITE)
P.add(ball((0,-1.0,.48),(.30,.07,.50),24,14,.8),HOT); P.add(ball((.18,-1.07,.46),(.035,)*3,8,6),LEMON); P.add(puff(star(),.13,.04,(0,-1.08,.70)),WHITE)
for s in(1,-1): P.add(ball((s*.62,-.80,.80),(.19,.06,.19),18,12,rot=(0,0,s*.66)),SKY,1); P.add(torus(.19,.035,(s*.62,-.82,.80),(math.pi/2,0,s*.66),24,8),WHITE)
done(P,'house')
P=Part(); W='#fffafc'
P.add(ball((0,0,.34),(.25,.22,.33)),W); P.add(ball((0,-.02,.82),(.27,.25,.24)),W)
for s in(1,-1):
    P.add(ball((s*.11,0,1.20),(.075,.05,.24),14,12,rot=(0,s*.16,0)),W); P.add(ball((s*.112,-.035,1.20),(.040,.03,.17),12,10,rot=(0,s*.16,0)),SKYB)
    P.add(ball((s*.27,-.04,.52),(.07,.07,.17),12,10,rot=(0,-s*2.4,0)),W); P.add(ball((s*.13,-.11,.06),(.11,.16,.07)),W)
face(P,-.262,.84,.82); badge(P,(0,-.22,.58),.15); done(P,'bunny')
P=Part()
for k in range(5): P.add(ball((.11*math.cos(k*1.257),0,.44+.11*math.sin(k*1.257)),(.085,.04,.085),14,8),SKYB)
P.add(ball((0,-.03,.44),(.065,.045,.065),12,8),LEMON); P.add(tube([(0,.02,0),(.02,.02,.4)],[.018,.018],8,8),MINT)
for s in(1,-1): P.add(ball((s*.08,.02,.14),(.09,.02,.04),12,8,rot=(0,-s*.5,0)),MINT)
done(P,'flower')
P=Part()
for i,c in enumerate(('#ff9a8c','#ffc48f','#ffe9a3','#b9ecd6','#b5dcff','#b9b8f5')): P.add(torus(9-i*.62,.33,(0,0,0),(math.pi/2,0,0),72,10,arc=math.pi,sq=.7),c)
done(P,'rainbow',ao=0)
P=Part()                                                                            # archway: striped posts and a giant star
P.add(torus(3.9,.20,(0,0,1.2),(math.pi/2,0,0),80,16,arc=math.pi),lambda p:HOT if math.sin(math.atan2(p[2]-1.2,p[0])*22+math.atan2(p[1],math.hypot(p[0],p[2]-1.2)-3.9))>0 else WHITE,1)
for s in(1,-1): P.add(tube([(s*3.9,0,-.2),(s*3.9,0,1.2)],[.20,.20],16,30),lambda p:HOT if math.sin(p[2]*5.6+math.atan2(p[1],abs(p[0])-3.9))>0 else WHITE,1); P.add(ball((s*3.9,0,0),(.55,.5,.36)),WHITE)
badge(P,(0,-.15,5.15),1.25); done(P,'arch')
P=Part(); WALL='#fffaf0'                                                            # castle, about 12 wide
def tower(x,y,r,h,roof,flag=True):
    P.add(lathe([(r*1.12,0),(r,.3),(r*.94,h),(r*1.16,h+.18),(r*1.16,h+.5),(r*.9,h+.5)],40,(x,y,0)),WALL)
    P.add(lathe([(r*1.34,h+.42),(r*1.25,h+.55),(r*.72,h+r*1.5+.4),(r*.28,h+r*2.6+.4),(.01,h+r*3.4+.4)],40,(x,y,0)),roof,1)
    for k in range(12): P.add(ball((x+r*1.30*math.cos(k*math.pi/6),y+r*1.30*math.sin(k*math.pi/6),h+.44),(r*.19,)*3,10,8),WHITE)
    P.add(ball((x,y-r*.95,h*.72),(r*.24,.08,r*.40),18,12),'#ffd98a',2); P.add(puff(star(),r*.22,.05,(x,y-r*1.02,h*.72-r*.75)),HOT)
    if flag: badge(P,(x,y,h+r*3.4+.52),r*.52)
tower(0,1.2,1.45,6.2,HOT); tower(-2.6,.5,1.05,4.3,TEAL); tower(2.6,.5,1.05,4.3,TEAL); tower(-4.9,0,1.15,3.0,SKYB); tower(4.9,0,1.15,3.0,SKYB)
P.add(ball((0,.2,1.45),(4.8,.75,1.5),40,20,.22),WALL)
for i in range(9): P.add(ball(((i-4)*1.0,-.45,3.0),(.34,.22,.30),12,10,.5),WALL)
P.add(ball((0,-.52,1.2),(1.35,.12,1.55),36,20,.75),SKYB); P.add(ball((0,-.60,1.05),(1.10,.12,1.38),36,20,.75),'#3d8fdc'); P.add(puff(star(),.5,.12,(0,-.72,1.35)),WHITE); badge(P,(0,-.75,3.0),.95)
done(P,'castle')
save('props'); print('saved props')
