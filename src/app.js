/**
 *  @author Gonçalo Mourão
 *  @author Gustavo Sousa
 */
import { buildProgramFromSources, loadShadersFromURLS, setupWebGL } from '../libs/utils.js';
import { length, flatten, inverse, mult, normalMatrix, perspective, lookAt, vec4, vec3, vec2, subtract, add, scale, rotate, normalize } from '../libs/MV.js';

import * as dat from '../libs/dat.gui.module.js';

import * as BUNNY from '../libs/objects/bunny.js';
import * as COW from '../libs/objects/cow.js';
import * as CUBE from '../libs/objects/cube.js';
import * as CYLINDER from '../libs/objects/cylinder.js';
import * as PYRAMID from '../libs/objects/pyramid.js';
import * as SPHERE from '../libs/objects/sphere.js';
import * as TORUS from '../libs/objects/torus.js';

import * as STACK from '../libs/stack.js';

async function loadJSON(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to load ${url}: ${response.statusText}`);
    }
    return await response.json();
}

const objects = await loadJSON('./objects/objects.json');
const lights = await loadJSON('./objects/luzes.json');
const cameraFile = await loadJSON('./objects/camera.json');

const heli = document.getElementById('heli');
heli.volume = 0.5;

function setup(shaders) {
    const canvas = document.getElementById('gl-canvas');
    const gl = setupWebGL(canvas);

    BUNNY.init(gl);
    COW.init(gl);
    CUBE.init(gl);
    CYLINDER.init(gl);
    PYRAMID.init(gl);
    SPHERE.init(gl);
    TORUS.init(gl);

    const program = buildProgramFromSources(gl, shaders['gouraud.vert'], shaders['gouraud.frag']);
    const phongProgram = buildProgramFromSources(gl, shaders['phong.vert'], shaders['phong.frag']);
    const light_program_g = buildProgramFromSources(gl, shaders['gouraud.vert'], shaders['light_shader.frag']);
    const light_program_p = buildProgramFromSources(gl, shaders['phong.vert'], shaders['light_shader.frag']);
    let currentProgram = program;
    let light_program = light_program_g;

    // Camera
    let camera = cameraFile.camera;  

    let options = {
        animation: false,
        heli: false,
        wireframe: false,
        backface: true,
        zbuffer: true,
        viewLights: true
    }

    // Top left folder
    const objectGUI = new dat.GUI(); 
    objectGUI.domElement.id = "object-gui";
    let current = objects.object;

    objectGUI.add(current, "primitive", ["COW", "BUNNY", "CUBE", "CYLINDER", "PYRAMID", "SPHERE", "TORUS"] ).listen().onChange(function (v) {
        current.primitive = v;
    });

    const transformGui = objectGUI.addFolder("transform");

    /**
     * Gui for the position of the object
     */
    const positionGui = transformGui.addFolder("position");
    positionGui.add(current.trans, "x").min(-objects.floor.scale.x/2).max(objects.floor.scale.x/2).step(0.05).listen().onChange(function (v) {
        current.trans.x = v;
    });
    positionGui.add(current.trans, "y").step(0.05).listen().domElement.style.pointerEvents = "none";
    positionGui.add(current.trans, "z").min(-objects.floor.scale.z/2).max(objects.floor.scale.z/2).step(0.05).listen().onChange(function (v) {
        current.trans.z = v;
    });

    /**
     * Gui for the rotation of the object
     */
    const rotationGui = transformGui.addFolder("rotation");
    rotationGui.add(current.rotate, "x").step(0.05).listen().domElement.style.pointerEvents = "none";
    rotationGui.add(current.rotate, "y").min(-360).max(360).step(0.05).listen().onChange(function (v) {
        current.rotate.y = v;
    });
    rotationGui.add(current.rotate, "z").step(0.05).listen().domElement.style.pointerEvents = "none";
    
    /**
     * Gui for the scale of the object
     */
    const scaleGui = transformGui.addFolder("scale");
    scaleGui.add(current.scale, "x").min(0.1).max(5).step(0.05).listen().onChange(function (v) {
        current.scale.x = v;
    });
    scaleGui.add(current.scale, "y").min(0.1).max(5).step(0.05).listen().onChange(function (v) {
        current.scale.y = v;
    });
    scaleGui.add(current.scale, "z").min(0.1).max(5).step(0.05).listen().onChange(function (v) {
        current.scale.z = v;
    });

    /**
     * Gui for the material of the object
     */
    const materialGui = objectGUI.addFolder("material");
    materialGui.add(current.material, "shader", ["Gouraud", "Phong"]).listen().onChange(function (v) {
        if (v === "Gouraud") {
            currentProgram = program;
            light_program = light_program_g;
        } else {
            currentProgram = phongProgram;
            light_program = light_program_p;
        }
    });
    materialGui.addColor(current.material, "ka").listen();
    materialGui.addColor(current.material, "kd").listen();
    materialGui.addColor(current.material, "ks").listen();
    materialGui.add(current.material, "shininess").min(1).max(250).step(0.05).listen();

    // Top right folder
    const gui = new dat.GUI();

    const optionsGui = gui.addFolder("options");
    optionsGui.add(options, "animation");
    optionsGui.add(options, "heli").listen().onChange(function (v) {
        if (heli.paused) {
            heli.play();
        }
        else {
            heli.pause();
        }
    });
    optionsGui.add(options, "wireframe");
    optionsGui.add(options, "backface");
    optionsGui.add(options, "zbuffer");
    optionsGui.add(options, "viewLights");

    const cameraGui = gui.addFolder("camera");

    cameraGui.add(camera, "fovy").min(1).max(179).step(1).listen();
    cameraGui.add(camera, "aspect").min(0).max(10).step(0.01).listen().domElement.style.pointerEvents = "none";

    cameraGui.add(camera, "near").min(0.1).max(20).step(0.01).listen().onChange(function (v) {
        camera.near = Math.min(camera.far - 0.5, v);
    });

    cameraGui.add(camera, "far").min(0.1).max(20).step(0.01).listen().onChange(function (v) {
        camera.far = Math.max(camera.near + 0.5, v);
    });

    const eye = cameraGui.addFolder("eye");
    eye.add(camera.eye, 0).step(0.05).listen().domElement.style.pointerEvents = "none";
    eye.add(camera.eye, 1).step(0.05).listen().domElement.style.pointerEvents = "none";
    eye.add(camera.eye, 2).step(0.05).listen().domElement.style.pointerEvents = "none";

    const at = cameraGui.addFolder("at");
    at.add(camera.at, 0).step(0.05).listen().domElement.style.pointerEvents = "none";
    at.add(camera.at, 1).step(0.05).listen().domElement.style.pointerEvents = "none";
    at.add(camera.at, 2).step(0.05).listen().domElement.style.pointerEvents = "none";

    const up = cameraGui.addFolder("up");
    up.add(camera.up, 0).step(0.05).listen().domElement.style.pointerEvents = "none";
    up.add(camera.up, 1).step(0.05).listen().domElement.style.pointerEvents = "none";
    up.add(camera.up, 2).step(0.05).listen().domElement.style.pointerEvents = "none";

    const lightsGui = gui.addFolder("lights");

    /**
     * World light gui
     */
    let worldLight = lights.world_light;
    const worldLightGui = lightsGui.addFolder("world light");
    worldLightGui.add(worldLight.trans, "x").listen();
    worldLightGui.add(worldLight.trans, "y").listen();
    worldLightGui.add(worldLight.trans, "z").listen();
    worldLightGui.addColor(worldLight, "ambient").listen()
    worldLightGui.addColor(worldLight, "diffuse").listen();
    worldLightGui.addColor(worldLight, "specular").listen();
    worldLightGui.add(worldLight, "directional");
    worldLightGui.add(worldLight, "active");
    
    /**
     * Object light gui
     */
    let objectLight = lights.object_light;
    const objectLightGui = lightsGui.addFolder("object light");
    objectLightGui.add(objectLight.trans, "x").listen();
    objectLightGui.add(objectLight.trans, "y").listen();
    objectLightGui.add(objectLight.trans, "z").listen(); 
    objectLightGui.addColor(objectLight, "ambient").listen();
    objectLightGui.addColor(objectLight, "diffuse").listen();
    objectLightGui.addColor(objectLight, "specular").listen();
    objectLightGui.add(objectLight, "directional");
    objectLightGui.add(objectLight, "active");

    /**
     * Camera light gui
     */
    let cameraLight = lights.cam_light;
    const cameraLightGui = lightsGui.addFolder("camera light");
    cameraLightGui.add(cameraLight.trans, "x").listen();
    cameraLightGui.add(cameraLight.trans, "y").listen();
    cameraLightGui.add(cameraLight.trans, "z").listen();
    cameraLightGui.addColor(cameraLight, "ambient").listen();
    cameraLightGui.addColor(cameraLight, "diffuse").listen();
    cameraLightGui.addColor(cameraLight, "specular").listen();
    cameraLightGui.add(cameraLight, "directional");
    cameraLightGui.add(cameraLight, "active");


    // matrices
    let mView, mProjection;

    let down = false;
    let lastX, lastY;

    gl.clearColor(0.07, 0.05, 0.05, 1.0);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE); // gl.cullFace(gl.BACK) by default

    resizeCanvasToFullWindow();

    window.addEventListener('resize', resizeCanvasToFullWindow);

    window.addEventListener('wheel', function (event) {


        if (!event.altKey && !event.metaKey && !event.ctrlKey) { // Change fovy
            const factor = 1 - event.deltaY / 1000;
            camera.fovy = Math.max(1, Math.min(100, camera.fovy * factor));
        }
        else if (event.metaKey || event.ctrlKey) {
            // move camera forward and backwards (shift)

            const offset = event.deltaY / 1000;

            const dir = normalize(subtract(camera.at, camera.eye));

            const ce = add(camera.eye, scale(offset, dir));
            const ca = add(camera.at, scale(offset, dir));

            // Can't replace the objects that are being listened by dat.gui, only their properties.
            camera.eye[0] = ce[0];
            camera.eye[1] = ce[1];
            camera.eye[2] = ce[2];

            if (event.ctrlKey) {
                camera.at[0] = ca[0];
                camera.at[1] = ca[1];
                camera.at[2] = ca[2];
            }
        }
    });

    function inCameraSpace(m) {
        const mInvView = inverse(mView);

        return mult(mInvView, mult(m, mView));
    }

    function updateModelView(glProgram){
        gl.uniformMatrix4fv(gl.getUniformLocation(glProgram, "u_model_view"), false, flatten(STACK.modelView()));
        gl.uniformMatrix4fv(gl.getUniformLocation(glProgram, "u_normals"), false, flatten(normalMatrix(STACK.modelView())));
    }

    canvas.addEventListener('mousemove', function (event) {
        if (down) {
            const dx = event.offsetX - lastX;
            const dy = event.offsetY - lastY;

            if (dx != 0 || dy != 0) {
                // Do something here...

                const d = vec2(dx, dy);
                const axis = vec3(-dy, -dx, 0);

                const rotation = rotate(0.5 * length(d), axis);

                let eyeAt = subtract(camera.eye, camera.at);
                eyeAt = vec4(eyeAt[0], eyeAt[1], eyeAt[2], 0);
                let newUp = vec4(camera.up[0], camera.up[1], camera.up[2], 0);

                eyeAt = mult(inCameraSpace(rotation), eyeAt);
                newUp = mult(inCameraSpace(rotation), newUp);

                console.log(eyeAt, newUp);

                camera.eye[0] = camera.at[0] + eyeAt[0];
                camera.eye[1] = camera.at[1] + eyeAt[1];
                camera.eye[2] = camera.at[2] + eyeAt[2];

                camera.up[0] = newUp[0];
                camera.up[1] = newUp[1];
                camera.up[2] = newUp[2];

                lastX = event.offsetX;
                lastY = event.offsetY;
            }

        }
    });

    canvas.addEventListener('mousedown', function (event) {
        down = true;
        lastX = event.offsetX;
        lastY = event.offsetY;
    });

    canvas.addEventListener('mouseup', function (event) {
        down = false;
    });

    window.requestAnimationFrame(render);

    function resizeCanvasToFullWindow() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        camera.aspect = canvas.width / canvas.height;

        gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function getPrimitive(primitive) {
        switch (primitive) {
            case "BUNNY":
                return BUNNY;
            case "COW":
                return COW;
            case "CUBE":
                return CUBE;
            case "CYLINDER":
                return CYLINDER;
            case "PYRAMID":
                return PYRAMID;
            case "SPHERE":
                return SPHERE;
            case "TORUS":
                return TORUS;
        }
    }

    function applyTransformation(obj) {
            for (let transformation in obj) {
                let i = obj[transformation];
                switch (transformation) {
                    case 'trans':
                        STACK.multTranslation([i.x, i.y, i.z])
                        break;
                    case 'rotate':
                        STACK.multRotationX(i.x)
                        STACK.multRotationY(i.y)
                        STACK.multRotationZ(i.z)
                        break;
                    case 'scale':
                        STACK.multScale([i.x, i.y, i.z])
                        break;
                }
            }
    }

    function rotateLight(light) {
        let pos = vec4([light.trans.x, light.trans.y, light.trans.z], 0);
        let rotation = rotate(light.rotate_speed, [light.rotate.x, light.rotate.y, light.rotate.z])
        pos = mult(rotation, pos);
        light.trans.x = pos[0];
        light.trans.y = pos[1];
        light.trans.z = pos[2]; 
    }

    function drawFloor() {
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_material.Ka"), flatten(normalizeColor(objects.floor.material.ka)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_material.Kd"), flatten(normalizeColor(objects.floor.material.kd)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_material.Ks"), flatten(normalizeColor(objects.floor.material.ks)));
        gl.uniform1f(gl.getUniformLocation(currentProgram, "u_material.shininess"), objects.floor.material.shininess);
        let floorPrimitive = getPrimitive(objects.floor.primitive);
        applyTransformation(objects.floor);
        updateModelView(currentProgram);
        floorPrimitive.draw(gl, currentProgram, options.wireframe ? gl.LINES : gl.TRIANGLES);
    }

    function drawWorldLightSphere() {
        if (options.animation) {
            rotateLight(worldLight);
        }

        applyTransformation(worldLight);
        
        gl.uniform3fv(gl.getUniformLocation(light_program, "u_base_color"), normalizeColor(worldLight.diffuse));
        gl.uniformMatrix4fv(gl.getUniformLocation(light_program, "u_model_view"), false, flatten(STACK.modelView()));
        updateModelView(light_program);

        SPHERE.draw(gl, light_program, options.wireframe ? gl.LINES : gl.TRIANGLES);
    }

    function drawObjectLightSphere() {

        if (options.animation) {
            rotateLight(objectLight);
        }

        applyTransformation(objectLight);
        
        gl.uniform3fv(gl.getUniformLocation(light_program, "u_base_color"), normalizeColor(objectLight.diffuse));
        gl.uniformMatrix4fv(gl.getUniformLocation(light_program, "u_model_view"), false, flatten(STACK.modelView()));
        
        SPHERE.draw(gl, light_program, options.wireframe ? gl.LINES : gl.TRIANGLES);
    }

    // precisamos de desenhar a esfera da câmara também
    function drawCameraLightSphere() {
        applyTransformation(cameraLight);
        
        gl.uniform3fv(gl.getUniformLocation(light_program, "u_base_color"), normalizeColor(cameraLight.diffuse));
        gl.uniformMatrix4fv(gl.getUniformLocation(light_program, "u_model_view"), false, flatten(STACK.modelView()));
        
        SPHERE.draw(gl, light_program, options.wireframe ? gl.LINES : gl.TRIANGLES);
    }

    function animateStuff() {
        if (options.heli) {
            if (current.trans.y < 5) {
                current.trans.y += 0.002;
            }
            current.scale.x = 4;
            current.rotate.y += 100;
        }
        if (!options.heli) {
            current.trans.y = 0;
        }
    }

    function drawObject() {
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_material.Ka"), flatten(normalizeColor(current.material.ka)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_material.Kd"), flatten(normalizeColor(current.material.kd)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_material.Ks"), flatten(normalizeColor(current.material.ks)));
        gl.uniform1f(gl.getUniformLocation(currentProgram, "u_material.shininess"), current.material.shininess);
        applyTransformation(current);
        animateStuff();
        updateModelView(currentProgram);
        let toDraw = getPrimitive(current.primitive);
        toDraw.draw(gl, currentProgram, options.wireframe ? gl.LINES : gl.TRIANGLES);
    }

    function draw_object_and_floor() {
        STACK.pushMatrix();
            drawFloor();
        STACK.popMatrix();
        STACK.pushMatrix();
            drawObject(); 
        STACK.popMatrix();
    }

    function draw_lights() {
        STACK.pushMatrix();
            drawWorldLightSphere();
        STACK.popMatrix();

        // object light and main object share a translation
        STACK.pushMatrix();
            STACK.multTranslation([current.trans.x, current.trans.y, current.trans.z]);
            drawObjectLightSphere();
        STACK.popMatrix();
        STACK.loadIdentity();
        drawCameraLightSphere();
    }

    function normalizeColor(color) {
        return color.map(value => value / 255.0)
    }

    /**
     * estas 3 funçoes definem que informação passar aos shaders
     * tendo em conta se a luz em causa está ativa ou não
     * 
     * se estiver ativa, passa os uniformes que estão definidos
     * por enquanto na função abaixo;
     * se nao estiver ativa, passa todas as informações como 0
     */
    function world_light_info(i) {
        gl.uniform4fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].pos"), flatten(mult(mView, [worldLight.trans.x, worldLight.trans.y, worldLight.trans.z, worldLight.directional ? 0 : 1])));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].Ia"), flatten(normalizeColor(worldLight.ambient)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].Id"), flatten(normalizeColor(worldLight.diffuse)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].Is"), flatten(normalizeColor(worldLight.specular)));
    }

    function object_light_info(i) {
        gl.uniform4fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].pos"), flatten(mult(STACK.modelView(), [objectLight.trans.x, objectLight.trans.y, objectLight.trans.z, objectLight.directional ? 0 : 1])));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].Ia"), flatten(normalizeColor(objectLight.ambient)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].Id"), flatten(normalizeColor(objectLight.diffuse)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].Is"), flatten(normalizeColor(objectLight.specular)));
    }

    function camera_light_info(i) {
        gl.uniform4fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].pos"), flatten([cameraLight.trans.x, cameraLight.trans.y, cameraLight.trans.z, cameraLight.directional ? 0 : 1]));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].Ia"), flatten(normalizeColor(cameraLight.ambient)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].Id"), flatten(normalizeColor(cameraLight.diffuse)));
        gl.uniform3fv(gl.getUniformLocation(currentProgram, "u_light["+i+"].Is"), flatten(normalizeColor(cameraLight.specular)));
    }

    function lights_info(num_lights) {
        let i = 0;
        while (i < num_lights) {
            if (worldLight.active) {
                world_light_info(i);
                i++; 
            }
            if (objectLight.active) {
                object_light_info(i);
                i++;
            }
            if (cameraLight.active) {
                camera_light_info(i);
                i++;
            }
        }
    }
    
    function update_num_lights_active() {
        let num_lights = 0;
        if (worldLight.active)
            num_lights++;
        if (objectLight.active)
            num_lights++;
        if (cameraLight.active)
            num_lights++;
        return num_lights;
    }
    
    function render(time) {
        window.requestAnimationFrame(render);

        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        options.zbuffer ? gl.enable(gl.DEPTH_TEST) : gl.disable(gl.DEPTH_TEST);
        options.backface ? gl.enable(gl.CULL_FACE) : gl.disable(gl.CULL_FACE);

        gl.useProgram(currentProgram);

        mView = lookAt(camera.eye, camera.at, camera.up);
        STACK.loadMatrix(mView);
        

        // update the projectin matrix (last line is updateProjection)
        mProjection = perspective(camera.fovy, camera.aspect, camera.near, camera.far);
        gl.uniformMatrix4fv(gl.getUniformLocation(currentProgram, "u_projection"), false, flatten(mProjection));
       
        let num_lights = update_num_lights_active();
        gl.uniform1i(gl.getUniformLocation(currentProgram, "u_n_lights"), num_lights);

        draw_object_and_floor();
        lights_info(num_lights);

        if (options.viewLights) {
            gl.useProgram(light_program);
            gl.uniformMatrix4fv(gl.getUniformLocation(light_program, "u_projection"), false, flatten(mProjection));
            draw_lights();
        }
    }
}

const urls = ['gouraud.vert', 'gouraud.frag', 'light_shader.vert', 'light_shader.frag', 'phong.vert', 'phong.frag'];

loadShadersFromURLS(urls).then(shaders => setup(shaders));