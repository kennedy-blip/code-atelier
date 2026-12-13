// CODE-ATELIER syntax_fluid.glsl
// Raymarched glass polyhedron with Fresnel reflections and caustic lighting.
// Used by the bundled "Raymarched Glass Polyhedron" demo (WebGL2 fragment shader).

precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;

#define MAX_STEPS 96
#define SURF_DIST 0.001
#define MAX_DIST 60.0

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q - r, 0.0)) - r;
}

float mapScene(vec3 p) {
  float t = u_time * 0.35;
  vec3 q = p;
  q.xz = mat2(cos(t), -sin(t), sin(t), cos(t)) * q.xz;
  float box = sdRoundBox(q, vec3(1.35), 0.28);
  float sphere = length(q - vec3(0.0, 0.55, 0.0)) - 0.72;
  float morpher = mix(box, sphere, 0.5 + 0.5 * sin(u_time * 0.6));
  float floorDist = p.y + 1.9;
  return min(morpher, floorDist);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0015, -0.0015);
  return normalize(
    e.xyy * mapScene(p + e.xyy) +
    e.yyx * mapScene(p + e.yyx) +
    e.yxy * mapScene(p + e.yxy) +
    e.xxx * mapScene(p + e.xxx)
  );
}

float raymarch(vec3 ro, vec3 rd, out float hitT) {
  float d = 0.0;
  for (int i = 0; i < MAX_STEPS; i++) {
    vec3 p = ro + rd * d;
    float h = mapScene(p);
    if (h < SURF_DIST) {
      hitT = d;
      return h;
    }
    d += h * 0.85;
    if (d > MAX_DIST) break;
  }
  hitT = MAX_DIST;
  return -1.0;
}

void main() {
  vec2 uv = (2.0 * gl_FragCoord.xy - u_resolution.xy) / u_resolution.y;
  vec2 mouse = (u_mouse * 2.0 - 1.0) * 0.6;

  vec3 ro = vec3(mouse.x * 2.2, 1.4 + mouse.y, -4.6);
  vec3 rd = normalize(vec3(uv, 1.6));

  float hitT;
  float hit = raymarch(ro, rd, hitT);
  vec3 col = vec3(0.024, 0.035, 0.055);

  if (hit > -0.5) {
    vec3 p = ro + rd * hitT;
    vec3 n = calcNormal(p);
    vec3 viewDir = -rd;

    // Fresnel term for glass-like reflections.
    float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);

    // Caustic shimmer driven by time + position.
    float caustic = 0.5 + 0.5 * sin(6.0 * p.x + u_time * 1.7) * sin(6.0 * p.y - u_time * 1.3);

    vec3 glassTint = mix(vec3(0.0, 0.95, 1.0), vec3(0.35, 0.2, 1.0), caustic);
    vec3 lightDir = normalize(vec3(0.6, 0.9, -0.4));
    float diffuse = max(dot(n, lightDir), 0.0);

    col = glassTint * (0.25 + diffuse * 0.9) + fresnel * vec3(0.7, 0.95, 1.0) * 1.4;
    col += caustic * 0.12 * vec3(0.0, 0.9, 1.0);
  } else {
    // Background: subtle vertical gradient + vignette.
    col = mix(vec3(0.02, 0.03, 0.05), vec3(0.05, 0.09, 0.14), uv.y * 0.5 + 0.5);
  }

  float vig = 1.0 - 0.35 * dot(uv * 0.6, uv * 0.6);
  col *= vig;

  gl_FragColor = vec4(col, 1.0);
}
