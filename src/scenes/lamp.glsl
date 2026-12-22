
// 2020. One lamp. The shape is its light.
const vec3 RO=vec3(0,.85,6.);
const float M=.134; // one metre in scene units
uniform float uSwing,uOn,uPull;
vec3 L; // lamp position
int mat;
// He sits with his back to us, as he will stand at the end. Metres, floor at 0, camera towards +z.
float jacket(vec3 p){
  p.x-=.022*smoothstep(.5,1.2,p.y);
  vec3 q=vec3(abs(p.x),p.yz);
  float w=mix(.168,.196,smoothstep(.50,1.0,p.y));
  float d=box(p-vec3(0,.745,-.015),vec3(w,.290,.112),.095);
  d=smin(d,cap(q,vec3(0,1.062,-.01),vec3(.150,1.030,-.01),.060),.06);
  d=smin(d,cone2(q,vec3(.192,1.005,-.01),vec3(.262,.765,-.07),.056,.046),.030);
  d=smin(d,cone2(q,vec3(.268,.770,-.07),vec3(.130,.785,-.39),.050,.036),.015);
  d=min(d,cone2(p,vec3(0,1.075,-.01),vec3(.004,1.112,-.02),.082,.070));      // collar
  float fold=sin(p.y*44.+abs(p.x)*30.+sin(p.x*23.)*1.6);
  return d+.0032*fold*smoothstep(.30,.0,abs(p.y-.66));
}
float legs(vec3 p){
  vec3 q=vec3(abs(p.x),p.yz);
  float d=cone2(q,vec3(.095,.535,-.02),vec3(.135,.540,-.43),.082,.064);
  d=min(d,cone2(q,vec3(.135,.540,-.43),vec3(.120,.085,-.27),.058,.043));
  return min(d,cap(q,vec3(.120,.042,-.20),vec3(.130,.038,-.38),.040));
}
float map(vec3 w){
  vec3 p=(w-vec3(0,BY,0))/M,q;
  float d=jacket(p),e=legs(p);mat=1;
  if(e<d){d=e;mat=7;}
  q=p-vec3(.024,1.262,-.035);q.xy*=rot(-.05);
  e=head(q);if(e<d){d=e;mat=3;}
  // chair: seat, four legs, one rail across his back
  e=box(p-vec3(0,.432,.02),vec3(.205,.014,.195),.009);
  q=vec3(abs(p.x)-.183,p.yz);
  e=min(e,min(cap(q,vec3(0,0,.20),vec3(0,.43,.195),.012),cap(q,vec3(0,0,-.16),vec3(0,.43,-.155),.012)));
  e=min(e,cap(q,vec3(0,.43,.195),vec3(-.006,.88,.235),.011));
  e=min(e,box(p-vec3(0,.855,.232),vec3(.180,.034,.008),.007));
  if(e<d){d=e;mat=8;}
  // desk, books
  e=box(p-vec3(0,.725,-.68),vec3(.80,.014,.36),.006);
  q=vec3(abs(p.x)-.76,p.y,abs(p.z+.68)-.32);
  e=min(e,cap(q,vec3(0),vec3(0,.72,0),.014));
  e=min(e,box(p-vec3(.60,.762,-.60),vec3(.12,.022,.09),.004));
  e=min(e,box(p-vec3(.585,.803,-.60),vec3(.105,.017,.08),.004));
  e=min(e,max(length(p.xz-vec2(-.55,-.55))-.037,abs(p.y-.787)-.048));
  if(e<d){d=e;mat=4;}
  // screen
  e=box(p-vec3(0,1.105,-.84),vec3(.350,.205,.010),.006);
  e=min(e,box(p-vec3(0,.83,-.86),vec3(.028,.10,.010),.004));
  if(e<d){d=e;mat=5;}
  // the pack he will carry to the top
  q=(p-vec3(.50,.178,-.02))/.86;q.xy*=rot(.12);q.xz*=rot(.35);
  e=pack(q)*.86;if(e<d){d=e;mat=6;}
  return d*M;
}
vec3 nrm(vec3 p){vec2 e=vec2(.0006,0);float d=map(p);return normalize(vec3(map(p+e.xyy),map(p+e.yxy),map(p+e.yyx))-d+vec3(0,1e-6,0));}
float shadow(vec3 p,vec3 l,int n){
  vec3 d=l-p;float m=length(d),t=.006,s=1.;d/=m;
  bool clear=false;
  for(int i=0;i<n;i++){vec3 q=p+d*t;if(q.y>BY+.2){clear=true;break;}float h=map(q);if(h<.0003)return 0.;s=min(s,h/(.026*t+.0004));t+=clamp(h*.75,.0009,.04);}
  if(!clear&&n>20)return 0.; // still hugging a surface when the steps ran out
  s=sat(s);return s*s*(3.-2.*s);
}
// brightness of the lamp's cone at a point, before falloff
float beam(vec3 p,vec3 ax,float soft){
  vec3 d=p-L;float h=dot(d,ax),r=length(d-ax*h);
  return h<=0.?0.:smoothstep(SL*(1.+soft),SL*(1.-soft),r/h);
}
void main(){
  vec2 s=screen();
  vec3 rd=normalize(vec3(s,0)-RO);
  vec3 piv=vec3(0,1.5,0);
  L=vec3(0,AY,0)-piv;L.xy*=rot(uSwing);L+=piv;
  vec3 ax=normalize(L-piv);
  float flick=uOn;
  vec3 c=vec3(0);
  float tf=(BY-RO.y)/rd.y;if(tf<0.)tf=60.;
  float tHit=tf;int m=0;
  // the figure: march only a thin slab around it
  float ta=(-RO.z+.06)/rd.z,tb=(-RO.z-.16)/rd.z;
  if(s.y<BY+.24&&s.y>BY-.06&&abs(s.x)<.2){
    float t=ta,h=1.;
    for(int i=0;i<80;i++){h=map(RO+rd*t);if(h<.0004){if(t<tf){tHit=t;m=mat;}break;}t+=h*.9;if(t>tb+.1)break;}
    if(m==0&&h<.004&&t<tf){tHit=t;m=mat;} // out of steps in a tight corner: still a hit
  }
  vec3 P=RO+rd*tHit;
  vec3 warm=vec3(1.,.93,.82);
  vec3 tl=L-P;float dl=length(tl);tl/=dl;
  float e=beam(P,ax,.05)*.42/(dl*dl+.02)*flick;
  if(m>0){
    vec3 n=nrm(P);map(P);m=mat;
    vec3 l=(P-vec3(0,BY,0))/M;
    float weave=texture(uN,l.xy*1.9).r*.6+texture(uN,l.xy*7.).r*.4;
    vec3 al=m==1?vec3(.021,.023,.030)*(.35+1.3*weave):m==7?vec3(.020,.022,.030):m==3?vec3(.016,.013,.012)
      :m==4?vec3(.20):m==5?vec3(.012):m==8?vec3(.050,.042,.036):vec3(.62,.020,.012);
    float sh=shadow(P+n*.002,L,52);
    c=al*warm*e*sh*max(dot(n,tl),0.);
    // bounce from the lit floor
    c+=al*warm*.10*flick*sat(.6-.4*n.y)*smoothstep(.36,.0,abs(P.x));
    // the screen: he is a shape against it, with a thin cold edge
    vec3 cold=vec3(.72,.86,1.);
    if(m==5&&n.z>.5&&l.y>.90){
      vec2 u=l.xy-vec2(0,1.105);float row=floor(u.y*46.);
      float len=.10+.42*h21(vec2(row,3.)),ind=-.30+.05*floor(4.*h21(vec2(row,8.)));
      float ln=step(.35,fract(u.y*46.))*step(ind,u.x)*step(u.x,ind+len)*step(.18,h21(vec2(row,5.)));
      float inside=step(abs(u.x),.338)*step(abs(u.y),.193);
      c=cold*inside*(.62-.30*ln);
    }else{
      float edge=pow(1.-max(dot(n,-rd),0.),3.5);
      float dy=(l.y-1.12)*3.4;
      c+=cold*edge*(m==1||m==3?.17:.03)*exp(-dy*dy)*step(l.z,.16);
      vec3 sp=vec3(0,1.105,-.80)-l;float sd=dot(sp,sp);
      c+=al*cold*.34*max(dot(n,normalize(sp)),0.)/(sd+.12)*step(l.z,-.18);
    }
  }else if(tf<60.){
    vec2 q=P.xz;
    // the floor: boards you only find where the light is
    float g=texture(uN,vec2(q.x*.9,q.y*6.)).r;
    float bd=abs(fract(q.y*7.)-.5);float al=.20+.16*(g-.5)*2.;
    al*=mix(1.,.45,smoothstep(.485,.498,bd));
    float sh=e>.001?shadow(vec3(P.x,BY+.0005,P.z),L,56):1.;
    c=al*warm*e*sh*max(tl.y,0.);
    c+=al*warm*.006*flick/(1.+18.*dot(q,q));
    c*=smoothstep(14.,1.,length(q));
  }
  // light in the air
  float j=h21(gl_FragCoord.xy+fract(uT)*61.);
  float zr=max(SL*1.08*(AY-s.y)+.012+.5*abs(uSwing),0.);
  float a=(-RO.z+zr)/rd.z,b=min(tHit,(-RO.z-zr)/rd.z);
  if(b>a&&zr>.012){
    float dt=(b-a)/22.;vec3 v=vec3(0);
    for(int i=0;i<22;i++){
      vec3 q=RO+rd*(a+dt*(float(i)+j));float w=beam(q,ax,.035);if(w<=0.)continue;
      float d=distance(q,L);
      float n=texture(uN,q.xy*.55+vec2(q.z*.3+uT*.006,-uT*.010)).r;
      n=.45+1.1*smoothstep(.25,.8,n);
      float sh=q.y<BY+.19?shadow(q,L,7):1.;
      v+=w*n*sh/(d*d*5.+.05);
    }
    c+=warm*v*dt*(m>0?.075:.17)*flick; // less haze in front of him, so he stays a silhouette
  }
  // dust, drifting up through the beam
  for(int i=0;i<3;i++){
    float f=float(i),z=26.+14.*f;vec2 q=s*z+vec2(sin(uT*.11+f*2.)*1.5,-uT*(.10+.05*f)+f*7.3);
    vec2 id=floor(q);float r=h21(id+f*31.);
    vec2 o2=.5+.36*vec2(sin(r*40.+uT*.4),cos(r*70.+uT*.3));
    float k=smoothstep(.055,.0,length(fract(q)-o2))*step(.72,r);
    vec3 dp=vec3(s,0);float d=distance(dp,L);k*=step(BY-.06,s.y);
    c+=warm*k*beam(dp,ax,.05)*.16/(d*d*4.+.08)*flick*(.5+.5*sin(uT*(.5+r)+r*50.));
  }
  // cord, shade, bulb
  vec2 lp=s-L.xy;lp*=rot(-uSwing);
  float cord=smoothstep(.0016,.0006,abs(lp.x))*step(.03,lp.y);
  c=mix(c,vec3(.030)*(.3+flick),cord);
  float sw=mix(.042,.009,smoothstep(.004,.034,lp.y));
  float shade=smoothstep(.0012,-.0004,abs(lp.x)-sw)*step(.003,lp.y)*step(lp.y,.036);
  float hi=smoothstep(.6,.0,abs(lp.x/sw+.45));
  c=mix(c,vec3(.020+.05*hi)*(.25+.75*flick),shade);
  float mouth=smoothstep(1.,.8,length(vec2(lp.x/.042,(lp.y-.003)/.0075)));
  c=mix(c,warm*5.*flick+.004,mouth);
  // the pull cord; its red bead is the first thing you can see
  vec2 bp=lp-vec2(.026,-.070-uPull);
  c=mix(c,vec3(.05)+warm*.25*flick,smoothstep(.0011,.0004,abs(bp.x))*step(0.,bp.y)*step(lp.y,.004));
  float bd2=length(bp/vec2(1.,1.35)),ba=smoothstep(.0062,.0050,bd2);
  c=mix(c,vec3(.75,.035,.020)*(.75+.8*flick)*(1.-.45*smoothstep(-.004,.006,-bp.y)),ba);
  c+=vec3(1.,.06,.03)*.000010/(bd2*bd2+.00005)*(1.-.8*flick);
  o=vec4(max(c,0.),1);
}
