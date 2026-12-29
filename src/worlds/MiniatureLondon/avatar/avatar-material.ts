import * as THREE from "three";
import { NOISE } from "../../ChristmasMarket/material";

/** Skin, hair, wool, teddy fleece, knitting, leather and eyes in one material, so that a whole person is one draw call. */

export const LIGHT = {
  /** From over the viewer's shoulder. */
  uKey: { value: new THREE.Color(0.62, 0.53, 0.45) },
  /** The nearest street lamps: what they give, and where from. */
  uWarm: { value: new THREE.Color(0, 0, 0) },
  uFrom: { value: new THREE.Vector3(0, 1, 0) },
  /** How large they are drawn: the chooser holds small ones close to the camera. */
  uSize: { value: 1 },
};

export function avatarMaterial(env: THREE.Texture | null) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.5 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, LIGHT);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float kind; attribute vec2 weave; varying float vKind; varying vec2 vWeave; varying vec3 vAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKind = kind; vWeave = weave; vAt = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform vec3 uKey, uWarm, uFrom; uniform float uSize; varying float vKind; varying vec2 vWeave; varying vec3 vAt;${NOISE}
        // tilts the surface by how a height changes from pixel to pixel
        vec3 dent(vec3 n, vec3 p, float h, float k) {
          vec3 a = dFdx(p), b = dFdy(p); vec3 r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1);
          vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2);
          return normalize(abs(d) * n - k * g);
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float kd = vKind, rough = 0.85, metal = 0.0, fuzz = 0.0, high = 0.0, soft = 0.0, band = 0.0;
        float px = length(fwidth(vAt));
        bool isSkin = kd > 0.95 && kd < 1.95;
        if (isSkin) {
          float beard = clamp((kd - 1.0) / 0.9, 0.0, 1.0);
          float dots = h2(floor(vAt.xy * 900.0) + floor(vAt.z * 900.0));
          float hairs = mix(0.62 + 0.76 * dots, 1.0, smoothstep(0.0006, 0.002, px));
          diffuseColor.rgb = mix(diffuseColor.rgb * (0.97 + 0.06 * n3(vAt * 60.0)), vec3(0.022, 0.016, 0.014), clamp(beard * hairs, 0.0, 0.92));
          rough = mix(0.5, 0.8, beard); soft = 1.0;
        } else if (kd > 1.95 && kd < 2.5) {
          // strands run along the lock
          float a = vWeave.x * 1100.0, b = vWeave.x * 330.0;
          float near = 1.0 - smoothstep(0.0008, 0.004, px);
          float str = n2(vec2(a, vWeave.y * 2.0)) * 0.55 * near + n2(vec2(b, vWeave.y * 1.4 + 4.0)) * 0.45;
          diffuseColor.rgb *= 0.55 + 0.95 * str;
          rough = 0.5; fuzz = 0.08; band = 0.35 + str;
        } else if (kd > 2.5 && kd < 3.5) {
          float g = n3(vAt * 190.0) * 0.6 + n3(vAt * 60.0) * 0.4;
          diffuseColor.rgb *= mix(0.72 + 0.56 * g, 1.0, smoothstep(0.001, 0.006, px)); fuzz = 0.32; rough = 0.95;
        } else if (kd > 3.5 && kd < 4.5) {
          float g = n3(vAt * 150.0) * 0.55 + n3(vAt * 330.0) * 0.45;
          float near = 1.0 - smoothstep(0.0012, 0.006, px);
          diffuseColor.rgb *= mix(1.0, 0.66 + 0.62 * g, near); high = g * 0.0042 * near; fuzz = 0.5; rough = 1.0;
        } else if (kd > 4.5 && kd < 6.5) {
          vec2 q = vWeave;
          if (kd > 5.5) {
            // bands of small stars and zigzags, cream on burgundy
            float row = q.y * 250.0, step1 = mod(row, 44.0), col = q.x * 250.0;
            float x = floor(mod(col, 12.0)) - 6.0, y = floor(step1);
            float on = 0.0;
            if (y > 5.0 && y < 7.0 || y > 37.0 && y < 39.0) on = 1.0;
            else if (y >= 9.0 && y < 13.0) on = step(abs(abs(x) - (y - 9.0)), 0.6);
            else if (y >= 15.0 && y < 30.0) { float d = abs(x) + abs(y - 22.0); on = max(step(abs(d - 4.5), 0.9), step(d, 1.4)); }
            else if (y >= 32.0 && y < 36.0) on = step(abs(abs(x) - (35.0 - y)), 0.6);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.69, 0.55), on);
          }
          // little plaits of wool
          vec2 st = vec2(fract(q.x * 200.0), fract(q.y * 200.0 + abs(fract(q.x * 200.0) - 0.5) * 1.1));
          float v = smoothstep(0.0, 0.32, abs(st.x - 0.5)) * smoothstep(0.0, 0.3, 0.5 - abs(st.x - 0.5)) * (0.55 + 0.45 * sin(st.y * 6.283));
          float near = 1.0 - smoothstep(0.0012, 0.0035, px);
          diffuseColor.rgb *= mix(1.0, 0.62 + 0.75 * v, near); high = v * 0.0011 * near; fuzz = 0.3; rough = 0.95;
        } else if (kd > 6.5 && kd < 7.5) {
          diffuseColor.rgb *= 0.85 + 0.3 * n3(vAt * 90.0); rough = 0.36; high = n3(vAt * 260.0) * 0.0004 * (1.0 - smoothstep(0.001, 0.003, px));
        } else if (kd > 7.5 && kd < 8.5) { rough = 0.24; metal = 1.0; }
        else if (kd > 8.5 && kd < 9.5) {
          float d = length(vWeave), a = atan(vWeave.y, vWeave.x);
          vec3 iris = mix(vec3(0.13, 0.055, 0.022), vec3(0.045, 0.02, 0.01), smoothstep(0.2, 0.5, d)) * (0.75 + 0.5 * n2(vec2(a * 7.0, d * 5.0)));
          float w = fwidth(d) + 0.02;
          vec3 white = vec3(0.70, 0.64, 0.58) * (1.0 - 0.45 * smoothstep(0.62, 1.0, d)) * (1.0 - 0.4 * smoothstep(0.1, 0.6, vWeave.y));
          diffuseColor.rgb = mix(mix(vec3(0.004), iris, smoothstep(0.23 - w, 0.23 + w, d)), white, smoothstep(0.52 - w, 0.52 + w, d));
          rough = 0.12;
        } else if (kd > 9.5 && kd < 10.5) {
          float g = sin((vAt.y + vAt.x + vAt.z) * 2600.0);
          diffuseColor.rgb *= mix(0.9 + 0.12 * g, 1.0, smoothstep(0.0005, 0.0012, px)) * (0.88 + 0.24 * n3(vAt * 30.0)); fuzz = 0.12; rough = 0.92;
        }`)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif (high != 0.0) normal = dent(normal, -vViewPosition, high * uSize, 1.0);")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        vec3 see = normalize(vViewPosition);
        float edge = pow(1.0 - clamp(dot(normal, see), 0.0, 1.0), 3.0);
        vec3 from = normalize((viewMatrix * vec4(uFrom, 0.0)).xyz);
        // light goes a little way round soft things, and through skin it turns red
        float k1 = dot(normal, normalize(vec3(-0.35, 0.75, 0.62))), k2 = dot(normal, from), wrap = 0.25 + soft * 0.15;
        vec3 key = uKey * (mix(0.24, 0.42, soft) + mix(0.86, 0.78, soft) * clamp((k1 + wrap) / (1.0 + wrap), 0.0, 1.0));
        vec3 warm = uWarm * clamp((k2 + wrap) / (1.0 + wrap), 0.0, 1.0);
        vec3 through = soft * vec3(0.10, 0.022, 0.01) * (smoothstep(-0.35, 0.1, k1) - smoothstep(0.1, 0.6, k1)) * uKey;
        totalEmissiveRadiance += diffuseColor.rgb * (key + warm) * (1.0 - metal * 0.6) + through;
        totalEmissiveRadiance += (diffuseColor.rgb + 0.03) * edge * fuzz * (uKey * 1.3 + uWarm * 1.2 + vec3(0.05, 0.07, 0.12));
        if (kd > 1.95 && kd < 2.5) {
          // the band of light across a head of hair
          vec3 hv = normalize(see + normalize(vec3(-0.2, 0.9, 0.5)));
          float up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz).y;
          totalEmissiveRadiance += (uKey * 0.055 + uWarm * 0.07) * pow(clamp(dot(normal, hv), 0.0, 1.0), 14.0) * band * up;
        }
        if (kd > 8.5 && kd < 9.5) totalEmissiveRadiance += vec3(0.95, 0.9, 0.82) * smoothstep(0.13, 0.07, length(vWeave - vec2(0.17, 0.24))) * 0.9;`)
      .replace("#include <opaque_fragment>", `
        float top = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
        if (top > 0.55) outgoingLight *= (0.55 + 0.4 * (1.0 - exp(-(top - 0.55) / 0.8))) / top;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "avatar";
  return m;
}
