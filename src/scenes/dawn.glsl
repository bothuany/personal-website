
// 2026. Sunrise from the top. The shape is the shadow of the place he is standing on.
const vec3 RO=vec3(0,AY,6.);
const vec3 SUN=normalize(vec3(-.42,.30,.85));
const float M=.108,FY=-.375;
uniform float uC; // cloud time
int mat;
float ground(vec2 q){
  float r=length(q*vec2(1.,.8));
  float n=textureLod(uN,q*.55+.37,0.).a,f=textureLod(uN,q*2.3,1.).r;
  return FY-.004-.42*r*r/(r+.16)+.075*(n-.62)*smoothstep(.03,.3,r)+.018*(f-.5)*smoothstep(.02,.12,r);
}
float man(vec3 p){
  vec3 q=p;q.x=abs(q.x);
  float d=cone2(q,vec3(.075,.90,0),vec3(.085,.48,.02),.088,.062);
  d=smin(d,cone2(q,vec3(.085,.48,.02),vec3(.095,.09,-.01),.061,.046),.006);
  d=smin(d,cap(q,vec3(.095,.045,.03),vec3(.115,.035,-.12),.042),.03);
  float wv=.018*sin(p.y*9.+uT*3.)*smoothstep(1.2,.85,p.y);
  vec3 t=p-vec3(wv,0,0);
  d=smin(d,length((t-vec3(0,1.18,0))/vec3(.205,.34,.135))*.135-.135,.05); // jacket
  d=smin(d,cap(q,vec3(.0,1.42,0),vec3(.155,1.41,0),.066),.09);
  d=smin(d,cone2(q,vec3(.205,1.38,0),vec3(.265,1.12,.03),.062,.054),.05);
  d=smin(d,cone2(q,vec3(.265,1.12,.03),vec3(.185,.93,-.05),.052,.045),.04);
  d=smin(d,length((p-vec3(0,1.49,.045))/vec3(1.25,.72,1.))-.092,.06);
  return d;
}
// A British Shorthair, sitting, back to us: round head, small wide-set ears, thick tail. Metres.
const float CM=M*1.18;
vec3 catAt; // where it sits on the rock
bool onHim,onCat; // whether this pixel can meet either of them at all
float ell(vec3 p,vec3 r){float k=length(p/r);return (k-1.)*min(r.x,min(r.y,r.z))*mix(1.,k,.35);}
vec3 catSpace(vec3 w){vec3 p=(w-catAt)/CM;p.xz*=rot(.30);return p;}
vec3 catHead(vec3 p){p-=vec3(0,.328,-.066);p.xz*=rot(.42*sin(uT*.31)*smoothstep(-.2,.6,sin(uT*.17)));p.xy*=rot(.07);return p;}
float tailD(vec3 p){
  float lift=.018*(.5+.5*sin(uT*1.3));
  float d=cone2(p,vec3(.0,.050,.120),vec3(.105,.036,.135),.036,.034);
  d=smin(d,cone2(p,vec3(.105,.036,.135),vec3(.185,.034,.060),.034,.033),.02);
  return smin(d,cone2(p,vec3(.185,.034,.060),vec3(.200,.036+lift,-.035),.033,.027),.02);
}
float cat(vec3 p){
  vec3 q=vec3(abs(p.x),p.yz);
  float br=1.+.012*sin(uT*1.9);
  float d=ell(p-vec3(0,.108,.025),vec3(.128*br,.112,.122));
  d=smin(d,ell(q-vec3(.082,.078,-.020),vec3(.056,.080,.095)),.030);
  d=smin(d,cone2(p,vec3(0,.135,.005),vec3(0,.255,-.045),.110,.084),.05);
  d=min(d,cone2(q,vec3(.042,.020,-.130),vec3(.040,.190,-.090),.027,.036));
  d=smin(d,tailD(p),.012);
  vec3 h=catHead(p),k=vec3(abs(h.x),h.yz);
  float e=ell(h,vec3(.098,.080,.086));
  e=smin(e,ell(k-vec3(.048,-.024,-.018),vec3(.056,.046,.056)),.025);       // cheeks
  e=smin(e,ell(h-vec3(0,-.024,-.074),vec3(.036,.026,.026)),.022);          // muzzle
  float tw=h.x>0.?.010*sin(uT*34.)*smoothstep(.985,1.,sin(uT*.9)):0.;       // one ear flicks now and then
  vec3 a=k-vec3(.058+tw,.058,.004);a.xy*=rot(.42);a.z*=1.8;
  e=smin(e,cone2(a,vec3(0,-.012,0),vec3(0,.048,0),.043,.007)*.7,.010);
  d=smin(d,e,.036);
  // plush: short dense fur breaks the outline
  vec2 fu=vec2(p.x+p.z*.7,p.y);
  return d-.012*(textureLod(uN,fu*vec2(1.9,1.3),0.).r-.5)-.0075*(textureLod(uN,fu*vec2(7.,3.1)+.3,0.).a-.6);
}
vec3 catFur(vec3 p){
  vec3 h=catHead(p);float n=texture(uN,p.xy*2.3+p.z).r,f=texture(uN,vec2(p.x*7.+p.z*5.,p.y*3.1)+.3).a;
  float ax=abs(p.x);
  // ghost tabby: soft bands falling from the spine, rings on the tail, three lines on the crown
  float band=smoothstep(-.25,1.,sin(p.y*92.+ax*46.+(n-.5)*9.))*smoothstep(.30,.62,texture(uN,p.xy*1.3+.7).r+.10);
  band=max(band,smoothstep(.034,.0,ax+.03*(n-.5))*smoothstep(.06,.16,p.y)*.8);
  float hd=smoothstep(.265,.300,p.y);
  float crown=smoothstep(-.2,1.,cos(h.x*135.+(n-.5)*3.))*smoothstep(.062,.046,abs(h.x))*smoothstep(-.030,.030,h.y);
  band=mix(band,crown*.9,hd);
  float ta=tailD(p);
  if(ta<.006)band=smoothstep(-.1,.8,sin(atan(p.x,p.z)*13.+1.));
  vec3 c=mix(vec3(.222,.202,.178),vec3(.104,.082,.066),band*.55);
  c=mix(c,vec3(.30,.27,.235),smoothstep(.12,.02,p.y)*.35);   // paler towards the paws
  return c*(.30+1.15*f);
}
float map(vec3 w){
  float d=(w.y-ground(w.xz))*.55;mat=1;
  if(onHim&&abs(w.x)<.09){
    vec3 p=(w-vec3(0,FY-.0065,0))/M;float e=man(p)*M;if(e<d){d=e;mat=2;}
    e=head(p-vec3(0,1.665,0))*M;if(e<d){d=e;mat=3;}
    e=pack(p-vec3(0,1.20,.175))*M;if(e<d){d=e;mat=4;}
  }
  if(onCat){
    float e=length(w-catAt-vec3(.004,.027,0))-.036;
    if(e<.006){e=cat(catSpace(w))*CM*.8;if(e<d){d=e;mat=5;}}else d=min(d,e);
  }
  return d;
}
vec3 nrm(vec3 p){vec2 e=vec2(.0008,0);float d=map(p);return normalize(vec3(map(p+e.xyy),map(p+e.yxy),map(p+e.yyx))-d);}
const vec3 PEACH=vec3(1.,.52,.32),ROSE=vec3(.86,.42,.40),SLATE=vec3(.115,.165,.27);
vec3 sky(float h){ // h above the horizon
  vec3 c=mix(vec3(.30,.33,.44),vec3(.80,.47,.45),smoothstep(-.004,.060,h));  // earth's shadow, then the belt of Venus
  c=mix(c,vec3(.78,.63,.55),smoothstep(.05,.15,h));
  c=mix(c,vec3(.27,.42,.60),smoothstep(.11,.42,h));
  return mix(c,vec3(.085,.16,.31),smoothstep(.35,1.1,h));
}
const float TOP=-.62,BOT=-1.12;
float cl(vec2 q,float lod){
  q.y-=uC*.010;q.x+=uC*.004;
  float a=textureLod(uN,q*.085+.11,lod-3.6).g;
  float w=textureLod(uN,q*.045,max(lod-4.4,0.)).r;
  float b=textureLod(uN,q*.31+w*.12,lod-1.7).g;
  float d=textureLod(uN,q*1.15,lod).g;
  float h=smoothstep(.50,.90,a)*.60*smoothstep(.25,.7,w)+smoothstep(.45,.95,b)*.27+(d-.65)*.085;
  return BOT+.06+h*.62;
}
void main(){
  vec2 s=screen();float h=s.y-AY;vec3 c;
  vec3 d=vec3(s.x,h,-1.15);
  c=sky(max(h,0.));
  // high cirrus catching first light
  float ci=texture(uN,vec2(s.x*.22+s.y*.12+uT*.0008,s.y*1.05+.4)).r;
  c+=vec3(1.,.55,.42)*.20*smoothstep(.52,.86,ci)*smoothstep(.02,.25,h);
  if(h<-.0015){
    float t0=TOP/h,t1=BOT/h;float N=46.,dt=(t1-t0)/N;
    float j=h21(gl_FragCoord.xy+fract(uT)*37.);
    float tr=1.;vec3 acc=vec3(0);float far=0.;
    float px=1.6/uUnit;
    for(float i=0.;i<N;i++){
      float t=t0+dt*(i+j);vec3 P=d*t;
      float lod=log2(max(t*px*1024.*1.15*(1.+.10/-h*.35),1.));
      float H=cl(P.xz,lod);
      float dn=(H-P.y)/.055;
      if(dn>0.){
        float a=1.-exp(-min(dn,3.)*(.55+dt*6.));
        float lit=sat(.50+(H-cl(P.xz+vec2(-.16,.10)*(1.+t*.05),lod))*4.2);
        float hh=sat((P.y-BOT)/(TOP-BOT)*1.5);
        // shadow of the summit: the mountain's outline carried along the sunlight.
        // from the top it always lands on the same triangle
        float ed=abs(P.x)+SL*1.*P.y; // <0 inside
        float pen=.018+.010*t;
        float sh=smoothstep(-pen,pen,ed+.02);
        vec3 amb=mix(vec3(.050,.085,.19),vec3(.155,.20,.33),hh)*(.55+.7*lit);
        vec3 sun=mix(vec3(.80,.24,.15),vec3(1.30,.66,.40),lit)*(.10+1.05*lit)*(.30+.75*hh);
        vec3 col=amb+sun*mix(.03,1.,sh);
        far=1.-exp(-t*.030);
        col=mix(col,mix(vec3(.30,.33,.45),vec3(.74,.47,.46),mix(.18,1.,sh)),far*.92);
        acc+=tr*a*col;tr*=1.-a;if(tr<.02)break;
      }
    }
    vec3 deep=mix(vec3(.13,.18,.30),sky(0.),exp(h*24.));
    c=mix(acc+tr*deep,sky(0.),smoothstep(-.014,-.0015,h));
    // the glory: rings of colour round the shadow of your own eye
    float r=length(vec2(s.x,h+.012));
    vec3 ring=.5+.5*cos(6.283*(r*15.-vec3(.0,.10,.22)));
    c+=ring*vec3(.9,.8,.9)*.075*smoothstep(.0,.03,r)*exp(-r*r*130.)*smoothstep(.0,-.02,h);
  }
  // the summit and him
  if(s.y<FY+.24){
    catAt=vec3(.047,0,.004);catAt.y=ground(catAt.xz)-.0015;
    onHim=abs(s.x)<.046;onCat=length(s-catAt.xy-vec2(.004,.027))<.043;
    vec3 rd=normalize(vec3(s,0)-RO);
    float t=(1.35-RO.z)/rd.z;bool hit=false;
    for(int i=0;i<110;i++){float e=map(RO+rd*t);if(e<.0005){hit=true;break;}t+=e*.85;if(RO.z+rd.z*t<-.7)break;}
    if(hit){
      vec3 P=RO+rd*t;vec3 n=nrm(P);map(P);int m=mat;
      onHim=onCat=length(P.xz)<.22; // their shadows reach further than they do
      float sh=1.,k=.006;
      for(int i=0;i<18;i++){float e=map(P+n*.003+SUN*k);sh=min(sh,10.*e/k);k+=clamp(e,.006,.04);if(k>.4||sh<.01)break;}
      sh=sat(sh);
      vec3 al;
      if(m==1){
        float sn=smoothstep(.42,.60,texture(uN,P.xz*1.7+.2).r+.45*(n.y-.75)-.1);
        float rk=texture(uN,P.xz*5.+P.y*3.).a;
        float low=length(P.xz);sn*=smoothstep(1.0,.25,low+.25*(rk-.5));
        al=mix(vec3(.026,.025,.032)*(.4+rk),vec3(.60,.62,.70),sn)*mix(1.,.30,smoothstep(.15,.75,low));
      }else al=m==2?vec3(.030,.034,.044):m==3?vec3(.014,.011,.010):m==4?vec3(.70,.030,.018):catFur(catSpace(P));
      float ndl=max(dot(n,SUN),0.);
      c=al*(vec3(1.55,.86,.55)*1.5*ndl*sh+vec3(.16,.23,.38)*(.55+.45*n.y));
      float fr=1.-max(dot(n,-rd),0.);
      c+=(m==1?0.:1.)*vec3(.9,.5,.4)*.10*pow(fr,3.);
      if(m==5)c+=al*vec3(1.2,.85,.70)*1.6*fr*fr; // light caught in the tips of the fur
    }
  }
  o=vec4(max(c,0.),1);
}
