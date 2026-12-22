#version 300 es
precision highp float;
uniform vec2 uRes; out vec4 o;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p+3.1);return vec2(n,h21(p+n*7.+17.3));}
float g(vec2 i,vec2 f,vec2 c,float per){float a=6.2831853*h21(mod(i+c,per)+.5);return dot(vec2(cos(a),sin(a)),f-c);}
float perlin(vec2 p,float per){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(g(i,f,vec2(0,0),per),g(i,f,vec2(1,0),per),u.x),mix(g(i,f,vec2(0,1),per),g(i,f,vec2(1,1),per),u.x),u.y);}
float worley(vec2 p,float per){vec2 i=floor(p),f=fract(p);float d=1.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=vec2(x,y);vec2 q=c+h22(mod(i+c,per)+.5)-f;d=min(d,dot(q,q));}
  return 1.-sqrt(d);}
void main(){
  vec2 u=gl_FragCoord.xy/uRes;float a=.5,f=0.,b=0.,r=0.,fr=4.;
  for(int i=0;i<7;i++){float n=perlin(u*fr,fr);f+=a*n;r+=a*(1.-abs(n)*2.2);b+=a*worley(u*fr*1.5,fr*1.5);a*=.5;fr*=2.;}
  o=vec4(.5+f*.9,b,h21(gl_FragCoord.xy),r);
}
