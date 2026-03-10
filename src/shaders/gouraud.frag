#version 300 es

/**
 *  @author Gonçalo Mourão
 *  @author Gustavo Sousa
 */

precision mediump float;

in vec3 v_normal;
in vec4 v_color; // varying do vertex shader

out vec4 color;

void main() {
    color = v_color;
}
