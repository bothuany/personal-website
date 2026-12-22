#version 300 es
precision highp float;
uniform vec2 uRes;    // render target size
uniform float uUnit;  // pixels per scene unit
uniform float uLift;  // vertical offset of the composition, scene units
uniform float uT;
uniform vec2 uPtr;    // pointer, scene units
uniform float uK;     // chapter progress 0..1
uniform sampler2D uN; // tiling noise: r fbm, g billow, b white, a ridged
out vec4 o;
#define PI 3.14159265
// The shape every scene is built on: apex (0,.27), base corners (+-.36,-.21)
const float AY=.27, BY=-.21, SL=.75;
float sat(float x){return clamp(x,0.,1.);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*sat(dot(q,d)/dot(d,d)))-r;}
float cone2(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=sat(dot(q,d)/dot(d,d));return length(q-d*h)-mix(r1,r2,h);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// him, from behind: the head around its centre, and the red pack
float head(vec3 p){
  vec3 q=vec3(abs(p.x),p.yz);
  float d=length((p-vec3(0,.022,0))/vec3(.86,.98,1.))-.104;
  d=smin(d,length((p-vec3(0,-.050,-.015))/vec3(.80,.86,.95))-.086,.05);     // jaw and nape
  d=min(d,length((q-vec3(.088,-.018,-.005))/vec3(.45,1.15,.75))-.026);      // ears
  d=smin(d,cap(p,vec3(0,-.10,0),vec3(0,-.2,.005),.057),.02);
  float top=smoothstep(.0,.10,p.y);                                          // short hair, moved by the air
  return d-.007*top+.0042*top*sin(p.x*118.+p.y*52.+sin(p.z*70.+uT*2.)*1.1);}
float pack(vec3 p){return min(box(p,vec3(.130,.215,.075),.06),box(p-vec3(0,-.075,.07),vec3(.095,.085,.03),.028));}
vec2 screen(){return (gl_FragCoord.xy-.5*uRes)/uUnit-vec2(0.,uLift);}
