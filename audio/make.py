"""Original music and sound effects for Star Hop, synthesised from scratch."""
import numpy as np, subprocess, sys, os
SR=44100; OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'public/audio'); rng=np.random.default_rng(3)
N={n:i for i,n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
hz=lambda n:440*2**((N[n[:-1]]+12*(int(n[-1])+1)-69)/12)
T=lambda d:np.arange(int(SR*d))/SR
def edge(x,a=.003,r=.02):
    n=len(x); e=np.ones(n); k=int(a*SR); q=int(r*SR); e[:k]=np.linspace(0,1,k); e[-q:]*=np.linspace(1,0,q); return x*e
def box(f,d=1.3): t=T(d); return edge(np.sin(2*np.pi*f*t)*np.exp(-t*3.6)+.35*np.sin(2*np.pi*f*3.0*t)*np.exp(-t*9)+.14*np.sin(2*np.pi*f*6.2*t)*np.exp(-t*22))
def marimba(f,d=.5): t=T(d); return edge(np.sin(2*np.pi*f*t)*np.exp(-t*8)+.3*np.sin(2*np.pi*f*4*t)*np.exp(-t*26))
def uke(f,d=.6):
    n=int(SR/f); b=rng.uniform(-1,1,n); b=np.convolve(np.r_[b,b,b],np.ones(5)/5,'same')[n:2*n]; out=np.empty(int(SR*d)); 
    for i in range(0,len(out),n):
        k=min(n,len(out)-i); out[i:i+k]=b[:k]; b=.992*(.5*b+.5*np.roll(b,1))
    return edge(out,.002,.05)
def bass(f,d=.34): t=T(d); return edge(np.tanh(1.6*(np.sin(2*np.pi*f*t)+.25*np.sin(4*np.pi*f*t)))*np.exp(-t*4.5),.006,.04)
def kick(): t=T(.2); return edge(np.sin(2*np.pi*(52*t+3.2*(1-np.exp(-t*30))))*np.exp(-t*17))
def hiss(d,lo,k): 
    x=rng.normal(0,1,int(SR*d)); X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(lo/np.maximum(f,1))**4); return edge(np.fft.irfft(X,len(x))*np.exp(-T(d)*k)/3,.002,.01)
def clap(): 
    x=np.zeros(int(.2*SR))
    for o in(0,.011,.022): h=hiss(.15,1100,26); i=int(o*SR); x[i:i+len(h)]+=h
    return x
CH={'C':['C4','E4','G4'],'G':['B3','D4','G4'],'Am':['C4','E4','A4'],'F':['C4','F4','A4'],'Em':['B3','E4','G4'],'Dm':['D4','F4','A4']}
RT={'C':'C3','G':'G2','Am':'A2','F':'F2','Em':'E2','Dm':'D3'}
A=['C','G','Am','F','C','G','F','G']; B=['F','G','Em','Am','Dm','G','C','C']
# eight eighth-notes per bar; '-' holds
MA="E5 G5 - G5 E5 - C5 D5|D5 - B4 D5 G5 - - -|C5 E5 - E5 A5 - G5 E5|F5 - A5 - G5 F5 E5 D5|E5 G5 - G5 C6 - G5 E5|D5 - G5 - B5 - - -|A5 G5 F5 A5 G5 - E5 -|D5 E5 F5 D5 G5 - - -"
MB="A5 - A5 C6 A5 - F5 -|B5 - B5 D6 B5 - G5 -|G5 - B5 - G5 E5 - -|A5 - C6 - A5 - - -|F5 A5 - A5 D6 - C6 A5|B5 - G5 - D5 - G5 -|C6 - G5 E5 C6 - G5 E5|C6 - - - G5 - C6 -"
def song(bpm,plan,full):
    e=60/bpm/2; bars=sum(len(p[0]) for p in plan); L=int(round(bars*8*e*SR)); mix=np.zeros((2,L))
    def put(x,t,g,pan=0):
        i=int(round(t*SR)); idx=(i+np.arange(len(x)))%L; mix[0,idx]+=x*g*(1-max(0,pan)); mix[1,idx]+=x*g*(1+min(0,pan))
    b=0
    for chords,mel,lvl in plan:
        for c,m in zip(chords,mel.split('|')):
            t0=b*8*e
            for i,n in enumerate(m.split()):
                if n!='-':
                    put(box(hz(n)),t0+i*e,.30,.12)
                    if lvl>1: put(box(hz(n)*2,.8),t0+i*e,.07,-.35)
                    if full: put(marimba(hz(n)/2),t0+i*e,.13,-.2)
            r=hz(RT[c])
            if full:
                for i,g in((0,1),(3,.6),(4,.9),(6,.7)): put(bass(r*(1.5 if i==6 else 1)),t0+i*e,.26*g)
                for i in(1,3,5,7):
                    for k,n in enumerate(CH[c]): put(uke(hz(n)),t0+i*e+k*.009,.12,.4)
                for i in(0,4): put(kick(),t0+i*e,.42)
                for i in(2,6): put(clap(),t0+i*e,.20 if lvl>1 else .12,-.1)
                for i in range(16): put(hiss(.06,6000,60),t0+i*e/2+(.012 if i%2 else 0),.055 if i%2 else .085,.3)
            else:
                for i,n in enumerate((CH[c]+[CH[c][1]])*2): put(uke(hz(n),.9),t0+i*e,.15,-.3)
                put(marimba(r*2,.9),t0,.22)
            b+=1
    for d,g in((.19,.16),(.31,.10)):                                # small room
        mix+=np.roll(mix[::-1],int(d*SR),1)*g
    return mix
def write(name,x,peak=.8,q='4'):
    x=np.atleast_2d(x); x=x/np.abs(x).max()*peak; x=np.tanh(x*1.15)/1.15 if x.shape[0]==2 else x
    p=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(x.shape[0]),'-i','-','-c:a','libvorbis','-q:a',q,f'{OUT}/{name}.ogg'],input=x.T.astype('<f4').tobytes()); assert p.returncode==0; print(name,round(x.shape[1]/SR,2),'s')
def seq(parts,d):
    o=np.zeros(int(SR*d))
    for x,t,g in parts: i=int(t*SR); k=min(len(x),len(o)-i); o[i:i+k]+=x[:k]*g
    return o
def sweep(f0,f1,d,k=5,h=.2): t=T(d); f=f0*(f1/f0)**(t/d); p=2*np.pi*np.cumsum(f)/SR; return edge((np.sin(p)+h*np.sin(2*p))*np.exp(-t*k),.004,.03)
if __name__=='__main__':
    write('run',song(132,[(A,MA,1),(A,MA,2),(B,MB,2),(A,MA,2)],True))
    write('menu',song(92,[(A,MA,1),(B,MB,1)],False),.7)
    write('collect',seq([(box(hz('E6'),.4),0,.8),(box(hz('B6'),.5),.06,.8)],.6),.6)
    write('star',seq([(box(hz(n),.7),i*.055,.7) for i,n in enumerate(['C6','E6','G6','C7','E7'])],1.1),.65)
    write('jump',sweep(260,820,.28,4),.55); write('land',seq([(kick(),0,.8),(hiss(.1,900,40),0,.3)],.25),.5)
    write('bump',seq([(sweep(420,150,.22,8,.5),0,.8),(sweep(300,480,.2,9,.3),.16,.5),(hiss(.12,1500,30),0,.3)],.45),.6)
    write('pop',seq([(hiss(.07,1800,60),0,1),(sweep(900,1700,.09,18),0,.7)],.16),.65)
    write('whoosh',edge(hiss(.3,900,3)*np.sin(np.pi*T(.3)/.3)**2),.4)
    write('count',box(hz('G5'),.5),.6); write('go',seq([(box(hz(n),.9),0,.6) for n in('C6','E6','G6')],1.),.7)
    write('cue',seq([(marimba(hz('G5'),.3),0,.8),(marimba(hz('C6'),.35),.11,.9)],.5),.55); write('ready',seq([(box(hz('G5'),.5),0,.7),(box(hz('C6'),.8),.12,.8)],.95),.6)
    f=[('C5',0),('E5',.14),('G5',.28),('C6',.42),('G5',.70),('C6',.84),('E6',.84),('G6',.84)]
    write('fanfare',seq([(box(hz(n),1.6),t,.6) for n,t in f]+[(uke(hz(n),1.4),t,.4) for n,t in f]+[(clap(),t,.35) for t in(0,.42,.84,1.12,1.40,1.68,1.82,1.96)],2.8),.75)
