import { pavement } from "./pavement"
import { leafMaps } from "./canopy"
import * as THREE from "three"
import { rise } from "./content"

// One repeatable sheet. The channels hold pigment wash, timber and block-printed
// wallpaper respectively. Sample in surface space to keep marks fixed on moving props.
function makePaper() {
  const n = 512
  let seed = 93
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = n
  const c = canvas.getContext("2d")!
  c.fillStyle = "#808080"
  c.fillRect(0, 0, n, n)
  for (let i = 0; i < 660; i++) {
    const y = rand() * n,
      x = rand() * n,
      w = rand() * 330,
      del = rand() * 7 - 3
    c.strokeStyle = rand() < 0.62 ? "rgba(128,12,128,.55)" : "rgba(128,250,128,.55)"
    c.lineWidth = rand() * 2 + 0.5
    for (const offset of [0, -n]) {
      c.beginPath()
      c.moveTo(x + offset, y)
      c.bezierCurveTo(x + offset + w * 0.32, y + del, x + offset + w * 0.55, y - del, x + offset + w, y + del)
      c.stroke()
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = rand() * n,
      y = rand() * n
    for (let j = 1; j <= 5; j++) {
      c.strokeStyle = "rgba(128,21,128,.65)"
      c.beginPath()
      c.ellipse(x, y, j * 7, j * 1.62, 0, 0, Math.PI * 2)
      c.stroke()
    }
  }
  const data = c.getImageData(0, 0, n, n).data
  c.fillStyle = "#777"
  c.fillRect(0, 0, n, n)
  for (let i = 0; i < 6; i++)
    for (let j = -1; j < 6; j++) {
      const x = ((i + 0.5) * n) / 6,
        y = ((j + 0.5 + 0.5 * (i % 2)) * n) / 6
      c.fillStyle = "#4f4f4f"
      c.fillRect(x - 40, y - 43, 4, 87)
      c.fillRect(x - 1, y - 25, 2, 55)
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          c.beginPath()
          c.ellipse(x + s * (k === 2 ? 14 : 9), y + k * 16 - 19, 5, 12, s * 0.8, 0, Math.PI * 2)
          c.fillStyle = k === 2 ? "#383838" : "#ddd"
          c.fill()
        }
        c.fillStyle = "#eee"
        c.fillRect(x + s * 27, y - 9, 3, 3)
      }
    }
  const print = c.getImageData(0, 0, n, n).data
  const layers = [4, 16, 64, 256].map((w) => ({
    w,
    grid: Float32Array.from({ length: w * w }, () => rand() - 0.5),
  }))
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let wash = (rand() - 0.5) * 95
      for (const { w, grid } of layers) {
        const u = (x * w) / n,
          v = (y * w) / n,
          i = Math.floor(u),
          j = Math.floor(v),
          a = u - i,
          b = v - j
        const row = (r: number) => grid[r * w + i] * (1 - a) + grid[r * w + ((i + 1) % w)] * a
        wash += (row(j) * (1 - b) + row((j + 1) % w) * b) * 51
      }
      const k = (y * n + x) * 4
      data[k] = 128 + wash
      data[k + 2] = print[k]
    }
  const tex = new THREE.DataTexture(new Uint8Array(data.buffer), n, n)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.minFilter = THREE.LinearMipMapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}

export const lighting = {
  reveal: { value: 1 },
  siege: { value: 0 },
  evening: { value: 0 },
  lampStrength: {value:1},
  bulb: { value: new THREE.Vector3() },
  sight: { value: new THREE.Vector2(1, 1) },
  eye: { value: new THREE.Vector3() },
  fog: {value:new THREE.Vector3(1000,1001,0)},
  cameraEye: {value:new THREE.Vector3()},
  heroLift: {value:0},
  asphalt: { value: null as THREE.CanvasTexture | null },
  paper: { value: null as THREE.DataTexture | null },
}
export const finish = {
  wash: 0,
  timber: 1,
  print: 2,
  weave: 3,
  glass: 4,
  brass: 5,
  flame: 6,
  grass: 7,
  slate: 8,
  bark: 9,
  shingle: 10,
  road: 14,
}
export function painted(soft: boolean,occlusion=false) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true })
  m.customProgramCacheKey = () => (soft ? "etch" : "block")+(occlusion?":occlusion":"")
  m.onBeforeCompile = (s) => {
    lighting.paper.value ??= makePaper()
    lighting.asphalt.value ??= pavement()
    const [maple, birch, needle] = leafMaps()
    Object.assign(s.uniforms, lighting, {
      maple: { value: maple },
      birch: { value: birch },
      needle: { value: needle },
    })
    const vary =
      "varying float architecture; varying vec3 room; varying vec4 mark; varying vec2 panel; varying float loft;\n"
    s.vertexShader =
      vary +
      "attribute vec4 stroke;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      room=(modelMatrix*vec4(position,1.)).xyz;
      loft=float(abs(modelMatrix[3].y-${rise.toFixed(2)})<.0001);
      architecture=float(length(modelMatrix[3].xz)<.001);
      mark=stroke;
      panel=uv;
    `,
      )
    s.fragmentShader =
      vary +
      `
    uniform sampler2D paper,maple,birch,needle,asphalt;
    uniform float reveal,evening,siege;
    uniform float lampStrength; uniform vec3 bulb,eye;
    uniform vec2 sight;
    uniform vec3 fog,cameraEye;
    uniform float heroLift;
    float pool(vec3 d){return 1./(1.+dot(d,d)*1.4);}
    float pane(vec2 p){
      vec2 uv=abs(p);
      vec2 grid=abs(fract(p*vec2(1.55,.68))-.5);
      return (1.-smoothstep(.91,1.02,uv.x))*(1.-smoothstep(1.71,1.91,uv.y))*smoothstep(.018,.066,min(grid.x,grid.y));
    }
    ` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      // The open side of the dollhouse sweeps back to front while climbing.
      if(loft>.5){
        float nearSide=room.x-1.5;
        // Retract the gallery on the camera side first. The far rail and the
        // landing remain visible much longer than the deck in front of the hero.
        float side=smoothstep(.12,.68,nearSide);
        float boundary=room.z+abs(nearSide)*.43+side*3.;
        float limit=mix(-9.,1.,smoothstep(.04,.59,reveal))+15.*smoothstep(.69,1.,reveal);
        float fade=(limit-boundary)*.65+.5;
        float along=room.y-eye.y;
        vec2 projected=room.xz-eye.xz-sight*max(0.,along-.78);
        float guard=length(projected*vec2(1.,.74));
        if(along>.03 && nearSide>.28 && (nearSide>.63 || room.z< -2.37) && (abs(eye.x-1.5)<1.1 && eye.z<.98 && eye.z> -4.4))fade=min(fade,smoothstep(.86,1.37,guard));
        if(fade<1. && fade<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
      }
      // Open a view through architecture along the live camera ray. Exclude the
      // character and tools, including at the house origin.
      if(architecture>.5 && room.y>eye.y+.14){
        vec2 toward=room.xz-eye.xz;
        float h=clamp(room.y-eye.y-dot(toward,sight)/max(dot(sight,sight),.01),.23,1.82);
        vec2 gap=toward-sight*(room.y-eye.y-h);
        float cut=smoothstep(.71,1.56,length(gap));
        if(dot(toward,sight)>.075 && cut<fract(dot(gl_FragCoord.xy,vec2(.517,.391))))discard;
      }
      float surface=mark.z;
      if(surface==16.){
        vec2 delta=room.xz-eye.xz;
        float floorY=room.y>3.18?3.2:0.;
        float nearWall=dot(delta,sight);
        if(nearWall>0. && room.y>floorY+.84 && nearWall<23. && abs(eye.x)<10.2&&abs(eye.z)<7.2)discard;
        surface=2.;
      }
      ${occlusion?`
      if(fog.z>.2){
        vec3 center=eye+vec3(0.,1.05+heroLift,0.);
        vec3 ray=cameraEye-center;
        float along=dot(room-center,ray)/max(.01,dot(ray,ray));
        vec3 gap=room-center-ray*clamp(along,0.,1.);
        float cut=smoothstep(.88,1.65,length(gap*vec3(1.,.55,1.)));
        if(along>.015 && along<1.02 && cut<fract(dot(gl_FragCoord.xy,vec2(.381,.721))))discard;
      }
      `:''}
      // Open a sightline through the window head and the near jamb as a
      // walker reaches the glass. The sill, barricade and collision remain.
      if(siege>0. && room.x> -10.24 && room.x< -9.68 && room.y>1.15){
        float gap=abs(room.z-4.42);
        float clear=siege*(1.-smoothstep(1.05,1.76,gap))*smoothstep(1.15,1.69,room.y);
        if(clear>fract(dot(gl_FragCoord.xy,vec2(.517,.391))))discard;
      }
      if(surface==2. && room.y>eye.y+.46 && dot(room.xz-eye.xz,sight)>0.){
        vec2 across=room.xz-eye.xz-sight*max(0.,room.y-eye.y-.71);
        if(length(across)<1.14)discard;
      }
      if(surface==15.){
        vec2 occluder=room.xz-eye.xz-sight*max(0.,room.y-eye.y-.81);
        if(room.y>eye.y+.36 && length(occluder)<1.17)discard;
      }
      if(surface>=11. && surface<14.){
        vec4 leaves=surface==11.?texture2D(maple,panel):(surface==12.?texture2D(birch,panel):texture2D(needle,panel));
        if(leaves.a<.39)discard;
        diffuseColor.rgb*=(leaves.rgb*2.54+.26);
      }
      if((surface>=11.&&surface<14.)||surface==9.){
        float dy=room.y-eye.y-.85;
        float distanceToHero=length(room.xz-eye.xz-dy*sight);
        if(dy>-.64 && smoothstep(.4,1.94,distanceToHero)+.11<fract(dot(gl_FragCoord.xy,vec2(.381,.721))))discard;
        if(fog.z>.25){
          vec3 hero=eye+vec3(0.,1.06,0.);
          vec3 ray=cameraEye-hero;
          float along=dot(room-hero,ray)/max(.01,dot(ray,ray));
          vec3 gap=room-hero-ray*clamp(along,0.,1.);
          float cut=smoothstep(.65,1.8,length(gap*vec3(1.,.55,1.)));
          if(along>0. && along<1.1 && cut<fract(dot(gl_FragCoord.xy,vec2(.381,.721))))discard;
        }
      }
      vec2 uv=mark.xy;
      vec3 pigment=texture2D(paper,uv*.54).rgb-.5;
      vec2 edge=min(panel,1.-panel)/max(fwidth(panel),vec2(.00001));
      float rim=mark.w*(1.-smoothstep(.0,1.15,min(edge.x,edge.y)));
      float grain=pigment.r*.92;
      ${
        soft
          ? `
      if(surface==14.){diffuseColor.rgb=texture2D(asphalt,room.xz*.125).rgb*1.18;}else if(surface==1. || surface==9.){
        grain+=pigment.g*.95+texture2D(paper,uv*vec2(.27,1.2)).g*.46-.23;
      } else if(surface==2.){
        grain+=pigment.b*1.58;
      } else if(surface==3.||surface==16.||surface==17.){
        vec2 stitch=texture2D(paper,uv*1.4).rg+texture2D(paper,uv.yx*1.4).rg-1.;
        grain+=dot(stitch,vec2(.24,.57))+.095*sin(uv.x*91.)*cos(uv.y*91.);
        if(surface==16.){
          vec2 seam=abs(fract(vec2(uv.x+uv.y,uv.x-uv.y)*2.8)-.5);
          grain-=.48*smoothstep(.38,.5,max(seam.x,seam.y));
          grain+=.12*sin(uv.x*31.+sin(uv.y*8.));
        }
        if(surface==17.){
          vec2 loc=panel-.5;
          float d=length(loc);
          float angle=atan(loc.x,loc.y);
          float braid=sin(d*74.+sin(angle*42.)*.93);
          grain+=.32*braid;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.051,.043),.42+.19*cos(angle*14.));
        }
      } else if(surface==7.){
        vec3 moss=texture2D(paper,uv*.087).rgb-.5;
        grain+=moss.r*.99+pigment.r*.6;
        diffuseColor.rgb+=vec3(.099,.04,.006)*max(0.,moss.r*3.4);
      } else if(surface==8.||surface==10.){
        vec2 course=uv*(surface==10.?vec2(2.33,3.9):vec2(.72,.61));
        course.x+=.5*mod(floor(course.y),2.);
        vec2 gap=abs(fract(course+pigment.r*.04)-.5);
        grain+=.23*sin(dot(floor(course),vec2(373.,43.)))-.5*smoothstep(.446,.506,max(gap.x,gap.y));
      } else if(surface==4.){
        grain+=.16*sin(uv.x*14.+uv.y*6.)+.22*uv.y;
      } else if(surface==5.){
        grain+=.3*cos(uv.x*11.+uv.y*9.);
      }
      diffuseColor.rgb*=max(.19,1.+grain-rim*.67);
      `
          : ""
      }
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      vec3 local=room-vec3(0.,loft*${rise.toFixed(2)},0.);
      vec3 light=vec3(1.,.49,.15);
      if(surface==6.)outgoingLight+=vec3(1.25,.51,.072);
      if(surface==4.)outgoingLight+=vec3(.16,.27,.32)*(.85-evening*.56);
      if(surface==5.)outgoingLight+=light*.12;
      ${
        soft
          ? `
      outgoingLight*=vec3(.86,.827,.83);
      float distWall=min(10.-abs(room.x),7.-abs(room.z));
      if(distWall>-.18){
        float ground=1.-smoothstep(.04,.67,abs(local.y));
        outgoingLight*=1.-.54*ground*(1.-smoothstep(-.07,1.,distWall));
        float x=room.x-(room.z+7.)*.39;
        float z=room.z+4.44;
        float sun=loft>.5?pane(vec2(x+6.,z))+pane(vec2(x-1.21,z))+pane(vec2(x-6.,z)):pane(vec2(x+5.,z))+pane(vec2(x-4.,z));
        outgoingLight+=diffuseColor.rgb*vec3(1.65,1.04,.64)*sun*ground*(1.-evening);
        float glow=lampStrength*pool((room-bulb)/sqrt(lampStrength))+pool(room-vec3(1.4,3.6,-3.4))+.72*pool(room-vec3(-9.1,1.35,.52));
        float stairs=length(vec2(room.x-1.5,room.y-(.5-room.z)*.8));
        if(room.z>=-3.6 && room.z<.59)glow+=.42*(1.-smoothstep(.48,1.24,stairs));
        outgoingLight+=vec3(.032,.096,.155)*pool(room-vec3(-9.85,1.6,3.53))*evening;
        outgoingLight+=light*glow*(.26+diffuseColor.rgb*1.85);
        float lines=min(abs(room.x+2.),min(abs(room.z),abs(room.z-3.)));
        if(loft>.5 && room.x< -2.)outgoingLight*=.65+.35*smoothstep(0.,.78,lines);
        outgoingLight+=vec3(.009,.004,.003)*smoothstep(0.,2.,distWall);
      }
      if(surface>=11. && surface<14.)outgoingLight+=diffuseColor.rgb*(.26+evening*.05);
      float warmStreet=pool(vec3(mod(room.x+18.,36.)-18.,room.y-2.,abs(room.z+21.)-9.));
      outgoingLight+=light*warmStreet*.83;
      outgoingLight+=evening*vec3(.012,.019,.03);
      outgoingLight+=(diffuseColor.rgb*vec3(.73,1.05,1.47)+vec3(.009,.012,.019))*pool(room-vec3(-11.2,1.83,3.64))*siege;
      if(loft>.5){
        vec2 sideLight=vec2(room.z-(room.x+10.)*.46-1.75,room.x+6.2);
        outgoingLight+=diffuseColor.rgb*vec3(1.44,.82,.45)*pane(sideLight)*(1.-evening)*(1.-smoothstep(.01,.58,abs(local.y)));
      }
      float haze=smoothstep(8.,31.,length(room.xz-eye.xz));
      outgoingLight=mix(outgoingLight,vec3(.34,.39,.41)*(1.-evening*.81),haze*.56*(1.-fog.z));
      `
          : ""
      }
      outgoingLight=mix(outgoingLight,vec3(.34,.39,.41)*(1.-evening*.81),smoothstep(fog.x,fog.y,length(room.xz-eye.xz))*fog.z);
      #include <opaque_fragment>
    `,
        )
  }
  return m
}
