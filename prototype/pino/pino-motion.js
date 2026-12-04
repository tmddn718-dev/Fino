/* Puppet choreography for the original transparent PINO artwork. */
  const rest = {
    x: 0, y: 0, turn: 0, lean: 0, pitch: 0, squash: 1,
    right: 19, rightTip: 9, rightDepth: 0, left: 19, leftTip: 9, leftDepth: 0,
    leftStep: 0, leftLift: 0, rightStep: 0, rightLift: 0, blink: 0,
    leftReach: 0, rightReach: 0, advance: 0, leftRoll: 0, rightRoll: 0,
    breath: 0, bow: 0,
  };

  // Each track has its own pose timing so the shoulder and arm tip do not hit together.
  const clips = {
    greet: {duration: 1780, tracks: {
      x: [[185,-.055],[565,-.10],[1180,-.07],[1480,.024]],
      lean: [[140,6],[390,-10],[920,-8],[1420,3]], turn: [[390,13],[1070,10],[1500,-3]],
      right: [[125,13],[355,100],[525,104],[760,80],[930,112],[1120,85],[1400,25]],
      rightTip: [[290,31],[450,110],[590,175],[795,67],[990,182],[1170,82],[1490,13]],
      rightDepth: [[430,.25],[610,.02],[780,.30],[995,.02],[1190,.24]],
      left: [[390,27],[940,22],[1440,15]], blink: [[1430,0],[1490,1],[1575,0]],
    }},
    breathe: {duration: 2820, tracks: {
      breath: [[275,-.18],[1240,1],[1500,.94],[2280,-.22],[2600,0]],
      right: [[270,17],[1240,25],[1750,23],[2330,18]],
      left: [[300,17],[1320,25],[1790,23],[2350,18]],
    }},
    listen: {duration: 1780, tracks: {
      x: [[170,-.035],[565,.11],[1150,.10],[1510,-.02]],
      lean: [[160,5],[540,-17],[1100,-15],[1460,4]], turn: [[440,25],[1130,19]],
      pitch: [[490,10],[1140,9]], right: [[490,62],[1130,57]], rightTip: [[560,106],[1140,102]],
      rightDepth: [[590,.12],[1150,.10]], blink: [[1150,0],[1210,1],[1290,0]],
    }},
    think: {duration: 2150, tracks: {
      x: [[280,-.11],[810,-.13],[1390,.07],[1810,.04]], turn: [[360,-14],[830,-18],[1410,13]],
      lean: [[350,11],[850,13],[1450,-8],[1880,2]], pitch: [[500,8],[1100,8],[1460,-6]],
      right: [[290,32],[710,64],[1470,60],[1810,33]], rightTip: [[500,95],[775,222],[1470,216],[1810,57]],
      rightDepth: [[700,.45],[1470,.44],[1810,.12]], blink: [[990,0],[1060,1],[1140,0]],
    }},
    guide: {duration: 1890, tracks: {
      turn: [[170,-20],[550,-29],[1160,-22],[1680,4]],
      x: [[175,.053],[390,-.018],[685,-.19],[1050,-.205],[1540,-.03]], lean: [[185,-7],[650,15],[1080,12],[1620,-4]],
      left: [[310,30],[715,90],[1150,86],[1520,26]], leftTip: [[430,20],[785,115],[1220,101],[1580,21]],
      leftDepth: [[760,.14],[1210,.13]], right: [[580,34],[1040,28]],
      leftStep: [[305,0],[605,-30],[1160,-30],[1510,0]],
      leftLift: [[305,0],[445,17],[605,0],[1160,0],[1320,14],[1510,0]],
      rightStep: [[680,0],[920,-14],[1420,-14],[1740,0]],
      rightLift: [[680,0],[790,11],[920,0],[1420,0],[1550,9],[1740,0]],
    }},
    nod: {duration: 1120, tracks: {
      bow: [[145,-7],[360,32],[444,26],[640,-4],[805,11],[970,0]],
      rightDepth: [[140,-.035],[390,.18],[590,.04],[825,.08]],
      leftDepth: [[155,-.032],[411,.16],[620,.02],[840,.07]],
      blink: [[305,0],[379,1],[496,0]],
    }},
    hop: {duration: 1420, flight: [390,1005,.675], tracks: {
      x: [[285,-.055],[395,-.038],[735,.075],[1020,.12],[1300,.04]],
      squash: [[295,.86],[410,1.13],[590,1.025],[850,.985],[984,1.065],[1055,.86],[1220,1.04],[1340,.99]],
      lean: [[290,8],[675,-11],[960,7],[1075,-4],[1260,2]], turn: [[430,-9],[705,22],[1110,6]],
      right: [[310,26],[535,82],[690,104],[960,65],[1110,32]], rightTip: [[370,17],[585,112],[780,125],[1100,43]],
      left: [[330,28],[580,95],[780,83],[1070,31]], leftTip: [[455,38],[660,111],[845,92],[1080,33]],
      leftStep: [[395,-6],[1005,15],[1140,15],[1320,0]], rightStep: [[395,-6],[1005,19],[1180,19],[1390,0]],
      leftLift: [[390,0],[640,18],[900,6],[1005,0],[1105,0],[1190,6],[1320,0]],
      rightLift: [[390,0],[710,25],[923,6],[1005,0],[1170,0],[1260,7],[1390,0]],
      leftRoll: [[270,0],[378,19],[510,8],[770,-9],[1005,-8],[1110,0]],
      rightRoll: [[266,0],[387,24],[520,10],[835,-12],[1005,-8],[1110,0]],
      blink: [[932,0],[995,.9],[1110,0]],
    }},
    springGreet: {duration: 3090, flight: [825,1445,.74], tracks: {
      x: [[150,.095],[465,-.36],[725,-.56],[825,-.52],[1135,-.17],[1445,.17],[1590,.25],[1840,.08],[2490,.055],[2820,-.015]],
      advance: [[500,-.095],[825,-.12],[1110,.12],[1445,.30],[1620,.34],[1840,.20],[2470,.18],[2860,.012]],
      lean: [[150,-10],[475,17],[680,11],[825,-22],[1030,-18],[1270,-4],[1510,16],[1710,5],[1950,-8],[2500,-7],[2830,3]],
      turn: [[270,-28],[660,22],[975,33],[1320,-12],[1510,-21],[1800,9],[2540,13],[2830,-3]],
      pitch: [[480,8],[745,18],[864,-13],[1180,-8],[1450,14],[1570,23],[1740,-6],[1890,0]],
      squash: [[180,.955],[310,1.045],[500,.94],[610,1.02],[770,.81],[864,1.16],[1045,1.02],[1310,.97],[1430,1.07],[1510,.81],[1710,1.045],[1850,.975]],
      leftStep: [[235,0],[498,-98],[825,-98],[1445,23],[1670,23],[1890,0]],
      rightStep: [[505,0],[704,-70],[825,-70],[1462,44],[1710,44],[1950,0]],
      leftReach: [[235,0],[498,-.10],[825,-.10],[1445,.27],[1670,.27],[1890,0]],
      rightReach: [[505,0],[704,-.12],[825,-.12],[1462,.30],[1710,.30],[1950,0]],
      leftLift: [[235,0],[378,35],[498,0],[825,0],[1100,10],[1310,5],[1445,0],[1670,0],[1770,15],[1890,0]],
      rightLift: [[505,0],[600,24],[704,0],[825,0],[1110,17],[1340,6],[1462,0],[1710,0],[1830,15],[1950,0]],
      leftRoll: [[380,12],[500,-8],[610,0],[818,24],[1020,10],[1240,-12],[1450,-8],[1550,0]],
      rightRoll: [[590,14],[710,-8],[750,0],[824,26],[1020,13],[1290,-11],[1462,-7],[1570,0]],
      left: [[250,32],[495,15],[720,10],[930,105],[1110,114],[1370,60],[1510,35],[1740,16]],
      leftTip: [[500,25],[764,8],[965,122],[1130,144],[1375,78],[1510,45],[1800,12]],
      leftDepth: [[450,.22],[756,-.34],[970,.26],[1250,.13],[1545,.20]],
      right: [[300,22],[580,35],[735,10],[950,84],[1120,108],[1370,65],[1540,38],[1800,26],[2010,123],[2280,90],[2480,126],[2770,28]],
      rightTip: [[800,16],[1060,105],[1190,127],[1490,58],[1800,18],[2070,157],[2245,80],[2460,170],[2595,99],[2810,26]],
      rightDepth: [[630,-.24],[1050,.24],[1540,.24],[1950,.14],[2200,.35],[2450,.04],[2640,.24]],
      blink: [[1430,0],[1510,1],[1615,0],[2750,0],[2810,1],[2910,0]],
    }},
    walk: {duration: 3260, tracks: {
      x: [[230,.09],[580,-.52],[980,-.88],[1460,-.92],[1810,-.72],[2260,-.27],[2790,.04]],
      advance: [[230,-.04],[600,.08],[990,.22],[1470,.24],[1790,.19],[2270,.07],[2800,0]],
      turn: [[260,-24],[580,-43],[1010,-21],[1380,0],[1710,37],[2220,32],[2720,2]],
      lean: [[240,-10],[580,12],[925,-7],[1290,6],[1590,-8],[2000,12],[2410,-9],[2830,4]],
      squash: [[230,.94],[395,1.05],[610,.95],[785,1.052],[990,.94],[1225,1.028],[1500,.96],[1770,1.044],[1990,.935],[2200,1.045],[2400,.94],[2645,1.04],[2850,.975]],
      leftStep: [[270,0],[610,-105],[1590,-105],[1990,-52],[2410,-52],[2780,0]],
      leftReach: [[270,0],[610,.25],[1590,.25],[1990,.06],[2410,.06],[2780,0]],
      leftLift: [[270,0],[420,37],[610,0],[1590,0],[1780,37],[1990,0],[2410,0],[2580,31],[2780,0]],
      rightStep: [[650,0],[990,-136],[1990,-136],[2410,0]],
      rightReach: [[650,0],[990,.33],[1990,.33],[2410,0]],
      rightLift: [[650,0],[820,39],[990,0],[1990,0],[2190,44],[2410,0]],
      left: [[230,30],[440,17],[690,36],[880,14],[1140,28],[1500,18],[1810,38],[2070,12],[2330,34],[2640,16]],
      right: [[220,17],[430,36],[680,13],[890,40],[1160,15],[1520,27],[1800,13],[2070,36],[2340,12],[2570,26]],
      leftDepth: [[420,.35],[795,-.23],[1110,.23],[1790,-.22],[2170,.28],[2520,-.2]],
      rightDepth: [[420,-.25],[790,.34],[1160,-.23],[1790,.34],[2170,-.22],[2520,.24]],
      blink: [[1190,0],[1250,1],[1340,0],[2790,0],[2850,1],[2940,0]],
    }},
  };

  function curve(keys, baseline, duration) {
    const points = [[0,baseline],...keys,[duration,baseline]];
    const slope = (a,b) => (b[1]-a[1])/(b[0]-a[0]);
    const tangents = points.map((point,i) => {
      if (i === 0 || i === points.length-1) return 0;
      const a = slope(points[i-1],point), b = slope(point,points[i+1]);
      return a*b > 0 ? 2*a*b/(a+b) : 0;
    });
    return time => {
      const j = points.findIndex(point=>time < point[0]);
      if (j < 1) return baseline;
      const [start,a] = points[j-1], [end,b] = points[j];
      const duration = end-start, t = (time-start)/duration, u = 1-t;
      // Keep speed across intermediate poses and use zero slope only at turns or holds.
      return a*u*u*(1+2*t) + b*t*t*(3-2*t) + duration*u*t*(u*tangents[j-1]-t*tangents[j]);
    };
  }

  export const PINO_MOTIONS = Object.freeze(Object.keys(clips));
  export const PINO_MOTION_DURATIONS = Object.freeze(Object.fromEntries(PINO_MOTIONS.map(name => [name,clips[name].duration])));

  for (const clip of Object.values(clips)) {
    clip.curves = Object.entries(clip.tracks).map(([channel,keys])=>[channel,curve(keys,rest[channel],clip.duration)]);
  }

  export function samplePinoMotion(name,time){
    const clip = clips[name];
    if (!clip || time <= 0 || time >= clip.duration) return {...rest};
    const pose = {...rest};
    for (const [channel,evaluate] of clip.curves) pose[channel] = evaluate(time);
    if (clip.flight){
      const [takeoff,landing,apex] = clip.flight;
      const phase = clamp((time-takeoff)/(landing-takeoff),0,1);
      pose.y = 4*apex*phase*(1-phase);
    }
    return pose;
  }

  // Both renderers use the same authored motion curves and transition timing.
  export const createPinoPlayer = draw => {
    let raf = 0, current = rest;
    const render = pose => { current = pose; draw(pose); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; render(rest); };
    stop();
    return {
      stop,
      play(name,onEnd,speed=1) {
        const clip = clips[name];
        if (!clip) return;
        cancelAnimationFrame(raf);
        const from = current;
        let start, last = -Infinity;
        const tick = now => {
          start ??= now;
          const time = (now-start)*speed;
          if (time >= clip.duration) {
            stop();
            onEnd?.();
            return;
          }
          if (now-last >= 15) {
            last = now;
            const pose = samplePinoMotion(name,time);
            const blend = Math.min(1,time/170), weight = blend*blend*(3-2*blend);
            if (weight < 1) {
              for (const channel of Object.keys(rest)) pose[channel] = from[channel] + (pose[channel]-from[channel])*weight;
            }
            render(pose);
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      pause() { cancelAnimationFrame(raf); raf = 0; },
    };
  };

  const SIZE = 600;
  const DEG = Math.PI / 180;
  const vertexSource = `
    attribute vec2 position;
    varying vec2 stage;
    void main() {
      gl_Position = vec4(position,0.0,1.0);
      stage = vec2(position.x + 1.0, 1.0 - position.y) * 300.0;
    }
  `;
  const fragmentSource = `
    precision highp float;
    varying vec2 stage;
    uniform sampler2D art;
    uniform vec4 body;
    uniform vec4 detail;
    uniform vec4 arms;
    uniform vec4 feet;
    uniform float blink;

    vec2 rotate(vec2 p, float angle) {
      float c = cos(angle), s = sin(angle);
      return mat2(c,s,-s,c) * p;
    }

    // Two smooth coordinate shifts give the flippers an arc while the crown,
    // face and belly stay outside their influence. No edge is cut or stitched.
    vec2 moveArms(vec2 p) {
      float side = smoothstep(329.0,425.0,p.x);
      float other = 1.0-smoothstep(49.0,145.0,p.x);
      float shoulder = smoothstep(218.0,294.0,p.y)*(1.0-smoothstep(324.0,407.0,p.y));
      p.x += (arms.w*other-arms.z*side) * shoulder;
      side = smoothstep(327.0,411.0,p.x);
      other = 1.0-smoothstep(66.0,150.0,p.x);
      p.y += (arms.x*side+arms.y*other) * shoulder;
      return p;
    }

    float stepEdge(vec2 p) {
      return float(all(greaterThanEqual(p,vec2(0.0))) && all(lessThanEqual(p,vec2(1.0))));
    }

    void closeEyes(inout vec2 p) {
      float eyeX = min(abs(p.x-190.0),abs(p.x-279.0));
      float y = p.y-187.0;
      float edge = 19.0-14.0*blink;
      float d = abs(y);
      float remapped = d < edge ? d*19.0/edge : 19.0+(d-edge)*17.0/(36.0-edge);
      float mask = 1.0-smoothstep(10.0,24.0,eyeX);
      p.y += mask * float(d < 36.0) * (sign(y)*remapped-y);
    }

    void main() {
      vec2 p = stage - vec2(300.0 + body.x, 524.0 - body.y);
      p = rotate(p, -body.z);
      p.x -= detail.x * p.y;
      p *= vec2(sqrt(body.w), 1.0 / body.w);
      float upper = smoothstep(65.,380.,-p.y);
      p.x /= 1.+detail.z*.14*upper;
      p.y -= max(0.,detail.w)*1.26*upper;
      p += vec2(240.0,464.0);

      p = moveArms(p);

      float leftFoot = 1.0 - smoothstep(19.0,68.0,length(p-vec2(170.0,452.0)));
      float rightFoot = 1.0 - smoothstep(19.0,68.0,length(p-vec2(298.0,452.0)));
      p -= feet.xy * leftFoot + feet.zw * rightFoot;
      closeEyes(p);

      vec2 uv = p / 480.0;
      float bounds = stepEdge(uv);
      vec4 bean = texture2D(art,clamp(uv,0.0,1.0)) * bounds;
      bean.rgb *= 1.0+detail.x*(.4-uv.x)*.58;

      float lift = detail.y;
      vec2 ground = (stage-vec2(300.0+body.x*.77,533.0)) / vec2(134.0-42.0*lift,11.0);
      float shadow = exp(-dot(ground,ground)*2.45) * (0.24-.14*lift);
      vec4 outColor = bean + vec4(vec3(.095,.15,.31)*shadow,shadow)*(1.0-bean.a);
      gl_FragColor = outColor;
    }
  `;

  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  }

  export const createPinoStage = (canvas, original) => {
    const gl = canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
    if (!gl) throw new Error('WebGL unavailable');
    const ratio = Math.min(globalThis.devicePixelRatio || 1,1.5);
    canvas.width = canvas.height = SIZE*ratio;
    gl.viewport(0,0,canvas.width,canvas.height);

    const vertex = compile(gl,gl.VERTEX_SHADER,vertexSource);
    const fragment = compile(gl,gl.FRAGMENT_SHADER,fragmentSource);
    const program = gl.createProgram();
    gl.attachShader(program,vertex);
    gl.attachShader(program,fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      const message = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(message);
    }
    gl.useProgram(program);
    const vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program,'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,original);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program,'art'),0);
    const body = gl.getUniformLocation(program,'body');
    const detail = gl.getUniformLocation(program,'detail');
    const arms = gl.getUniformLocation(program,'arms');
    const feet = gl.getUniformLocation(program,'feet');
    const blink = gl.getUniformLocation(program,'blink');

    function draw(pose=rest) {
      const squash = clamp(pose.squash,.90,1.10) * (1-Math.abs(pose.pitch)*.0016);
      const x = pose.x*158, lean = -pose.lean*.42*DEG, turn = pose.turn*.0016;
      gl.uniform4f(body,x,pose.y*139,lean,squash);
      gl.uniform4f(detail,turn,pose.y,pose.breath,pose.bow);
      gl.uniform4f(arms,
        clamp((pose.right-rest.right)*.34+(pose.rightTip-rest.rightTip)*.085,-9,42),
        clamp((pose.left-rest.left)*.34+(pose.leftTip-rest.leftTip)*.085,-9,40),
        clamp((pose.right-rest.right)*.11+(pose.rightTip-rest.rightTip)*.10-pose.rightDepth*45,-15,25),
        clamp((pose.left-rest.left)*.11+(pose.leftTip-rest.leftTip)*.10-pose.leftDepth*45,-15,25));
      // Convert each world-space foot target back to image coordinates after the
      // body tilt. A planted foot can stay still while the weight moves over it.
      const c = Math.cos(lean), s = Math.sin(lean);
      const footOffset = (anchor, offset, lift) => {
        const dx = anchor-240+offset-x, dy = -12-lift;
        const sx = c*dx + s*dy, sy = -s*dx + c*dy;
        const px = (sx-turn*sy)*Math.sqrt(squash)+240;
        return [clamp(px-anchor,-25,25),clamp(sy/squash+12,-22,22)];
      };
      gl.uniform4f(feet,...footOffset(170,pose.leftStep,pose.leftLift),...footOffset(298,pose.rightStep,pose.rightLift));
      gl.uniform1f(blink,pose.blink);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }

    const player = createPinoPlayer(draw);
    const contextLost = event => {
      event.preventDefault();
      player.pause();
      canvas.parentElement?.classList.remove('pino-ready');
      delete canvas.parentElement?.dataset.motion;
    };
    canvas.addEventListener('webglcontextlost',contextLost);
    return {
      ...player,
      get available() { return !gl.isContextLost(); },
      dispose() {
        player.pause();
        canvas.removeEventListener('webglcontextlost',contextLost);
        gl.deleteTexture(texture);
        gl.deleteBuffer(vertices);
        gl.deleteProgram(program);
      },
    };
  };
