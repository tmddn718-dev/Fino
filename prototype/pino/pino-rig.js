/* PINO's 3D body profile is traced in the coordinates of the approved artwork. */
import T from './vendor/three-r160.module.js';
import {createPinoPlayer,samplePinoMotion} from './pino-motion.js';

  const S = 220;
  const RAD = Math.PI / 180;
  const profile = [
    [45,264,264],[46.5,240,289],[53,212,313],[72,167,344],[100,135,368],[135,110,384],
    [174,92,391],[212,84,393],[247,84,396],[282,79,400],[315,76,400],
    [346,78,394],[375,92,377],[402,121,356],[424,151,324],[438,194,279],[441,216,258],[442,236,236],
  ];

  function blendSeam(T,geo,segments,rings,capTop=1) {
    const normal=geo.attributes.normal;
    const at=new T.Vector3(), other=new T.Vector3();
    for (let i=1;i<rings;i++) {
      const start=i*(segments+1), end=start+segments;
      at.fromBufferAttribute(normal,start).add(other.fromBufferAttribute(normal,end)).normalize();
      normal.setXYZ(start,at.x,at.y,at.z);
      normal.setXYZ(end,at.x,at.y,at.z);
    }
    for (const [i,direction] of [[0,capTop],[rings,-capTop]]) {
      at.set(0,0,0);
      for (let j=0;j<=segments;j++) at.add(other.fromBufferAttribute(normal,i*(segments+1)+j));
      if (at.lengthSq()<.001) at.set(0,direction,0);
      else at.normalize();
      for (let j=0;j<=segments;j++) normal.setXYZ(i*(segments+1)+j,at.x,at.y,at.z);
    }
    normal.needsUpdate=true;
  }

  function beanGeometry(T) {
    const centers=new T.SplineCurve(profile.map(([y,l,r])=>new T.Vector2(y,(l+r)*.5)));
    const widths=new T.SplineCurve(profile.map(([y,l,r])=>new T.Vector2(y,(r-l)*.5)));
    const points = [], uvs = [], indices = [];
    const rings = 96, segments = 80;
    for (let r=0; r<=rings; r++) {
      const {x:artY,y:center}=centers.getPoint(r/rings);
      const width=Math.max(0,widths.getPoint(r/rings).y);
      for (let a=0; a<=segments; a++) {
        const angle = a/segments*Math.PI*2;
        const x = center+Math.sin(angle)*width;
        const fullness=.76-.065*Math.cos(angle);
        const depth = Math.cos(angle)*width*fullness;
        points.push((x-240)/S,(464-artY)/S,depth/S);
        uvs.push(x/480,1-artY/480);
        if (r<rings && a<segments) {
          const p = r*(segments+1)+a, q = p+segments+1;
          indices.push(p,q,p+1,p+1,q,q+1);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    blendSeam(T,geo,segments,rings);
    return geo;
  }

  function pinoMaterial(T, color) {
    return new T.MeshPhysicalMaterial({
      color,roughness:.81,specularIntensity:.54,
      sheen:.19,sheenColor:0x9bb8ff,sheenRoughness:.9,
    });
  }

  function beanMaterial(T, artwork, color) {
    const material=pinoMaterial(T,color);
    const blink={value:0};
    material.onBeforeCompile=shader=>{
      shader.uniforms.pinoArt={value:artwork};
      shader.uniforms.pinoBlink=blink;
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`
        #include <common>
        varying vec2 pinoUV;
        varying float pinoFront;
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        pinoUV=uv;
        pinoFront=position.z;
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
        #include <common>
        uniform sampler2D pinoArt;
        uniform float pinoBlink;
        varying vec2 pinoUV;
        varying float pinoFront;
      `).replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 p=vec2(pinoUV.x*480.,(1.-pinoUV.y)*480.);
          float eyeX=min(abs(p.x-190.),abs(p.x-279.));
          float y=p.y-187.;
          float d=abs(y), edge=19.-14.*pinoBlink;
          float mapped=d<edge ? d*19./edge : 19.+(d-edge)*17./(36.-edge);
          p.y+=(1.-smoothstep(10.,24.,eyeX))*float(d<36.)*(sign(y)*mapped-y);
          vec4 ink=texture2D(pinoArt,vec2(p.x/480.,1.-p.y/480.));
          float faceZone=smoothstep(.20,.39,pinoFront)*ink.a;
          float features=(1.-smoothstep(.029,.115,max(ink.r,max(ink.g,ink.b))))*faceZone;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.012,.022),features);
      `);
    };
    return {material,blink};
  }

  function limb(T, parent, material, radius) {
    const segments=24, rings=24;
    const geometry = new T.SphereGeometry(1,segments,rings);
    const original = geometry.attributes.position.clone();
    const mesh = new T.Mesh(geometry,material);
    mesh.frustumCulled = false;
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    const position=geometry.attributes.position;
    const mid=new T.Vector3(), tangent=new T.Vector3(), normal=new T.Vector3();
    const forward=new T.Vector3(0,0,1), binormal=new T.Vector3(), point=new T.Vector3();
    const first=new T.Vector3(), second=new T.Vector3();
    return (origin,joint,end) => {
      // The control point matches the real joint at the middle of the curve.
      mid.copy(joint).multiplyScalar(2).addScaledVector(origin,-.5).addScaledVector(end,-.5);
      first.subVectors(mid,origin);
      second.subVectors(end,mid);
      for (let i=0;i<position.count;i++) {
        const u=(original.getY(i)+1)*.5, v=1-u;
        tangent.copy(first).multiplyScalar(v).addScaledVector(second,u).normalize();
        if (Math.abs(tangent.z)>.96) forward.set(1,0,0);
        else forward.set(0,0,1);
        normal.crossVectors(tangent,forward).normalize();
        binormal.crossVectors(normal,tangent);
        point.copy(origin).multiplyScalar(v*v).addScaledVector(mid,2*u*v).addScaledVector(end,u*u)
          .addScaledVector(normal,original.getX(i)*radius*(1-.10*u)).addScaledVector(binormal,original.getZ(i)*radius*.94);
        position.setXYZ(i,point.x,point.y,point.z);
      }
      position.needsUpdate=true;
      geometry.computeVertexNormals();
      blendSeam(T,geometry,segments,rings);
    };
  }

  export const createPinoRig = (canvas, original, {compact=false,color=0x365dc9}={}) => {
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    const size=compact ? 160 : 460;
    renderer.setSize(size,size,false);
    renderer.setClearColor(0,0);
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    const scene=new T.Scene();
    const camera=new T.OrthographicCamera(-1.66,1.66,1.66,-1.66,.1,20);
    camera.position.set(.18,2.18,7.4);
    camera.lookAt(0,1.13,0);

    const projection=document.createElement('canvas');
    projection.width=projection.height=480;
    projection.getContext('2d').drawImage(original,0,0,480,480);
    const artwork=new T.CanvasTexture(projection);
    artwork.colorSpace=T.SRGBColorSpace;
    artwork.minFilter=T.LinearFilter;
    artwork.needsUpdate=true;
    const {material:bodyMaterial,blink}=beanMaterial(T,artwork,color);
    const limbMaterial=pinoMaterial(T,color);
    const fill=new T.HemisphereLight(0xe9efff,0xa6afd3,1.58);
    const key=new T.DirectionalLight(0xfff4e8,2.3);
    key.position.set(-2.7,6.6,3.7);
    key.castShadow=true;
    const shadowSize=compact ? 256 : 512;
    key.shadow.mapSize.set(shadowSize,shadowSize);
    key.shadow.radius=3.4;
    Object.assign(key.shadow.camera,{left:-2.75,right:2.75,top:2.75,bottom:-2.75,near:.5,far:12});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias=.022;
    key.shadow.bias=-.0003;
    const rim=new T.DirectionalLight(0xa9c5ff,.82);
    rim.position.set(3,3,-3.5);
    const bounce=new T.DirectionalLight(0xdce6ff,.56);
    // Light reflected by the studio floor softens the underside of the bean.
    bounce.position.set(1.8,-2.2,3.8);
    scene.add(fill,key,rim,bounce);
    const torso=new T.Group();
    const body=new T.Mesh(beanGeometry(T),bodyMaterial);
    body.castShadow=body.receiveShadow=true;
    torso.add(body);
    scene.add(torso);

    const sphere=new T.SphereGeometry(1,40,28);
    const sole=sphere.attributes.position;
    for (let i=0;i<sole.count;i++) {
      const x=sole.getX(i), y=sole.getY(i), z=sole.getZ(i);
      sole.setXYZ(i,x*(1+.08*z),y<-.45 ? -.45+(y+.45)*.58 : y,z+.12*(1-y*y));
    }
    sphere.computeVertexNormals();
    blendSeam(T,sphere,40,28);
    const legs=[-1,1].map(side => {
      const shoe=new T.Mesh(sphere,limbMaterial);
      shoe.scale.set(.187,.112,.21);
      shoe.castShadow=shoe.receiveShadow=true;
      scene.add(shoe);
      return {
        side, shoe,
        arm:limb(T,torso,limbMaterial,.124),
        shin:limb(T,scene,limbMaterial,.079),
      };
    });
    const shadowImage=document.createElement('canvas');
    shadowImage.width=shadowImage.height=64;
    const context=shadowImage.getContext('2d');
    const gradient=context.createRadialGradient(32,32,0,32,32,31);
    gradient.addColorStop(0,'#152a6877');
    gradient.addColorStop(.55,'#152a6833');
    gradient.addColorStop(1,'#152a6800');
    context.fillStyle=gradient;
    context.fillRect(0,0,64,64);
    const shadowTexture=new T.CanvasTexture(shadowImage);
    shadowTexture.colorSpace=T.SRGBColorSpace;
    const shadowStamp=(width,depth)=>{
      const stamp=new T.Mesh(new T.PlaneGeometry(width,depth),
        new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));
      stamp.rotation.x=-Math.PI/2;
      scene.add(stamp);
      return stamp;
    };
    const shadow=shadowStamp(1.64,.95);
    const contactShadows=legs.map(()=>shadowStamp(.57,.48));
    const floor=new T.Mesh(new T.PlaneGeometry(12,12),
      new T.ShadowMaterial({color:0x2b4784,opacity:.11,depthWrite:false}));
    floor.rotation.x=-Math.PI/2;
    floor.position.y=-.012;
    floor.receiveShadow=true;
    scene.add(floor);

    function draw(pose) {
      const rise=pose.y*.98, x=pose.x*.66;
      const squash=T.MathUtils.clamp(pose.squash,.86,1.112);
      const bow=pose.bow*RAD;
      const nodDip=Math.max(0,pose.bow)*.0015;
      const bowPivot=.49;
      torso.position.set(x,rise*1.09+(squash-1)*.025+bowPivot*(1-Math.cos(bow))-nodDip,
        pose.advance-bowPivot*Math.sin(bow));
      torso.rotation.set(bow-pose.pitch*.43*RAD,pose.turn*.9*RAD,pose.lean*.61*RAD);
      const width=1/Math.sqrt(squash);
      torso.scale.set(width*(1+.135*pose.breath),squash,width*(1+.19*pose.breath));
      torso.updateMatrixWorld(true);
      blink.value=pose.blink;
      for(const [index,{side,shoe,arm,shin}] of legs.entries()) {
        const left=side<0;
        const lift=left?pose.leftLift:pose.rightLift;
        const roll=(left?pose.leftRoll:pose.rightRoll)*RAD-lift*.005+rise*.13;
        const upper=(left?pose.left:pose.right)*RAD;
        const tip=(left?pose.leftTip:pose.rightTip)*RAD;
        const swing=left?pose.leftDepth:pose.rightDepth;
        const shoulder=new T.Vector3(side*.584,.945,.111);
        const elbow=shoulder.clone().add(new T.Vector3(side*.027+side*Math.sin(upper)*.193,-Math.cos(upper)*.215,swing*.39+.055));
        const hand=elbow.clone().add(new T.Vector3(side*Math.sin(tip)*.188,-Math.cos(tip)*.202,swing*.34+.04));
        arm(shoulder,elbow,hand);

        // A world-space contact target keeps the sole down while the pelvis shifts.
        const contact=new T.Vector3(side*.262+(left?pose.leftStep:pose.rightStep)/S,
          rise+lift/S,
          .153+(left?pose.leftReach:pose.rightReach));
        // Raise the ankle along the sole arc so a rolled foot can push off without crossing the floor.
        const heel=contact.clone().setY(contact.y+.086+Math.abs(Math.sin(roll))*.118);
        shoe.position.copy(heel);
        shoe.rotation.set(roll,side*-.12+pose.turn*.34*RAD,0);
        const hip=torso.localToWorld(new T.Vector3(side*.245,.32,.009));
        const delta=heel.clone().sub(hip);
        const length=Math.max(delta.length(),.01);
        const aim=delta.clone().divideScalar(length);
        const pole=new T.Vector3(0,.02,1).addScaledVector(aim,-aim.z).normalize();
        const flex=T.MathUtils.clamp(.62+contact.y*.52+Math.abs(delta.x)*.72,.62,1);
        const bend=flex*Math.sqrt(Math.max(0,.225**2-(length*.5)**2));
        const knee=hip.clone().lerp(heel,.5).addScaledVector(pole,bend);
        shin(hip,knee,heel);
        const soleShadow=contactShadows[index];
        soleShadow.position.set(contact.x,.008,contact.z+.052);
        soleShadow.material.opacity=.77*Math.exp(-contact.y*6.5);
        soleShadow.scale.setScalar(1+contact.y*.72);
      }
      shadow.position.set(x,.002,pose.advance);
      shadow.scale.setScalar(1-rise*.27);
      shadow.material.opacity=.44-rise*.34;
      renderer.render(scene,camera);
    }

    let lastPose;
    const player=createPinoPlayer(pose => { lastPose=pose; draw(pose); });
    const contextLost=event=>{
      event.preventDefault();
      player.pause();
      canvas.parentElement?.classList.remove('pino-ready');
      delete canvas.parentElement?.dataset.motion;
    };
    canvas.addEventListener('webglcontextlost',contextLost);
    return {
      ...player,
      renderFrame(name,time){ draw(samplePinoMotion(name,time)); },
      setColor(value){
        bodyMaterial.color.set(value);
        limbMaterial.color.set(value);
        draw(lastPose);
      },
      get available(){ return !renderer.getContext().isContextLost(); },
      dispose({releaseContext=false}={}){
        player.pause();
        canvas.removeEventListener('webglcontextlost',contextLost);
        const resources=new Set([artwork,shadowTexture]);
        scene.traverse(item=>{
          if(item.geometry) resources.add(item.geometry);
          if(item.material) resources.add(item.material);
        });
        resources.forEach(resource=>resource.dispose());
        key.shadow.dispose();
        renderer.dispose();
        if (releaseContext) renderer.forceContextLoss();
      },
    };
  };
