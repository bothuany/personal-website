#version 300 es
precision highp float;
uniform vec2 uRes;uniform float uT,uUnit,uLift;uniform sampler2D uS;out vec4 o;
// between two scenes only the shape is left: flat colour inside, flat colour outside
uniform float uF;      // 0 scene, 1 only the shape
uniform float uEnter;  // 1 while the next scene opens
uniform float uBase;   // where the shape ends
uniform float uTurnX;  // cosine of the shape turning like a card
uniform float uRip;    // wind in the shape
uniform vec3 uIn,uOut,uFrom; // uFrom: xy centre, z=1 when the outside floods from a point
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 u=gl_FragCoord.xy/uRes;vec3 c=vec3(0);
  float g=h(gl_FragCoord.xy*.731+fract(uT*7.13)*311.)+h(gl_FragCoord.yx*.517+fract(uT*3.7)*177.)-1.;
  if(uF<.999){
    c=texture(uS,u).rgb;
    // bloom from the mip chain, jittered so the coarse levels never show their grid
    vec3 b=vec3(0);
    for(int i=2;i<8;i++){float l=float(i);vec2 px=exp2(l)/vec2(textureSize(uS,0));
      for(int k=0;k<4;k++){float a=1.5708*float(k)+l+6.283*h(gl_FragCoord.xy+l);b+=textureLod(uS,u+vec2(cos(a),sin(a))*px*.7,l).rgb*.25*exp2(-.35*l);}}
    c+=b*.075*vec3(1.12,.98,.92);
    vec2 q=u-.5;c*=1.-.55*dot(q,q);
    c=pow(aces(c),vec3(1./2.2));
  }
  if(uF>0.){
    vec2 s=(gl_FragCoord.xy-.5*uRes)/uUnit-vec2(0.,uLift);
    float v=clamp((.27-s.y)/(.27-max(uBase,-.7)),0.,1.);
    float wave=sin(s.y*17.-uT*5.5+s.x*6.)*.5+sin(s.y*31.-uT*7.3)*.22;
    vec2 q=vec2((s.x+wave*uRip*v)/max(abs(uTurnX),.002),s.y+wave*uRip*.5*v);
    float d=max((abs(q.x)-.75*(.27-q.y))*.8,uBase-q.y);
    float px=.9/uUnit/max(abs(uTurnX),.05);
    float m=smoothstep(px,-px,d);
    float w=uFrom.z>.5?1.-clamp(length(s-uFrom.xy)/1.15,0.,1.):clamp(d/.85,0.,1.);
    float j=g*.055;
    float inA=uEnter>.5?1.-smoothstep(0.,.35,(1.-uF)*1.35-v+j*(1.-uF)):smoothstep(0.,.35,uF*1.35-v+j*uF*(1.-uF)*4.);
    float outA=uEnter>.5?1.-smoothstep(0.,.35,(1.-uF)*1.35-w+j*(1.-uF)):smoothstep(0.,.35,uF*1.35-(1.-w)+j*uF*(1.-uF)*4.);
    vec3 ic=uIn*(1.+.10*wave*uRip*18.*v);
    c=mix(mix(c,uOut,outA),mix(c,ic,inA),m);
  }
  c+=g*.045*(1.-.6*dot(c,vec3(.33)));
  o=vec4(c,1);
}

