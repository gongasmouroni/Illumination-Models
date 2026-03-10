#version 300 es

/**
 *  @author Gonçalo Mourão
 *  @author Gustavo Sousa
 */

const int MAX_LIGHTS = 8;

in vec4 vPosition; // vertex position in modelling coordinates
in vec4 vNormal; // vertex normal in modelling coordinates
uniform mat4 u_model_view; // model-view transformation
uniform mat4 u_normals; // model-view transformation for normals
uniform mat4 u_projection; // projection matrix
out vec3 fNormal; // normal vector in camera space
out vec3 fLight[MAX_LIGHTS]; // Light vector in camera space
out vec3 fViewer; // View vector in camera space

struct LightInfo {
    vec4 pos; // u_lightPosition
    vec3 Ia;  
    vec3 Id; 
    vec3 Is;
};

uniform int u_n_lights;
uniform LightInfo u_light[MAX_LIGHTS]; // The array of lights present in the scene


void main(){
    // compute position in camera frame
    vec3 posC = (u_model_view * vPosition).xyz;
    // compute normal in camera frame
    fNormal = (u_normals * vNormal).xyz;
    // compute light vector in camera frame
    for (int i = 0; i < u_n_lights; i++) {
        if(u_light[i].pos.w == 0.0)
            fLight[i] = normalize(u_light[i].pos.xyz);
        else
            fLight[i] = normalize(u_light[i].pos.xyz - posC);
    }
    // Compute the view vector
    fViewer = -posC; // Perspective projection

    // Compute vertex position in clip coordinates (as usual)
    gl_Position = u_projection * u_model_view * vPosition;
}