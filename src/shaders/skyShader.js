import * as THREE from 'three';

export function createRealisticSky() {
  const skyGeo = new THREE.SphereGeometry(2800, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, -0.6).normalize() },
      uTopColor: { value: new THREE.Color(0x1e4e8c) },
      uHorizonColor: { value: new THREE.Color(0x8bb8e8) },
      uSunColor: { value: new THREE.Color(0xfff3d1) },
      uCloudColor: { value: new THREE.Color(0xffffff) },
      uEclipseMode: { value: 0.0 }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform float uEclipseMode;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        // Gradiente atmosférico Rayleigh
        vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.55));

        // Disco solar + halo Mie
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunColor * pow(sunAmt, 12.0) * 0.45;
        sky += uSunColor * smoothstep(0.996, 0.9995, sunAmt) * 2.5;

        // Nubes volumétricas FBM estilo shaders
        if (dir.y > 0.03) {
          vec2 uv = dir.xz / (dir.y + 0.18) * 1.4;
          float n = fbm(uv + vec2(uTime * 0.015, uTime * 0.008));
          float n2 = fbm(uv * 2.2 - vec2(uTime * 0.02, 0.0));
          float cloudMask = smoothstep(0.46, 0.78, n * 0.75 + n2 * 0.25);
          float sunLit = 0.65 + 0.55 * pow(sunAmt, 3.0);
          vec3 colCloud = uCloudColor * sunLit;
          sky = mix(sky, colCloud, cloudMask * smoothstep(0.03, 0.22, dir.y) * 0.88);
        }

        // Eclipse (Sol negro con aro de fuego)
        if (uEclipseMode > 0.5) {
          float ring = smoothstep(0.992, 0.996, sunAmt) - smoothstep(0.9965, 0.9985, sunAmt);
          float core = smoothstep(0.9965, 0.998, sunAmt);
          sky = mix(sky, vec3(0.02, 0.0, 0.0), core);
          sky += vec3(1.0, 0.15, 0.05) * ring * 3.0;
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(skyGeo, skyMat);
  return { mesh, material: skyMat };
}
