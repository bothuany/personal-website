
// 2025. The sea at Istanbul. The shape is a sail.
const vec3 RO=vec3(0,-.095,8.);
const float SEA=-.222,SB=-.19;
uniform vec3 uDisc; // x, y, radius of the rising moon
uniform float uHold;
vec4 sail(vec2 q,float blur){ // rgb premultiplied, a coverage
  float lean=.10*uHold+uPtr.x*.05+.010*sin(uT*.7);
  q.x-=lean*(q.y-SEA);q.y-=.0022*sin(uT*.9);
  float s=(AY-q.y)/(AY-SB);
  vec4 r=vec4(0);
  float e=.0012+blur;
  if(s>-.02&&s<1.04){
    float w=.36*s;
    // jib
    float x0=-w,x1=-.012-.030*s+.030*sin(PI*sat(s))*s;
    float foot=1.-.020*sin(PI*sat((q.x-x0)/max(x1-x0,.001)));
    float a=smoothstep(-e,e,q.x-x0)*smoothstep(-e,e,x1-q.x)*smoothstep(-e,e,(foot-s)*.46);
    float u=sat((q.x-x0)/max(x1-x0,.001));
    // main
    float y0=.006,y1=w*(1.+.0*s);
    float b=smoothstep(-e,e,q.x-y0)*smoothstep(-e,e,y1-q.x)*smoothstep(-e,e,(.985-s)*.46);
    float v=sat((q.x-y0)/max(y1-y0,.001));
    bool jib=q.x<-.003;
    float k=jib?u:v,cov=jib?a:b;
    // cloth: belly, panels cut along the wind, creases pulled from the corners
    float belly=cos(PI*pow(k,jib?.8:.62));
    float pn=s*(jib?7.:8.)+.55*k*k+(jib?-.4*k:.2*k);
    float seam=smoothstep(.035+blur*20.,.0,abs(fract(pn)-.5));
    float pv=h21(vec2(floor(pn+.5),jib?3.:9.));
    float cr=texture(uN,vec2(atan(q.x-(jib?-.36:.36),q.y+.19)*1.7+uT*.004*(1.+3.*uHold),.13+uT*.006)).r-.5;
    float lum=.50+.20*belly*(jib?1.:-1.)+.05*(pv-.5)-.11*seam+.28*cr*smoothstep(.0,.9,s);
    lum*=.62+.55*s;
    // the moon burns through the cloth
    float dm=length(q-uDisc.xy)/uDisc.z;
    vec3 col=vec3(.66,.72,.82)*lum;
    col=mix(col,col*vec3(1.,.40,.34),.75*smoothstep(1.04,.96,dm));
    col+=vec3(1.,.045,.022)*(.42*smoothstep(1.04,.96,dm)+.20*exp(-1.6*max(dm-1.,0.)))*(1.-.45*seam);
    // battens
    if(!jib){float bt=fract(s*4.6+.15*v);col*=1.-.28*smoothstep(.022+blur*8.,.0,abs(bt-.5))*smoothstep(.45,.6,v);}
    r=vec4(col*cov,cov);
  }
  // mast, boom, hull
  float mast=smoothstep(e,-e,abs(q.x+.002)-.0022)*step(SB-.01,q.y)*smoothstep(AY+.012+e,AY+.012-e,q.y);
  float boom=smoothstep(e,-e,abs(q.y-(SB+.0005))-.0024)*step(-.004,q.x)*step(q.x,.352);
  float hx=(q.x+.01)/.285,sheer=SB-.004+.012*hx*hx;
  float bot=SEA-.02+.058*pow(abs(hx),5.);
  float hull=smoothstep(e,-e,q.y-sheer)*smoothstep(-e,e,q.y-bot)*smoothstep(1.+e*3.,1.-e*3.,abs(hx));
  float d=max(max(mast,boom),hull);
  vec3 dk=vec3(.010,.012,.016)+vec3(.10,.115,.13)*hull*smoothstep(.004,.0,abs(q.y-sheer+.004));
  r=vec4(mix(r.rgb,dk,d),max(r.a,d));
  return r;
}
vec3 sky(vec2 q){
  float h=max(q.y-RO.y,0.);
  vec3 c=mix(vec3(.105,.120,.150),vec3(.006,.008,.014),1.-exp(-h*4.2));
  float st=texture(uN,vec2(q.x*.16+uT*.0006,q.y*1.3+.2)).r;
  c+=vec3(.05,.055,.065)*smoothstep(.45,.75,st)*exp(-h*5.);
  float d=length(q-uDisc.xy)/uDisc.z;
  float band=1.-.62*smoothstep(.42,.72,texture(uN,vec2(q.x*.35+.31+uT*.0012,q.y*3.4)).r)*smoothstep(.5,-.9,(q.y-uDisc.y)/uDisc.z);
  vec3 red=vec3(.95,.030,.016);
  float haze=smoothstep(.0,.16,h);
  c=mix(c,red*(1.25*band)*(.40+.60*haze),smoothstep(1.006,.992,d));
  c+=red*.10*exp(-2.2*max(d-1.,0.))+red*.06*exp(-h*9.)*exp(-pow((q.x-uDisc.x)/.45,2.));
  return c;
}
// the far shore: one low line, a few lamps
vec3 shore(vec2 q,vec3 c){
  float h=q.y-RO.y;
  float r=.013+.020*texture(uN,vec2(q.x*.23+.12,.37)).r+.010*texture(uN,vec2(q.x*.9,.71)).r;
  c=mix(c,vec3(.030,.034,.044),smoothstep(.0015,-.0015,h-r)*.85);
  vec2 g=vec2(q.x*70.,floor(h*260.));float k=h21(vec2(floor(g.x),g.y));
  float on=step(.90,k)*step(0.,h)*step(h,r*.72);
  c+=vec3(1.,.78,.5)*on*smoothstep(.22,.0,abs(fract(g.x)-.5))*.55*(.7+.3*sin(uT*2.+k*300.));
  return c;
}
float wh(vec2 p){
  float h=texture(uN,p*vec2(.32,.55)+vec2(uT*.006,uT*.018)).r*.055;
  h+=texture(uN,p*vec2(1.1,1.9)+vec2(-uT*.021,uT*.030)).r*.017;
  h+=texture(uN,p*vec2(4.3,6.1)+vec2(uT*.05,uT*.04)).r*.0044;
  h+=texture(uN,p*vec2(13.,17.)+vec2(-uT*.10,uT*.13)).r*.0011;
  return h;
}
void main(){
  vec2 s=screen();vec3 c;
  if(s.y>RO.y){c=shore(s,sky(s));}
  else{
    vec3 rd=vec3(s,0)-RO;float t=(SEA-RO.y)/rd.y;vec3 w=RO+rd*t;
    float dist=length(w-RO);
    float e=.0025+.0011*dist;
    float h=wh(w.xz);vec2 g=vec2(wh(w.xz+vec2(e,0))-h,wh(w.xz+vec2(0,e))-h)/e*(1.+.9*uHold);
    // slopes too fine to resolve come back as sparkle
    vec2 r2=vec2(h21(gl_FragCoord.xy+fract(uT*.7)*91.),h21(gl_FragCoord.yx+fract(uT*.9)*57.))-.5;
    g+=r2*.055*smoothstep(1.,30.,dist);
    vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 d=normalize(rd);
    vec3 r=reflect(d,n);r.y=abs(r.y)+.0005;
    float fr=.03+.97*pow(1.-max(dot(-d,n),0.),5.);
    vec2 q=RO.xy+r.xy/max(-r.z,.02)*8.;
    vec3 rc=sky(q);
    if(w.z>0.){
      vec2 hq=w.xy+r.xy*(w.z/max(-r.z,.02));
      vec4 sl=sail(hq,.004);rc=rc*(1.-sl.a)+sl.rgb;
    }
    c=rc*fr*1.15*(.25+.75*smoothstep(-.62,-.30,s.y))+vec3(.0025,.004,.007);
    c=mix(c,vec3(.075,.085,.105),smoothstep(14.,260.,dist)*.7);
  }
  if(s.y>SEA-.004){
    float bl=0.;vec4 sl=sail(s,bl);
    float wl=smoothstep(SEA-.003,SEA+.002,s.y+.002*sin(s.x*60.+uT));
    c=mix(c,c*(1.-sl.a)+sl.rgb,wl);
  }
  // stern lantern
  float ld=length(s-vec2(.262,SB+.022));
  c+=vec3(1.,.12,.04)*(.00006/(ld*ld+.00001));
  o=vec4(max(c,0.),1);
}
