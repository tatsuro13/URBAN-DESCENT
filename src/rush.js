import * as T from 'three'

// Approximate forward optical flow around the moving vanishing point. Render the
// bars and UI afterwards so there is always a sharp reference for the rider.
export function makeRush(renderer) {
  const target = new T.WebGLRenderTarget(1, 1)
  target.texture.colorSpace = renderer.outputColorSpace
  const screen = new T.Scene()
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    road: { value: target.texture },
    focus: { value: new T.Vector2() },
    amount: { value: 0 },
    wall: { value: 0 },
    travel: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
    varying vec2 vUv;
    void main(){
      vUv=uv;
      gl_Position=vec4(position.xy,0.,1.);
    }`,
    fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D road;
    uniform vec2 focus;
    uniform float amount, wall, travel;
    void main(){
      vec2 ray=vUv-focus;
      vec2 p=abs(vUv-.5)*2.;
      float rim=smoothstep(.31,1.05,max(p.x,p.y*.96));
      float nearSide=max(0.,(vUv.x-.5)*wall*2.);
      vec2 drift=ray*rim*(amount+nearSide*.068);
      vec3 color=texture2D(road,vUv).rgb;
      if(rim>.01){
        vec3 sum=color*2.;
        for(int i=1;i<=9;i++){
          sum+=texture2D(road,vUv-drift*(float(i)/9.)).rgb;
        }
        color=sum/11.;
        // A few glancing highlights stretch along the optical flow at speed.
        float a=atan(ray.y,ray.x)*71.;
        float seed=fract(sin(floor(a)*81.3)*331.1);
        float line=1.-smoothstep(.01,.098,abs(fract(a)-.5));
        float streak=smoothstep(.55,.98,fract(length(ray)*1.48+seed*3.-travel*.035));
        color+=vec3(1.,.93,.76)*line*streak*rim*rim*smoothstep(.026,.14,amount)*.28;
      }
      gl_FragColor=vec4(color*(1.-rim*nearSide*.20),1.);
      #include <colorspace_fragment>
    }`,
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), material))
  return (scene, camera, r, options, yawOffset) => {
    if (!options.shake || options.quality === 'low' || r.rush < 0.08) {
      renderer.render(scene, camera)
      return
    }
    const { width, height } = renderer.domElement
    target.setSize(width, height)
    uniforms.amount.value = 0.119 * r.rush * r.rush + 0.034 * r.near + 0.062 * r.kick + 0.025 * r.bounce
    uniforms.travel.value = r.travel
    uniforms.focus.value.set(0.5 + yawOffset, 0.58)
    uniforms.wall.value = r.wallSide * Math.max(0, 1 - r.clearance / 0.8) * r.rush
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(screen, lens)
  }
}
