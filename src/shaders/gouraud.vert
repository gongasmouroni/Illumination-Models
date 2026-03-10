#version 300 es

/**
 *  @author Gonçalo Mourão
 *  @author Gustavo Sousa
 */

const int MAX_LIGHTS = 8;

in vec4 a_position; // vertex position
in vec3 a_normal; // vertex normal

// temos u_n_lights estruturas destas dentro de LightInfo
struct LightInfo {
    vec4 pos; // u_lightPosition
    vec3 Ia;  // u_lightAmb
    vec3 Id;  // u_lightDif
    vec3 Is; // u_lightSpecular
};

// só há 1 destes
struct MaterialInfo {
    vec3 Ka;            // u_materialAmb
    vec3 Kd;            // u_materialDif
    vec3 Ks;            // u_materialSpecular
    float shininess;    // shininess
};

uniform int u_n_lights;
uniform LightInfo u_light[MAX_LIGHTS]; // The array of lights present in the scene 
uniform MaterialInfo u_material; // The material of the object being drawn

uniform mat4 u_projection; // projection matrix
uniform mat4 u_model_view; // model view matrix
uniform mat4 u_normals; // inverse transpose of modelView

out vec3 v_normal;
out vec4 v_color; // varying para o fragment shader

vec3 calculate_light(int light_num, vec3 N, vec3 V, vec3 posC) {
    
    vec4 lightPosition = u_light[light_num].pos;

    vec3 Ka = u_material.Ka;
    vec3 Kd = u_material.Kd;
    vec3 Ks = u_material.Ks;

    vec3 Ia = u_light[light_num].Ia;
    vec3 Id = u_light[light_num].Id;
    vec3 Is = u_light[light_num].Is;

    vec3 ambientColor = Ia*Ka;
    vec3 diffuseColor = Id*Kd;
    vec3 specularColor = Is*Ks;

    // Variante I do L
    vec3 L; // normalized vector pointing to light at posC
    if (lightPosition.w == 0.0)
        L = normalize(lightPosition.xyz); // unit vector with the same direction as (u_lightPosition - 0)
    else
        L = normalize(lightPosition.xyz - posC);

    vec3 R = reflect(-L,N);
    vec3 H = normalize(L+V);

    // reflexão difusa
    float diffuseFactor = max(dot(L,N), 0.0);
    vec3 diffuse = diffuseFactor * diffuseColor;

    // reflexão especular
    float specularFactor = pow(max(dot(N,H), 0.0), u_material.shininess);
    vec3 specular = specularFactor * specularColor;
    if (dot(L,N) < 0.0)
        specular = vec3(0.0, 0.0,0.0);

    return ambientColor + diffuse + specular;
}

void main() {
    
    vec3 posC = (u_model_view * a_position).xyz; // vertex's position in camera coordinates

    v_normal = (u_normals * vec4(a_normal, 0.0f)).xyz;
    vec3 N = normalize(v_normal);

    // Variante I do V (acho que só esta é que se aplica)
    // eye is at origin in camera frame, thus V = -posC
    // (for perspective projection only)
    vec3 V  = normalize(-posC);

    vec3 result;
    for (int i = 0; i < u_n_lights; i++)
        result += calculate_light(i, N, V, posC);

    v_color = vec4(result, 1.0);
    gl_Position = u_projection * u_model_view * a_position;
}
