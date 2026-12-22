
// 2023. The light falls forward. The shape is a road at night.
uniform float uDist,uHold;
const float F=1.15;
// the camera hangs one unit above the road, so a road 2*SL wide always lands on the shape
void main(){
  vec2 s=screen();vec2 q=s-vec2(0,AY);
  float shift=uPtr.x*.16;
  vec3 warm=vec3(1.,.93,.80),c;
  // sky: snow light above an unseen city
  float up=max(q.y,0.);
  vec3 sky=mix(vec3(.105,.110,.125),vec3(.007,.009,.014),1.-exp(-up*6.5));
  sky+=vec3(.26,.20,.145)*exp(-up*17.)*exp(-q.x*q.x*9.);
  float cl=texture(uN,vec2(s.x*.18+uT*.001,s.y*.55)).r;
  sky*=.72+.62*smoothstep(.3,.75,cl);
  // a ridge far away, still the same outline
  float rg=.020+.034*texture(uN,vec2(s.x*.17+.55,.21)).r+.010*texture(uN,vec2(s.x*.8,.6)).r;
  sky=mix(sky,vec3(.030,.033,.041),smoothstep(.0016,-.0016,q.y-rg)*.8);
  c=sky;
  if(q.y<0.){
    float t=-1./q.y,Z=F*t,X=q.x*t+shift,z=Z+uDist;
    float lod=log2(max(t*t/uUnit*1024.*.35,1.));
    float ax=abs(X);
    float n1=textureLod(uN,vec2(X*.31,z*.10),max(lod-3.,0.)).r;
    float gr=textureLod(uN,vec2(X*2.6,z*1.5),max(lod+1.2,0.)).r;
    // headlights: two overlapping throws
    float hl=exp(-pow((X-.32)/(.42+Z*.17),2.))+exp(-pow((X+.32)/(.42+Z*.17),2.));
    hl*=1.25/(1.+Z*Z*.013)*smoothstep(1.3,5.2,Z)*(1.+.7*uHold);
    // asphalt with wet wheel tracks
    float tr=exp(-pow((abs(ax-.375)-.17)/.055,2.));
    vec3 al=vec3(.060,.062,.068)*(.55+.9*gr)*(1.-.45*tr);
    // spindrift snaking across
    float sp=textureLod(uN,vec2(X*.42+uT*.16+n1*.35,z*.055+uT*.05),max(lod-4.,0.)).r;
    float dr=smoothstep(.56,.80,sp)*.55+smoothstep(.36,.72,n1)*.10;
    // paint
    float px=t/uUnit*1.4;
    float dash=smoothstep(px,-px,ax-.017)*smoothstep(.02,.0,abs(fract(z/2.4)-.5)-.21);
    float line=smoothstep(px,-px,abs(ax-.665)-.011);
    float wear=smoothstep(.22,.5,gr+.12);
    al=mix(al,vec3(.72),max(dash,line)*(.45+.55*wear));
    al=mix(al,vec3(.60,.62,.66),dr);
    // the banks
    float edge=.75+.030*(textureLod(uN,vec2(z*.21,step(0.,X)*.5+.1),max(lod-3.,0.)).r-.5);
    float bk=smoothstep(edge-px*.5-.006,edge+px*.5+.006,ax);
    float lump=textureLod(uN,vec2(X*.8,z*.42),max(lod-1.5,0.)).r;
    float face=smoothstep(.0,.30,ax-edge)*smoothstep(.75,.10,ax-edge);
    vec3 snow=vec3(.80,.83,.88)*(.30+.95*face+(lump-.5)*1.5);
    al=mix(al,max(snow,0.),bk);
    c=al*warm*hl*.95;
    c+=al*vec3(.055,.065,.085)*(1.-.4*bk)*1.3;
    // tail lights ahead, smeared down the wet road
    float tz=30.+3.*sin(uT*.23)+22.*uHold;
    float wet=(1.-bk)*(1.-dr);
    for(int i=-1;i<2;i+=2){
      float dx=q.x-(float(i)*.20-shift)/(tz/F);
      c+=vec3(1.,.035,.020)*wet*.16*exp(-pow(dx/.0075,2.))*exp(q.y*7.)*(.35+gr);
    }
    c=mix(c,vec3(.115,.108,.105),1.-exp(-Z*.0125));
  }
  // wires, sagging from pole to pole on the right
  float hx=q.x;
  if(hx>.02){
    for(int i=0;i<3;i++){
      float X=1.72+.13*float(i),t=(X-shift)/hx,Z=t*F;
      float f=fract((Z+uDist)/7.);
      float Y=1.32-.42*f*(1.-f)*1.4;
      float w=.0011+.004/t;
      c=mix(c,vec3(.012,.013,.016),smoothstep(w,w*.35,abs(q.y-Y/t))*smoothstep(60.,20.,Z)*step(.9,Z));
    }
  }
  // roadside: far to near
  float o0=fract(uDist/3.5)*3.5,o1=fract(uDist/7.)*7.;
  for(int i=12;i>=0;i--){
    float Z=float(i)*3.5-o0+1.2;if(Z<1.)continue;float t=Z/F,k=1.4/uUnit;
    float li=1.35/(1.+Z*Z*.010)*(1.+.6*uHold),near=smoothstep(1.7,3.4,Z);
    for(int j=-1;j<2;j+=2){
      vec2 p=q-vec2(float(j)*.93-shift,-1.)/t;p*=t;k=1.6*t/uUnit;
      float post=smoothstep(k,-k,abs(p.x)-.020)*smoothstep(-k,k,p.y)*smoothstep(k,-k,p.y-.36)*near;
      vec3 pc=mix(vec3(.62,.63,.65)*li*.6,vec3(.012),smoothstep(-.005,.005,p.y-.20)*smoothstep(.005,-.005,p.y-.33));
      c=mix(c,pc,post);
      vec2 r=p-vec2(0,.265);float rd=length(r/vec2(.7,1.2));
      c+=vec3(1.,.035,.018)*li*(smoothstep(.026,.014,rd)*2.6*post+.010/(rd*rd*22.+.05)*smoothstep(1.1,.0,rd)*near);
    }
  }
  for(int i=8;i>=0;i--){
    float Z=float(i)*7.-o1+1.2;if(Z<1.)continue;float t=Z/F;
    vec2 p=(q-vec2(1.85-shift,-1.)/t)*t;float k=1.6*t/uUnit;
    float pole=smoothstep(k,-k,abs(p.x)-.026+.004*p.y)*smoothstep(-k,k,p.y)*smoothstep(k,-k,p.y-2.48);
    pole=max(pole,smoothstep(k,-k,abs(p.x)-.24)*smoothstep(k,-k,abs(p.y-2.32)-.018));
    float li=.9/(1.+Z*Z*.02)*exp(-p.y*1.1);
    c=mix(c,vec3(.014,.015,.018)+vec3(.12,.11,.095)*li,pole*smoothstep(62.,25.,Z));
  }
  // the car in front
  {float tz=30.+3.*sin(uT*.23)+22.*uHold,t=tz/F;
   for(int i=-1;i<2;i+=2){float d=length((q-vec2(float(i)*.20-shift,-.80)/t)*vec2(1.,1.1));c+=vec3(1.,.05,.022)*(.0000105/(d*d+.0000035)+.00016/(d+.004));}}
  // snow in the headlights, streaming out of the vanishing point
  float rr=length(q),an=atan(q.y,q.x)/6.2831853;
  for(int i=0;i<4;i++){
    float fi=float(i),N=46.+22.*fi,a=(an+.5)*N+fi*.37;float id=floor(a);
    float r1=h21(vec2(id,fi*7.+1.)),r2=h21(vec2(id,fi*3.+9.));
    float z=fract(r1-uDist*(.050+.018*r2)-uT*.03);        // 1 far, 0 at the lens
    float r=.028*(1.+2.*r2)/(z+.012);
    float len=r*(.05+.16*(1.-z)+.25*uHold*(1.-z));
    float along=smoothstep(len,0.,abs(rr-r));
    float acr=abs(fract(a)-.5-.3*(r2-.5))/N*6.2831853*rr;
    float wd=.0008+.0030*r;
    c+=vec3(.90,.92,1.)*along*smoothstep(wd,0.,acr)*(.10+.55*smoothstep(.9,.05,z))*smoothstep(.05,.22,rr)*(q.y>.0?.42:1.);
  }
  o=vec4(max(c,0.),1);
}
