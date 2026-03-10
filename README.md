# WebGL Phong Illumination

An interactive WebGL 2.0 application implementing the Phong illumination model with both Gouraud (per-vertex) and Phong (per-fragment) shading. Developed from the $21^{st}$ of November 2024 to $2^{nd}$ of December 2024.

**Authors:** Gonçalo Mourão - Gustavo Sousa

---

## Overview

This application renders a 3D scene with a single user-selectable object lit by up to three configurable light sources. All scene parameters — object geometry, material, lighting, camera, and render options — are controlled through a `dat.gui` interface in real time. The entire scene configuration (objects, lights, camera) is loaded from JSON files at startup, making the application data-driven.

---

## Features

- **Two shading modes** switchable per object: Gouraud (lighting computed per vertex in the vertex shader) and Phong (lighting computed per fragment in the fragment shader)
- **Three independent light sources**, each defined in a different coordinate frame: world, object, and camera
- Each light can be toggled active/inactive, switched between point and directional, and have its ambient, diffuse, and specular intensities set independently
- **Perspective camera** controlled by mouse drag (orbital, locked to origin) and scroll wheel (fovy); near/far adjustable via GUI
- Toggleable **back-face culling** and **depth buffer**
- Optional **light source visualisation** — small coloured spheres drawn at each active light's position
- Seven selectable object geometries: Cow, Bunny, Cube, Cylinder, Pyramid, Sphere, Torus
- Per-object material controls: Ka, Kd, Ks (RGB, 0–255 in GUI, normalised to [0,1] for shaders), and shininess
- Wireframe overlay toggle
- Optional helicopter ambient sound
- Scene graph, lights, and camera loaded from external JSON files

---

## Interface Layout

| Panel | Location | Contents |
|---|---|---|
| Object controls | Top-left | Primitive selector, transform (position X/Z, rotation Y, scale XYZ), material (shader, Ka, Kd, Ks, shininess) |
| Scene controls | Top-right | Options (animation, sound, wireframe, backface, z-buffer, view lights), camera (fovy, near, far, eye/at/up readouts), lights (world, object, camera) |

---

## Controls

### Camera (Mouse)
| Action | Result |
|---|---|
| Click + drag | Orbit camera around the origin |
| Scroll wheel | Increase / decrease field of view (fovy) |

### Object (GUI — top-left)
| Control | Description |
|---|---|
| Primitive | Switch between Cow, Bunny, Cube, Cylinder, Pyramid, Sphere, Torus |
| Position X / Z | Translate the object on the floor plane |
| Rotation Y | Rotate the object around the vertical axis |
| Scale X / Y / Z | Non-uniform scale |
| Shader | Toggle Gouraud ↔ Phong shading |
| Ka / Kd / Ks | Ambient, diffuse, and specular material reflectance (RGB colour pickers) |
| Shininess | Specular exponent n (1–250) |

### Scene Options (GUI — top-right)
| Control | Description |
|---|---|
| Animation | Enable automatic object rotation |
| Heli | Toggle helicopter ambient audio |
| Wireframe | Draw wireframe overlay |
| Backface | Enable back-face culling |
| Z-buffer | Enable depth testing |
| View lights | Show / hide light position spheres |

### Lights (GUI — top-right → lights)
Each of the three lights (world, object, camera) exposes:

| Control | Description |
|---|---|
| Position X / Y / Z | Light position (or direction vector if directional) |
| Ambient / Diffuse / Specular | Light colour and intensity (RGB, 0–255) |
| Directional | Toggle point ↔ directional light |
| Active | Enable / disable this light |

---

## Technical Details

### Architecture

- **`app.js`** — main application: WebGL setup, JSON scene loading, dat.gui construction, camera orbit logic, per-frame uniform upload, render loop
- **`gouraud.vert` / `gouraud.frag`** — Gouraud shading: full Phong lighting equation evaluated per vertex; interpolated colour passed to the fragment shader
- **`phong.vert` / `phong.frag`** — Phong shading: interpolated normals and light vectors passed to the fragment shader where the lighting equation is evaluated per fragment
- **`light_shader.vert` / `light_shader.frag`** — unlit solid-colour shader used to draw the light position indicator spheres
- **`objects/objects.json`** — initial object transform and material parameters
- **`objects/luzes.json`** — initial light positions, intensities, and types
- **`objects/camera.json`** — initial camera parameters (eye, at, up, fovy, near, far)

### Phong Illumination Model

Both shaders implement the same lighting equation summed over all active lights:

```
color = Σ ( Ka·Ia  +  Kd·Id·max(L·N, 0)  +  Ks·Is·max(N·H, 0)^n )
```

Where `L`, `N`, `V`, `H` are the light, normal, view, and halfway vectors respectively, all computed in **camera space**. The application transforms light positions into camera space before uploading them as uniforms.

Directional lights are distinguished from point lights via `pos.w`:
- `pos.w = 1` → point light; `L = normalize(pos.xyz − posC)`
- `pos.w = 0` → directional light; `L = normalize(pos.xyz)`

### Light Coordinate Frames

| Light | Frame | Behaviour |
|---|---|---|
| World light | World space | Fixed in the world; unaffected by object or camera movement |
| Object light | Object space | Moves and rotates with the object |
| Camera light | Camera space | Always fixed relative to the camera (headlight effect) |

### Shader Uniforms

Both shading programs share the same uniform interface:

```glsl
const int MAX_LIGHTS = 8;

struct LightInfo {
    vec4 pos;   // position (w=1) or direction (w=0), in camera space
    vec3 Ia;    // ambient intensity  [0,1]
    vec3 Id;    // diffuse intensity  [0,1]
    vec3 Is;    // specular intensity [0,1]
};

struct MaterialInfo {
    vec3 Ka;          // ambient reflectance  [0,1]
    vec3 Kd;          // diffuse reflectance  [0,1]
    vec3 Ks;          // specular reflectance [0,1]
    float shininess;  // specular exponent n
};

uniform int          u_n_lights;
uniform LightInfo    u_light[MAX_LIGHTS];
uniform MaterialInfo u_material;
```

`u_n_lights` holds only the count of currently **active** lights; inactive lights are not uploaded to the shader.

---

## Dependencies

- [`MV.js`](https://www.cs.unm.edu/~angel/WebGL/7E/Common/) — vector/matrix math utilities (Angel & Shreiner)
- `utils.js` — WebGL setup helpers (Provided by teachers at FCT NOVA)
- `stack.js` — matrix stack helpers (Provided by teachers at FCT NOVA)
- [`dat.gui`](https://github.com/dataarts/dat.gui) — lightweight GUI library
- Primitive objects: `bunny.js`, `cow.js`, `cube.js`, `cylinder.js`, `pyramid.js`, `sphere.js`, `torus.js` (Provided by teachers at FCT NOVA)
