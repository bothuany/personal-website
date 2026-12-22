
// 2024. Hundreds of shops on one hill. The shape is the town.
uniform float uTurn,uLit,uHold;
const vec3 RO=vec3(0,.44,6.);
const float DY=.0335,TOPY=AY-.030,LV=13.,TAU=6.2831853;
const vec3 MOON=normalize(vec3(-.62,.62,.48));
vec4 cell; // lx, ly, id, level of the nearest house
float house(vec3 p,float r,float th,float k,out vec4 ce){
  float yb=TOPY-(k+1.)*DY,R=max(SL*(AY-yb)-.026,.006);
  float d=max(r-R-.013,p.y-yb);           // the terrace itself
  float n=max(floor(TAU*R/.0385),3.),a=th*n+k*.37,id=floor(a);
  id-=n*floor(id/n);
  float r1=h21(vec2(id,k)),r2=h21(vec2(id+31.,k*3.+1.));
  vec3 q=vec3((fract(a)-.5)*TAU*r/n+.004*(r2-.5),p.y-yb,r-R+.003);
  ce=vec4(q.x,q.y,id,k);
  float w=.0118+.0040*r1,h=.0150+.0110*r2,dp=.0125;
  if(r1>.62){float t=q.x;q.x=q.z;q.z=t;w=.0125;dp=.0150;}
  float b=max(max(abs(q.x)-w,abs(q.z)-dp),q.y-h);
  float rf=max(max((abs(q.x)*.80+(q.y-h-w*1.02)*.92)*.80,h-.0022-q.y),abs(q.z)-dp-.0026);
  return min(d,min(b,rf));
}
float map(vec3 p){
  float r=length(p.xz),th=atan(p.x,p.z)/TAU+uTurn;
  float k=floor((TOPY-p.y)/DY);vec4 a,b;
  float d1,d2;
  float k0=clamp(k,0.,LV-1.),k1=clamp(k+1.,0.,LV-1.);
  d1=house(p,r,th,k0,a);d2=house(p,r,th,k1,b);
  cell=d1<d2?a:b;
  float t=max(max(r-.012,abs(p.y-(TOPY-.004))-.020),(r*.9+(p.y-AY+.002)*.55)*.8); // the shrine on top
  if(t<min(d1,d2))cell=vec4(0,-1,0,-1);
  return min(t,min(d1,d2));
}
vec3 nrm(vec3 p){vec2 e=vec2(.0005,0);float d=map(p);return normalize(vec3(map(p+e.xyy),map(p+e.yxy),map(p+e.yyx))-d);}
void main(){
  vec2 s=screen();vec3 rd=normalize(vec3(s,0)-RO);
  vec3 fogc=vec3(.026,.033,.049),c;
  float hz=s.y-BY;
  // night, with the glow of the town caught in the low cloud
  float cl=texture(uN,vec2(s.x*.22-uT*.0012,s.y*.7)).r;
  vec3 back=mix(fogc*1.35,vec3(.010,.013,.022),smoothstep(-.1,.75,s.y))*(.6+.8*smoothstep(.25,.8,cl));
  back+=vec3(.105,.052,.019)*uLit*exp(-3.4*length((s-vec2(0,.0))*vec2(.75,1.)))*(.5+cl);
  c=back;
  float tg=(BY-RO.y)/rd.y;if(tg<0.)tg=1e3;
  float zfar=(-RO.z-.5)/rd.z;
  float t=(-RO.z+.42)/rd.z;bool hit=false;
  if(abs(s.x)<SL*(AY-s.y)+.035&&s.y>BY-.09&&s.y<AY+.02){
    for(int i=0;i<96;i++){float h=map(RO+rd*t);if(h<.00035){hit=true;break;}t+=h*.72;if(t>zfar)break;}
  }
  if(hit&&t<tg-.002){
    vec3 P=RO+rd*t,n=nrm(P);map(P);vec4 ce=cell;
    float sh=1.,k=.004;
    for(int i=0;i<16;i++){float h=map(P+n*.0012+MOON*k);sh=min(sh,14.*h/k);k+=clamp(h,.003,.02);if(k>.16||sh<.02)break;}
    sh=sat(sh);
    float snow=smoothstep(.30,.55,n.y);
    vec3 al=mix(vec3(.050,.040,.036)*(.6+.8*h21(ce.zw)),vec3(.80,.84,.92),snow);
    c=al*(vec3(.60,.72,.98)*.62*max(dot(n,MOON),0.)*sh+vec3(.050,.066,.105)*(.55+.45*n.y));
    float r=h21(ce.zw+17.);
    float near=exp(-pow(distance(P.xy,uPtr)/.085,2.));
    float on=smoothstep(.0,.10,uLit*1.12+near*.9+uHold-r);
    vec3 glow=mix(vec3(1.,.55,.20),vec3(1.,.74,.42),h21(ce.zw+5.));
    if(ce.w>=0.&&n.y<.3){
      // shopfront: one wide pane, one small window under the gable
      vec2 w=ce.xy;
      float pane=step(abs(w.x),.0078)*step(.0025,w.y)*step(w.y,.0108);
      pane*=1.-.75*step(.42,abs(fract(w.x*260.)-.5)*1.0);
      float top=step(abs(w.x),.0022)*step(.0150,w.y)*step(w.y,.0190)*step(.5,h21(ce.zw+9.));
      float e=max(pane,top);
      c+=glow*e*on*(1.5+1.6*h21(ce.zw+3.))*(.93+.07*sin(uT*3.+r*90.));
      c+=glow*.050*on*(1.-e);
    }
    if(ce.w<0.)c+=vec3(1.,.06,.025)*1.1*step(n.y,.3);
    // light lying on the snow of the terrace below
    c+=glow*al*on*snow*.42*smoothstep(.012,.0,ce.y)*step(0.,ce.w);
    c+=vec3(.9,.45,.17)*al*.10*uLit*(1.-snow*.4);
    c=mix(c,fogc*1.4,.06+.30*smoothstep(.06,-.20,P.y)*(.4+cl));
  }else if(tg<900.&&s.y<.1){
    vec3 P=RO+rd*tg;float r=length(P.xz);
    float n=texture(uN,P.xz*.55).r,d=texture(uN,P.xz*2.7).r;
    vec3 al=vec3(.72,.77,.86)*(.72+.45*(n-.5)+.22*(d-.5));
    float path=smoothstep(.055,.032,abs(P.x+.02*sin(P.z*2.)))*smoothstep(.30,.45,P.z);
    al*=1.-.38*path*(.6+.6*d);
    vec3 l=vec3(.60,.72,.98)*.105+vec3(.02,.026,.04);
    l+=vec3(1.,.52,.19)*uLit*.36*exp(-3.4*max(r-.34,0.));
    for(int i=0;i<5;i++)for(int j=-1;j<2;j+=2){
      float z=.56+float(i)*.36;vec2 L=vec2(float(j)*.066-.02*sin(z*2.),z);
      float dd=dot(P.xz-L,P.xz-L);l+=vec3(1.,.50,.19)*.0021/(dd+.0024)*smoothstep(float(i)*.08,float(i)*.08+.1,uLit+uHold);
    }
    c=mix(c,al*l*.62,smoothstep(.07,-.16,s.y)*smoothstep(7.,1.5,r));
  }
  // lanterns along the path in
  for(int i=0;i<5;i++)for(int j=-1;j<2;j+=2){
    float z=.56+float(i)*.36;vec3 L=vec3(float(j)*.066-.02*sin(z*2.),BY,z);
    float k=RO.z/(RO.z-z);vec2 q=(s-RO.xy-(L.xy-RO.xy)*k)/k;
    float px=1.5/uUnit,on=smoothstep(float(i)*.08,float(i)*.08+.1,uLit+uHold);
    float post=smoothstep(px,-px,abs(q.x)-.0012)*step(0.,q.y)*step(q.y,.024);
    c=mix(c,vec3(.008),post);
    vec2 b=abs(q-vec2(0,.028))-vec2(.0042,.0058);
    float bx=smoothstep(px,-px,max(b.x,b.y));
    c=mix(c,mix(vec3(.03),vec3(2.6,1.35,.52),on),bx);
    float d=length(q-vec2(0,.028));c+=vec3(1.,.5,.18)*.000055/(d*d+.00035)*on;
  }
  // the lantern on the summit
  {float d=length(s-vec2(0,AY-.028));c+=vec3(1.,.07,.03)*(.00010/(d*d+.00022));}
  // drifting mist at the foot
  float m=texture(uN,vec2(s.x*.42+uT*.004,s.y*1.9+uT*.001)).r;
  c=mix(c,fogc*1.9+vec3(.10,.055,.022)*uLit,smoothstep(.38,.85,m)*exp(-pow((s.y-BY-.012)/.060,2.))*.62);
  // snowfall
  for(int i=0;i<5;i++){
    float f=float(i),z=7.+6.*f;vec2 q=s*z+vec2(uT*(.12+.05*f)+sin(uT*.3+f)*.4+uPtr.x*(1.6-.2*f),uT*(1.1-.08*f)+f*3.7);
    vec2 id=floor(q);float r=h21(id+f*19.);
    vec2 o2=.5+.33*vec2(sin(r*60.+uT*.6),cos(r*37.));
    c+=vec3(.62,.70,.86)*smoothstep(.050+.030*r,.0,length(fract(q)-o2))*step(.55,r)*(.20-.024*f);
  }
  o=vec4(max(c,0.),1);
}
