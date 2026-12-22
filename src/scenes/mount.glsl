
// 2026. The mountain itself, rebuilt from the foot up while people stand on it.
uniform float uTurn,uNew;
const vec3 RO=vec3(0,.02,6.);
const vec3 KEY=normalize(vec3(-.86,.40,.36));
float cutY(){return mix(-.30,.31,uNew);}
float height(vec2 q,out float gully){
  float r=length(q),y=AY-r/SL,th=atan(q.x,q.y)/6.2831853+uTurn;
  float w=textureLod(uN,vec2(th*2.,r*.55+.1),1.).r-.5;
  float w2=textureLod(uN,vec2(th*5.,r*1.6+.3),1.).r-.5;
  float e=0.,a=.56,n=8.;
  for(int i=0;i<4;i++){
    float f=abs(fract(th*n+w*(1.4+.5*float(i))+w2*.55+float(i)*.31)-.5)*2.;
    e+=a*f*smoothstep(.0,.05+.03*float(i),r);a*=.42;n=n*2.+3.;
  }
  gully=e;
  float old=smoothstep(-.003,.003,y-cutY());
  float amp=.150*smoothstep(.0,.26,r)*(.55+.9*r);
  float rk=(textureLod(uN,vec2(th*9.,r*3.1),.5).a-.6)*.026*smoothstep(.0,.12,r);
  return y+((.50-e)*amp+rk)*old-.012*smoothstep(.02,.0,r)*old;
}
float map(vec3 p){float g;return (p.y-height(p.xz,g))*.50;}
vec3 nrm(vec3 p){vec2 e=vec2(.0010,0);float d=map(p);return normalize(vec3(map(p+e.xyy),map(p+e.yxy)*1.,map(p+e.yyx))-d);}
void main(){
  vec2 s=screen();vec3 rd=normalize(vec3(s,0)-RO);
  // the last hour of the night
  float h=s.y+.20;
  vec3 c=mix(vec3(.150,.068,.060),vec3(.026,.033,.062),smoothstep(-.03,.25,h));
  c=mix(c,vec3(.005,.008,.020),smoothstep(.10,.85,h));
  float cl=texture(uN,vec2(s.x*.20+uT*.0008,s.y*1.15+.3)).r;
  c+=vec3(.060,.024,.021)*smoothstep(.5,.85,cl)*exp(-h*5.);
  vec2 sg=s*95.;vec2 id=floor(sg);float sr=h21(id);
  c+=vec3(.75,.85,1.)*smoothstep(.13,.0,length(fract(sg)-.5-.3*(vec2(sr,h21(id+3.))-.5)))*step(.955,sr)*smoothstep(.10,.5,s.y)*(.5+.5*sin(uT*(1.+sr*2.)+sr*90.));
  if(s.y<AY+.02&&abs(s.x)<SL*(AY-s.y)+.09){
    float t=(-RO.z+max(SL*(AY-s.y),0.)+.10)/rd.z,te=(-RO.z-.15)/rd.z;bool hit=false;
    for(int i=0;i<100;i++){float d=map(RO+rd*t);if(d<.0004){hit=true;break;}t+=max(d*.9,.0006);if(t>te)break;}
    if(hit){
      vec3 P=RO+rd*t,n=nrm(P);float g;height(P.xz,g);
      float yc=cutY(),lvl=AY-length(P.xz)/SL,neu=smoothstep(.002,-.002,lvl-yc);
      float sh=1.,k=.012;
      for(int i=0;i<16;i++){vec3 q=P+n*.003+KEY*k;float d=q.y-height(q.xz,g);sh=min(sh,.5+7.*d/k);k+=clamp(d*.6,.008,.03);if(k>.34||sh<.02)break;}
      height(P.xz,g);sh=sat(sh);
      float th=atan(P.x,P.z)/6.2831853+uTurn;
      float nn=texture(uN,vec2(P.x*1.3+P.z,P.y*2.)).r,fine=textureLod(uN,vec2(th*22.,P.y*7.),0.).r;
      float snow=smoothstep(-.10,.12,P.y+(nn-.5)*.24-(g-.45)*.20+(n.y-.5)*.16);
      vec3 old=mix(vec3(.050,.047,.052)*(.45+1.2*fine),vec3(.80,.84,.92),snow);
      // the new face: paper white, drawn with level lines
      float ly=P.y/.0145,lw=.030+.8/uUnit/.0145;
      float ln=smoothstep(lw,lw*.4,abs(fract(ly)-.5));
      vec3 fresh=vec3(.86,.86,.87)*(1.-.42*ln);
      vec3 al=mix(old,fresh,neu);
      float nl=max(dot(n,KEY),0.);
      vec3 col=al*(vec3(1.,.95,.92)*1.45*nl*sh+vec3(.085,.115,.20)*(.5+.5*n.y)+vec3(.30,.13,.10)*.35*max(dot(n,normalize(vec3(.8,-.1,-.2))),0.));
      // people on the slope: the same lights before and after
      vec2 gp=vec2(th*330.*max(length(P.xz)/.3,.12),P.y*150.);
      vec2 gi=vec2(floor(th*150.),floor(P.y*170.));float hr=h21(gi);
      float zz=abs(abs(fract(P.y*7.5)*2.-1.)-abs(fract(th*5.)*2.-1.));
      float dn=step(1.-(.055+.60*smoothstep(.16,.0,zz)*step(P.y,.20)),hr);
      vec2 gf=vec2(fract(th*150.)-.5,(fract(P.y*170.)-.5));gf.x*=length(P.xz)*6.283*170./150.;
      col*=1.-.8*dn*neu*smoothstep(.42,.2,length(gf));
      col+=mix(vec3(1.,.68,.34),vec3(1.,.40,.12)*.6,neu)*dn*smoothstep(.34,.10,length(gf))*(1.0+.5*sin(uT*2.+hr*70.));
      // the cut
      float sd=abs(lvl-yc);
      col+=vec3(1.,.06,.028)*(1.9*smoothstep(.0028,.0008,sd)+.16*exp(-sd*42.))*smoothstep(.0,.04,uNew)*smoothstep(1.,.94,uNew);
      c=col;
    }
  }
  // mist: the mountain has no visible foot
  float m1=texture(uN,vec2(s.x*.30+uT*.0032,s.y*1.5)).r,m2=texture(uN,vec2(s.x*.62-uT*.0045,s.y*3.1+.4)).r;
  float fog=smoothstep(-.115,-.285,s.y+(m1-.5)*.20+(m2-.5)*.07);
  vec3 fc=mix(vec3(.030,.036,.060),vec3(.120,.070,.074),smoothstep(-.42,-.18,s.y+(m1-.5)*.2));
  fc*=mix(1.,.35,smoothstep(-.34,-.85,s.y));
  c=mix(c,fc*(.62+.8*m2),fog);
  float band=smoothstep(.55,.80,m1)*exp(-pow((s.y+.065)/.035,2.))*.40;
  c=mix(c,vec3(.095,.078,.098),band);
  o=vec4(max(c,0.),1);
}
