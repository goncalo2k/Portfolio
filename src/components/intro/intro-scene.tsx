import { Suspense, useEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';

const CAMERA_MODEL_URL = '/models/camera.glb';

// Timeline, in seconds of animation time (not wall time).
const FALL = 1.2;
const FLASH_START = FALL + 0.1;
const FLASH_UP = 0.12;
const FLASH_DOWN = 0.4;
const TURN_START = FLASH_START + 0.15;
const TURN = 0.95;
const ZOOM_START = TURN_START + TURN;
const ZOOM = 1.05;
const FADE_START = ZOOM_START + ZOOM * 0.8;
const FADE = 0.5;
export const INTRO_DURATION = FADE_START + FADE;

// A slow first frame (shader compile, model upload) must not eat the timeline.
const MAX_STEP = 1 / 30;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOutQuad = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBounce = (x: number) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
};

type SceneProps = {
    overlayRef: RefObject<HTMLDivElement | null>;
    onDone: () => void;
};

function CameraIntro({ overlayRef, onDone }: SceneProps) {
    const rig = useRef<THREE.Group>(null);
    const body = useRef<THREE.Group>(null);
    const flash = useRef<THREE.Mesh>(null);
    const elapsed = useRef(0);
    const started = useRef(false);
    const finished = useRef(false);

    const { camera, gl, scene, size } = useThree();
    const gltf = useGLTF(CAMERA_MODEL_URL);

    const model = useMemo(() => {
        const clone = gltf.scene.clone(true);
        clone.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(clone);
        const center = box.getCenter(new THREE.Vector3());
        const dims = box.getSize(new THREE.Vector3());
        const scale = dims.x > 0 ? 1.4 / dims.x : 1;
        const holder = new THREE.Group();
        clone.position.sub(center);
        // The Sketchfab export marks its only material as alpha BLEND, which turns off depth
        // writes and makes the body look see-through. The camera is solid: render it opaque.
        clone.traverse((obj) => {
            if (!(obj instanceof THREE.Mesh)) return;
            const makeOpaque = (m: THREE.Material) => {
                const mat = m.clone();
                mat.transparent = false;
                mat.opacity = 1;
                mat.depthWrite = true;
                mat.alphaTest = 0.5;
                mat.side = THREE.FrontSide;
                return mat;
            };
            obj.material = Array.isArray(obj.material) ? obj.material.map(makeOpaque) : makeOpaque(obj.material);
        });
        holder.add(clone);
        holder.scale.setScalar(scale);
        return holder;
    }, [gltf.scene]);

    const flashMat = useMemo(
        () => new THREE.MeshBasicMaterial({ color: 'white', transparent: true, opacity: 0, depthTest: false, depthWrite: false }),
        [],
    );

    const startPos = useMemo(() => new THREE.Vector3(0, 0.15, 2.6), []);
    const startTarget = useMemo(() => new THREE.Vector3(0, 0, 0), []);
    const endPos = useMemo(() => new THREE.Vector3(0, 0.05, 0.55), []);
    const endTarget = useMemo(() => new THREE.Vector3(0, 0, -1), []);
    const tmpPos = useRef(new THREE.Vector3());
    const tmpTarget = useRef(new THREE.Vector3());
    const forward = useRef(new THREE.Vector3());

    // Compile every shader before the clock starts, so the first frame is not a 3 second hitch.
    useEffect(() => {
        gl.compile(scene, camera);
        started.current = true;
    }, [gl, scene, camera]);

    useFrame((_, delta) => {
        if (!started.current || finished.current) return;
        elapsed.current += Math.min(delta, MAX_STEP);
        const t = elapsed.current;

        const fall = clamp01(t / FALL);
        let dropY = THREE.MathUtils.lerp(3.2, 0, easeOutBounce(fall));
        if (t > FALL) {
            const settle = t - FALL;
            dropY += Math.sin(settle * 9) * Math.exp(-settle * 3.2) * 0.12;
        }

        const turn = clamp01((t - TURN_START) / TURN);
        const zoom = easeInOutCubic(clamp01((t - ZOOM_START) / ZOOM));
        const idle = 1 - clamp01((t - (TURN_START - 0.15)) / 1.4);

        if (rig.current) {
            rig.current.rotation.y = Math.sin(t * 1.1) * 0.08 * idle;
            rig.current.rotation.x = Math.sin(t * 0.9) * 0.04 * idle;
        }

        if (body.current) {
            const g = body.current;
            g.position.set(0, dropY, 0);
            g.rotation.x = THREE.MathUtils.lerp(THREE.MathUtils.degToRad(-35), THREE.MathUtils.degToRad(8), easeOutCubic(fall));
            // Start facing the viewer (lens forward), turn to show the back and viewfinder.
            g.rotation.y = easeInOutCubic(turn) * Math.PI;
            g.rotation.z = Math.sin(t * 0.4) * 0.05 * (1 - zoom);
        }

        tmpPos.current.copy(startPos).lerp(endPos, zoom);
        tmpTarget.current.copy(startTarget).lerp(endTarget, zoom);
        camera.position.copy(tmpPos.current);
        camera.lookAt(tmpTarget.current);

        let flashLevel = 0;
        if (t >= FLASH_START && t < FLASH_START + FLASH_UP) flashLevel = easeInOutQuad((t - FLASH_START) / FLASH_UP);
        else if (t >= FLASH_START + FLASH_UP) flashLevel = 1 - easeInOutQuad(clamp01((t - FLASH_START - FLASH_UP) / FLASH_DOWN));
        if (flash.current) {
            const dist = 0.2;
            forward.current.set(0, 0, -1).applyQuaternion(camera.quaternion);
            flash.current.position.copy(camera.position).addScaledVector(forward.current, dist);
            flash.current.quaternion.copy(camera.quaternion);
            const fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : 45;
            const h = 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * dist;
            flash.current.scale.set(h * (size.width / size.height), h, 1);
            flashMat.opacity = flashLevel * 0.95;
        }

        const fade = clamp01((t - FADE_START) / FADE);
        if (overlayRef.current) overlayRef.current.style.opacity = String(1 - easeInOutQuad(fade));

        if (t >= INTRO_DURATION) {
            finished.current = true;
            onDone();
        }
    });

    return (
        <>
            <group ref={rig}>
                <group ref={body}>
                    <primitive object={model} />
                </group>
            </group>
            <ambientLight intensity={0.9} color="#ffe3c4" />
            <directionalLight position={[2, 3, 3]} intensity={3} color="#ffd9a6" />
            <directionalLight position={[-3, 1, -2]} intensity={1.6} color="#8fa2ff" />
            {/* Local studio lighting: no network fetch, so a blocked CDN cannot break the intro. */}
            <Environment resolution={64}>
                <Lightformer form="rect" intensity={4} color="#ffb37a" position={[0, 3, 4]} scale={[8, 3, 1]} />
                <Lightformer form="rect" intensity={0.8} color="#7f8cff" position={[-5, 1, -2]} scale={[5, 5, 1]} />
                <Lightformer form="ring" intensity={1.5} color="#ffffff" position={[3, 2, 3]} scale={2} />
            </Environment>
            <mesh ref={flash} renderOrder={999} material={flashMat}>
                <planeGeometry args={[1, 1]} />
            </mesh>
        </>
    );
}

export default function IntroScene(props: SceneProps) {
    return (
        <Canvas camera={{ position: [0, 0.15, 2.6], fov: 40 }} dpr={[1, 2]} gl={{ antialias: true, toneMappingExposure: 1.35 }}>
            <Suspense fallback={null}>
                <CameraIntro {...props} />
            </Suspense>
        </Canvas>
    );
}
