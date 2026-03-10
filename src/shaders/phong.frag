#version 300 es

/**
 *  @author Gonçalo Mourão
 *  @author Gustavo Sousa
 */

precision highp float;
precision highp int;

in vec3 fNormal;
// temos u_n_lights estruturas destas dentro de LightInfo
struct LightInfo {
    vec4 pos; // u_lightPosition
    vec3 Ia;  
    vec3 Id; 
    vec3 Is;
};
// só há 1 destes
struct MaterialInfo {
    vec3 Ka;            // u_materialAmb
    vec3 Kd;            // u_materialDif
    vec3 Ks;            // u_materialSpe
    float shininess;    // u_materialShi
};
const int MAX_LIGHTS = 8;
uniform int u_n_lights;
uniform LightInfo u_light[MAX_LIGHTS]; // The array of lights present in the scene
uniform MaterialInfo u_material; // The material of the object being drawn


in vec3 fLight[MAX_LIGHTS];
in vec3 fViewer;
out vec4 color;


vec3 calculateLight(int i, vec3 L, vec3 V, vec3 N, vec3 H) {
    vec3 ambientColor = u_light[i].Ia * u_material.Ka;
    vec3 diffuseColor = u_light[i].Id * u_material.Kd;
    vec3 specularColor = u_light[i].Is * u_material.Ks;

    float diffuseFactor = max( dot(L,N), 0.0 );
    vec3 diffuse = diffuseFactor * diffuseColor;
    float specularFactor = pow(max(dot(N, H), 0.0), u_material.shininess);
    vec3 specular = specularFactor * specularColor;

    if( dot(L,N) < 0.0 ) {
        specular = vec3(0.0, 0.0, 0.0);
    }

    return ambientColor + diffuse + specular;
}


void main() {

    
    vec3 V = normalize(fViewer);
    vec3 N = normalize(fNormal);
    

    vec3 result = vec3(0.0, 0.0, 0.0);
    for (int i = 0; i < u_n_lights; i++) {
        vec3 L = normalize(fLight[i]);
        vec3 H = normalize(L+V);
        result += calculateLight(i, L, V, N, H);
    }

    color = vec4(result, 1.0);
}