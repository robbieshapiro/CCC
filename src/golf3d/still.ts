// The course held still behind the swing meter (Dec 30, 2026, Robbie: "With new graphics it feels a little choppy").
// Drawing the whole course is nearly all the work in a frame, and while the meter's up nothing in it needs to change. So
// it's drawn once without the golfer and kept, with how far off each point is; then each frame lays that picture down and
// draws only the golfer (and any rain or snow) over it, correctly behind whatever stands in front of them.
import * as THREE from 'three';

const LIVE = 1; // the layer for what's still drawn every frame

export class Still {
  // 0: the course is live. 1: its picture is taken. 2: its depth is too, and frames are cheap from here
  stage: 0 | 1 | 2 = 0;
  // this device can't keep the depth: the course stays live
  broken = false;
  private picture: THREE.FramebufferTexture | null = null;
  private depth: THREE.WebGLRenderTarget | null = null;
  private live: THREE.Object3D[] = [];
  private size = new THREE.Vector2();
  private sheet = new THREE.Scene();
  private flat = new THREE.Camera();
  private mat = new THREE.ShaderMaterial({
    uniforms: { uPic: { value: null }, uDepth: { value: null } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
    // the picture is already toned and in the screen's colours: it goes down as it is, point for point
    fragmentShader: `uniform sampler2D uPic; uniform highp sampler2D uDepth;
      void main() { ivec2 p = ivec2(gl_FragCoord.xy); gl_FragColor = vec4(texelFetch(uPic, p, 0).rgb, 1.); gl_FragDepth = texelFetch(uDepth, p, 0).r; }`,
    depthFunc: THREE.AlwaysDepth,
    toneMapped: false,
  });

  constructor(private r: THREE.WebGLRenderer) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const m = new THREE.Mesh(g, this.mat);
    m.frustumCulled = false;
    this.sheet.add(m);
    // built now, not on the first swing
    r.compile(this.sheet, this.flat);
  }

  // One frame of a held course. The first two each cost about what an ordinary frame does (the picture, then the depth).
  draw(scene: THREE.Scene, camera: THREE.Camera, live: (THREE.Object3D | null)[]) {
    const r = this.r;
    if (this.stage === 0) this.fit();
    const shadows = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    if (this.stage === 0) {
      this.live = live.filter((o) => !!o);
      // the lights shine on both layers (a different set of lights would mean building every shader again)
      scene.traverse((o) => (o as THREE.Light).isLight && o.layers.enable(LIVE));
      for (const o of this.live) o.traverse((c) => !(c as THREE.Light).isLight && c.layers.set(LIVE));
      r.render(scene, camera);
      r.copyFramebufferToTexture(this.picture!);
      this.over(scene, camera);
      this.stage = 1;
    } else {
      if (this.stage === 1) {
        r.setRenderTarget(this.depth);
        r.render(scene, camera);
        r.setRenderTarget(null);
        this.stage = 2;
      }
      r.render(this.sheet, this.flat);
      this.over(scene, camera);
    }
    r.shadowMap.autoUpdate = shadows;
  }

  private over(scene: THREE.Scene, camera: THREE.Camera) {
    const r = this.r;
    r.autoClear = false;
    camera.layers.set(LIVE);
    r.render(scene, camera);
    camera.layers.set(0);
    r.autoClear = true;
  }

  // back to the live course
  end() {
    if (!this.stage) return;
    this.stage = 0;
    for (const o of this.live) o.traverse((c) => !(c as THREE.Light).isLight && c.layers.set(0));
    this.live = [];
  }

  // Room for the picture at the screen's size; the engine asks for it while you line up, so the swing doesn't wait for it
  fit() {
    const { x: w, y: h } = this.r.getDrawingBufferSize(this.size);
    if (this.picture?.image.width === w && this.picture.image.height === h) return;
    this.free();
    this.picture = new THREE.FramebufferTexture(w, h);
    const d = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    // only its depth is read. Marked as if it were the screen, so the course is drawn with the shaders it already has:
    // three.js builds every one again for an ordinary target, which would stall the swing
    (d as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
    d.texture.colorSpace = this.r.outputColorSpace;
    this.depth = d;
    // asked once a size, as asking makes the phone stop and answer
    this.r.setRenderTarget(d);
    const gl = this.r.getContext();
    this.broken = gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE;
    this.r.setRenderTarget(null);
    this.mat.uniforms.uPic.value = this.picture;
    this.mat.uniforms.uDepth.value = d.depthTexture;
  }

  private free() {
    this.picture?.dispose();
    this.depth?.depthTexture?.dispose();
    this.depth?.dispose();
    this.picture = this.depth = null;
  }

  dispose() {
    this.end();
    this.free();
    this.mat.dispose();
  }
}
