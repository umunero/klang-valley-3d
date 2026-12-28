// How the skin of the vehicles throws back the light: metallic paint under clear coat, chrome, lamps and windows. Used by fleet.js, and by dev/cars.js for the studio.
// Nothing here is a picture: what the cars mirror is worked out from the direction alone, so it costs no memory and no second drawing of the city.

// What a car sees in a direction r: the sky, a row of houses along the horizon and the road. rough: 0 a mirror, 1 a blurred one.
export const CAR_SKY = /* glsl */ `
uniform vec3 uSunPower;
vec3 skyLight(vec3 d);
vec3 carSky(vec3 r, float rough) {
  vec3 up = skyLight(normalize(vec3(r.x, max(r.y, 0.03), r.z)));
  // Houses and trees around: higher here, lower there, and less of them where the place is open.
  float way = atan(r.z, r.x);
  float high = 0.05 + (0.09 + 0.035 * sin(way * 3.0 + 1.0) + 0.03 * sin(way * 7.0 + 2.6) + 0.015 * sin(way * 16.0)) * (1.5 - skyLeft * 0.7);
  float soft = 0.03 + rough * 0.3;
  vec3 far = skyLight(normalize(vec3(r.x, 0.03, r.z)));
  vec3 town = far * 0.3 + vec3(1.0, 0.7, 0.4) * townLeft * 0.25;
  // The road: in the light far away, in the shade of the car itself right below.
  vec3 road = (uSunPower * 0.03 * sunLeft + far * 0.17) * (1.0 - 0.7 * smoothstep(0.1, 0.9, -r.y)) + vec3(1.0, 0.7, 0.4) * townLeft * 0.05;
  vec3 seen = mix(town, up, smoothstep(high - soft, high + soft, r.y));
  return mix(road, seen, smoothstep(-soft, soft, r.y)) * mix(0.35, 1.0, skyLeft);
}
`;

// What carPaint() says about a point, for CAR_LIGHT below.
export const CAR_SHINE = /* glsl */ `
float coat = 0.0;   // clear coat or glass on top: 0 none, 1 clean
float flake = 0.0;  // how metallic the paint under it is
float mirror = 0.0; // chrome and the reflectors of lamps
float ribs = 0.0;   // the folds of a reflector
`;

// Goes into the light of richMaterial(). skin: GLSL for the place on the car in metres, which moves with it.
export const carLight = (skin) => /* glsl */ `
if (coat + mirror > 0.001) {
  vec3 skin = ${skin};
  float facingUs = clamp(-dot(dir, wn), 0.0, 1.0);
  float edge = pow(1.0 - facingUs, 4.0);
  vec3 r = reflect(dir, wn);
  float hit = max(dot(r, uSun), 0.0);
  vec3 sun = uSunPower * sunLeft;
  if (flake > 0.001) {
    // Metal flakes in the paint: they mirror all around in the colour of the car, bright where one looks straight at them and dark towards the edges.
    vec3 all = carSky(normalize(r + wn * 0.35), 0.6) * (0.4 + 1.1 * facingUs * facingUs);
    float size = length(fwidth(skin)) * 450.0;
    float spark = pow(hash(floor(skin * 450.0) + 40.0), 14.0) * (1.0 - smoothstep(0.5, 1.6, size));
    glow += diffuseColor.rgb * flake * (all * (1.0 + spark * 2.5) + sun * (pow(hit, 7.0) * 0.3 + spark * pow(hit, 3.0) * 1.2));
    diffuseColor.rgb *= 1.0 - 0.68 * flake;
  }
  if (mirror > 0.001) {
    vec3 q = r;
    if (ribs > 0.001) {
      // Upright folds, 9 mm wide. From further away they melt together.
      float x = (skin.z - skin.x * 0.6) * 700.0;
      q = normalize(r + ribs * (1.0 - smoothstep(1.0, 2.6, fwidth(x))) * vec3(sin(x), 0.6 * cos(x), cos(x)));
    }
    glow += diffuseColor.rgb * mirror * (carSky(q, 0.12) + sun * pow(max(dot(q, uSun), 0.0), 60.0) * 1.5);
    diffuseColor.rgb *= 1.0 - 0.75 * mirror;
  }
  // The coat keeps some of the light from the paint below.
  diffuseColor.rgb *= 1.0 - 0.2 * coat;
  if (coat > 0.001) glow += coat * (0.1 + 0.9 * edge) * (carSky(r, 0.0) + sun * (pow(hit, 900.0) * 40.0 + pow(hit, 70.0) * 0.8));
}
`;
