import * as T from "three"
import { seed, smooth } from "./objects.js"
export function weather(parent, touch) {
  const random = seed(734)
  function sheet(count, mode) {
    const g = new T.InstancedBufferGeometry()
    g.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3))
    g.setIndex([0, 1, 2, 2, 1, 3])
    const data = Array.from({ length: count * 4 }, () => random())
    g.setAttribute("param", new T.InstancedBufferAttribute(new Float32Array(data), 4))
    g.instanceCount = count
    const m = new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, fade: { value: 1 } },
      transparent: true,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader: `
 uniform float t,fade;
 varying vec2 coord;flat varying float opacity;flat varying float light;
 attribute vec4 param;
 void main(){
   float a=param.x,b=param.y,c=param.z,d=param.w;
   coord=position.xy;vec3 p;
   float x=(a-.5)*2180.;
   float z=8.+c*805.;
   float wind=sin(t*.71)*.051+.108;
   float age=fract(t*(1.9+d)+b);
   float lum=1.;
   ${
     mode === 0
       ? `
     float speed=840.+d*344.;
     float h=mod(b*1400.-speed*t,1400.);
     x+=wind*(h-540.)+sin(a*67.+t*.67)*15.;
     float len=10.+16.*d+13.*c*c*c;
     p=vec3(x+position.x*(.47+c*.32)+wind*position.y*len,h+position.y*len,z);
     lum=(.08+.19*d+.075*c)*(1.-smoothstep(350.,600.,abs(h-270.)));
   `
       : `
     float r=(.1+age)*(.8+6.85*d);
     p=vec3(x+position.x*r,1.42,z+(position.y*2.-1.)*r);
     lum=(1.-age)*.35;
   `
   }
   float hot=1.-smoothstep(50.,380.,abs(p.x+85.));
   opacity=fade*lum;
   light=hot*.42+smoothstep(630.,800.,abs(p.x))*.3;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `
 varying vec2 coord;flat varying float opacity;flat varying float light;
 void main(){
   ${mode === 1 ? `float a=1.-smoothstep(.085,.29,abs(length(vec2(coord.x,coord.y*2.-1.))-.71));` : `float a=(1.-abs(coord.x))*(1.-coord.y*coord.y);`}
   gl_FragColor=vec4(mix(vec3(.64,.81,1.),vec3(1.,.75,.48),light),a*opacity);
 }`,
    })
    const mesh = new T.Mesh(g, m)
    mesh.frustumCulled = false
    parent.add(mesh)
    return m.uniforms
  }
  const rain = sheet(touch ? 2850 : 5700, 0),
    rings = sheet(touch ? 420 : 1040, 1)
  return (t, p) => {
    for (const u of [rain, rings]) {
      u.t.value = t
      u.fade.value = 1 - smooth(0.02, 0.65, p)
    }
    rain.fade.value += 0.085 * smooth(0.65, 1, p)
  }
}
