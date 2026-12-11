// The space the camera travels through: a faint nebula sky, far stars, and dust along the route for parallax.
import * as THREE from 'three';

export function buildSpace(PR) {
  const group = new THREE.Group();
  const u = { uTime: { value: 0 }, uPix: { value: PR } };

  // nebula: very low contrast, warm and cool patches on black
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec3 vD;
      float h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vD);
        float a = fbm(d * 2.2 + 3.0), b = fbm(d * 3.1 - 5.0);
        float warm = smoothstep(0.52, 0.78, a) * 0.9, cool = smoothstep(0.55, 0.8, b) * 0.6;
        float lane = smoothstep(0.35, 0.0, abs(d.y + 0.15 * sin(d.x * 3.0))) * 0.5;
        vec3 c = vec3(0.012) + vec3(0.11, 0.04, 0.012) * warm * (0.5 + lane) + vec3(0.025, 0.035, 0.05) * cool;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  group.add(sky);

  const dot = 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.95, 0.9) * smoothstep(0.5, 0.0, d) * vA, 1.0); }';

  // far stars
  {
    const n = 5000, pos = new Float32Array(n * 3), sz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(500 + Math.random() * 300);
      pos.set([v.x, v.y, v.z], i * 3); sz[i] = Math.pow(Math.random(), 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
    group.add(new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aS; uniform float uTime, uPix; varying float vA;
        void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = uPix * (0.8 + aS * 2.2); vA = 0.2 + 0.6 * aS * (0.7 + 0.3 * sin(uTime * (0.5 + aS) + aS * 50.0)); }`,
      fragmentShader: dot,
    })));
  }

  // dust along the whole route: this is what makes the flight feel like movement
  {
    const n = 9000, pos = new Float32Array(n * 3), sz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos.set([(Math.random() * 2 - 1) * 80, (Math.random() * 2 - 1) * 40, 40 - Math.random() * 400], i * 3);
      sz[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
    const dust = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aS; uniform float uPix; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          float z = -mv.z; gl_PointSize = min(uPix * (0.6 + aS) * 16.0 / z, 3.0 * uPix);
          vA = (0.12 + 0.3 * aS) * smoothstep(1.0, 5.0, z) * smoothstep(140.0, 50.0, z); }`,
      fragmentShader: dot,
    }));
    dust.frustumCulled = false;
    group.add(dust);
  }

  return { group, uniforms: u };
}
