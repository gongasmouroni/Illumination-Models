#version 300 es

precision mediump float;

uniform bool u_use_normals;
in vec3 v_normal;
in vec4 v_color; // varying do vertex shader

out vec4 color;

void main() {
    color = v_color;
}
