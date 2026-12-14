// Fixed 512-byte excerpt of sample ciphertext. No user data or live crypto.
const codes =
  'F046222AA68CA3F9DC610E9A7BC2DF89D2948919AAF6DBACC696A0C3F17EAF4B' +
  '01DFF02F7F03AFD0E34DBCAE4D82BA104F8DEF3254910CD0A73D67997CE07FF5' +
  'AABA0EA15F615A8CDA1E5A92F3987758033C8D6DA485CA177D43D064FD97A9B3' +
  '6731F2078EB021BE45FA30375C7C80C6D29D65BB93CFB476547E164D57C6E1F1' +
  '1BA50CC5479D4B4EF8B16CF44188E0A7EC214FE84050EAC5E750E4DEBC0CE6D7' +
  '167372EDE0ADE3470933B7DECE4C2440FC5688EC411DA905C041CF39F80E784F' +
  '8DC813C50945A444D1C29A6F0458B9494831B8660E107FFABD529461F2BE5D82' +
  'EF7DB83EC1CA883CCA3A3A67735CCA3A74931F6EAC7D607369836B620C02AF31' +
  '02A49CE120D9EFDA9253771A419D9A9A6B3543363CFFE64D02333D4E222B4393' +
  '72F9CA121AE73FE1FA2F8BCABDDBF204F63F4FCD6A9B72ADA86EFA3DAC6D1D1B' +
  '38ABADC1E8E6FE43D6E447D57CBC48AFA0ADE485FD518445EA61A03B5F42D948' +
  '2BCAA289586400D1473394747A392B5CCC2C928B4DF5176B8683649C6EBC7D1F' +
  '2F0AC7588C9C309A8719A6873CF6976586B1B6B498221404DA822DAE6343443E' +
  'D393B93A45FA6B32192D8661533CFA4982F9C8A5292C6DFD9917AF842D7AE8BE' +
  '47A66C7B0C6C1651F3DA9B1BDE0D41EEA2BFADEE0BA4F481DDBA7E3A3BEADF5D' +
  '71B9E246CAB3F3314C0B5D3A1FC0D32C2B42FE94D0255528ABBD239619CE2BF9'

export function createEncryptionArt(
  canvas: HTMLCanvasElement,
  page: HTMLImageElement,
  holdAt = Infinity,
) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    depth: true,
    powerPreference: 'low-power',
  })
  if (!gl) return null
  const textures: WebGLTexture[] = []
  const programs: WebGLProgram[] = []
  const vertices = gl.createBuffer()
  const indices = gl.createBuffer()
  const particles = gl.createBuffer()
  function dispose() {
    gl.useProgram(null)
    gl.deleteBuffer(vertices)
    gl.deleteBuffer(indices)
    gl.deleteBuffer(particles)
    for (const program of programs) gl.deleteProgram(program)
    for (const tex of textures) gl.deleteTexture(tex)
  }
  try {
    let seed = 7875
    const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    function tex(unit: number, source: HTMLImageElement | HTMLCanvasElement | Uint8Array) {
      const t = gl.createTexture()
      textures.push(t)
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      if (source instanceof Uint8Array) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, source)
      } else {
        // The page and glyph strip are monochrome. Apply their colors in the shaders.
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, source)
      }
      gl.generateMipmap(gl.TEXTURE_2D)
    }
    tex(0, page)
    // Each digit follows one trajectory from the advancing edge of the
    // paper to the moving columns on the sealed sheet.
    const seeds: number[] = []
    const columns = 32
    const rows = codes.length / columns
    for (let row = 0; row < rows; row++) {
      const v = (row + 1) / (rows + 1)
      for (let col = 0; col < columns; col++) {
        const u = (col + 1) / (columns + 1)
        const digit = codes[row * columns + col]
        // Leave room for finer fragments between the larger flying glyphs.
        const speck = (row + col) % 2 === 0 && rand() < 0.8 ? 0 : 1
        seeds.push((u - 0.5) * 244, (v - 0.5) * 315.8, speck, Number.parseInt(digit, 16))
      }
    }
    // A second set of destinations traces the closed shackle and rounded body.
    // A negative flag distinguishes the seal particles from the stream.
    const letterCount = seeds.length / 4
    for (let i = 0; i < 320; i++) {
      if (i < 96) {
        const arc = (i / 96) * (Math.PI + 0.84) - 0.42
        const x = 15 * Math.cos(Math.min(Math.PI, Math.max(0, arc)))
        seeds.push(x, -11.5 - 15 * Math.sin(arc), -1, i % 16)
      } else {
        const angle = ((i - 96) / 224) * 2 * Math.PI
        const x = Math.cos(angle)
        const y = Math.sin(angle)
        const radius = 1 / Math.max(Math.abs(x) / 17.1, Math.abs(y) / 11.65)
        seeds.push(x * (radius + 5.3), 11.3 + y * (radius + 5.3), -1, i % 16)
      }
    }
    const strip = document.createElement('canvas')
    strip.width = 16 * 48
    strip.height = 60
    const glyph = strip.getContext('2d')
    glyph.fillStyle = 'black'
    glyph.fillRect(0, 0, strip.width, strip.height)
    glyph.font = '500 51px Menlo,monospace'
    glyph.fillStyle = 'white'
    glyph.textAlign = 'center'
    for (let i = 0; i < 16; i++) glyph.fillText(i.toString(16).toUpperCase(), i * 48 + 24, 49)
    tex(1, strip)
    const noise = new Uint8Array(512 * 512 * 4)
    for (let i = 0; i < noise.length; i += 4) {
      noise[i] = Math.round(255 * rand())
      noise[i + 1] = Math.round(255 * rand())
      noise[i + 2] = Math.round(255 * rand())
      noise[i + 3] = 255
    }
    tex(2, noise)
    const header = `#version 300 es
 precision highp float;
 uniform float time,phase;
 uniform sampler2D paper,letters,randoms;
 const float PI=3.14159265;
 float pow2(float a){return a*a;}
 float falloff(float a){return exp(-a*a);}
 float sat(float a){return clamp(a,0.,1.);}
 float sdBox(vec2 q,vec2 halfSize,float radius){
    vec2 d=abs(q)-halfSize+radius;
    return length(max(d,0.))+min(max(d.x,d.y),0.)-radius;
 }
 // Signed distances shared by the lock outline and the stream mask.
 vec2 lockContours(vec2 u){
   return vec2(length(vec2(u.x,min(0.,u.y+13.5)))-15.,
               sdBox(u-vec2(0.,9.3),vec2(22.4,16.95),5.3));
 }
 float wavefront(float y){
   float t=sat((time-.62)/2.81);
   return mix(-181.,222.,mix(t,t*t*(3.-2.*t),.18)) - y*.135 - y*y*.00142 + 5.1*sin(y*.019);
 }
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 `
    function program(vs: string, fs: string) {
      const pr = gl.createProgram()
      programs.push(pr)
      function shader(type: number, code: string) {
        const s = gl.createShader(type)
        gl.shaderSource(s, header + code)
        gl.compileShader(s)
        gl.attachShader(pr, s)
        gl.deleteShader(s)
      }
      shader(gl.VERTEX_SHADER, vs)
      shader(gl.FRAGMENT_SHADER, fs)
      gl.linkProgram(pr)
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr))
      gl.useProgram(pr)
      ;['paper', 'letters', 'randoms', 'backdrop'].forEach((n, i) =>
        gl.uniform1i(gl.getUniformLocation(pr, n), i),
      )
      const time = gl.getUniformLocation(pr, 'time')
      const phase = gl.getUniformLocation(pr, 'phase')
      const layer = gl.getUniformLocation(pr, 'layer')
      const scale = gl.getUniformLocation(pr, 'scale')
      const streamTime = gl.getUniformLocation(pr, 'streamTime')
      return (seconds: number, elapsed = seconds) => {
        gl.useProgram(pr)
        if (streamTime) gl.uniform1f(streamTime, elapsed)
        if (scale) gl.uniform1f(scale, canvas.width / 640)
        gl.uniform1f(time, seconds)
        gl.uniform1f(phase, ((seconds - 4) * Math.PI) / 4)
        return layer
      }
    }
    // Project the particles with the same perspective and curl as the ink.
    const projection = `
 vec3 projectSheet(vec2 q, float layer, out float shadow){
   float reveal=smoothstep(.68,3.96,time)*(1.-smoothstep(6.95,8.,time));
   float relax=1.-reveal;
   float theta= -.023-.047*relax +.005*sin(phase);
   float s=1.+.085*relax;
   float w=122.*s, h=w*1.294;
   float arc=sin(phase+.15);
   float shear=.108+.068*relax+.035*arc;
   float zeta=.058+relax*.025+.023*cos(phase);
   float k=1.-layer*.225;
   float ax=q.x+.30*q.y;
   float l=exp(-pow2((ax+.64)/.49)),r=exp(-pow2((ax-1.23)/.51));
   float curl= (11.8*l + r*19.8 + 3.6*pow2(q.y) + 2.1*sin(3.24*ax))*(.32+.68*k)*(.57+.55*relax);
   float corner=pow(max(0.,.5*(q.x+q.y)),4.0)*(8.5+2.*arc)*k;
   float bend= (curl+corner)*(1.+.09*sin(phase+ax*1.1));
   float z=q.x*w*shear+q.y*h*zeta+bend-layer*2.3;
   float fan=(layer>2.5?1.53:layer>1.5?1.24:layer*.59)*mix(.42,1.,relax);
   vec2 p=q*vec2(w,h);
   p.x*=1.-.5*shear*shear;
   p.x-=bend*shear;
   p.y-=bend*(zeta+.075);p.y+=q.y*.073*bend*k;
   p.x+=.72*pow2(q.y);
   p=rot(theta+fan*.023)*p+vec2(2.2,2.7)*fan+vec2(.29*layer,-.22*layer);
   p*=1180./(1180.-z);
   p+=vec2(-1.1,-.36)+vec2(1.6,1.1)*sin(phase)*reveal;
   shadow=corner*.035 + l*.019;
   return vec3(p,z);
 }`
    const drawPaper = program(
      `${projection}
 layout(location=0) in vec2 a;
 out vec2 uv;
 out vec3 point;
 out float shadow;
 uniform float layer;
 void main(){
   uv=a;
   point=projectSheet(a*2.-1.,layer,shadow);
   gl_Position=vec4(point.xy/vec2(320.,-220.),0.,1.);
 }`,
      `
 in vec2 uv;
 in vec3 point;
 in float shadow;
 out vec4 color;
 uniform float layer;
 void main(){
   vec2 p=(uv-.5)*vec2(244.,315.8);
   float x=p.x,y=p.y;
   vec2 np=(uv*.94+.03);
   vec3 normal=normalize(cross(dFdy(point),dFdx(point)));
   vec3 noise=textureLod(randoms,np,0.).rgb-.5;
   vec3 fibers=textureLod(randoms,fract(np*vec2(1.85,2.4)),0.4).rgb-.5;

   float d=wavefront(y)-x;
   float edgeDist=min(122.-abs(x),157.9-abs(y));
   float f=smoothstep(-11.,11.,d);
   float erase=smoothstep(-26.,-9.,d);
   if(layer<.5 && abs(d)<52.){
     // The paper breaks up at three scales. Keep the fibres visible between
     // the small groups of bytes ahead of the moving front.
     vec2 grid=p+vec2(128.,160.);
     vec2 row=texelFetch(randoms,ivec2(10,int(grid.y/4.)),0).rg-.5;
     vec2 tile=texelFetch(randoms,ivec2(grid/vec2(2.9,1.65)),0).rg-.5;
     float dust=texelFetch(randoms,ivec2(grid/.69),0).b-.5;
     float offset=d+row.x*9.+tile.x*14.+dust*17.;
     float fragments=smoothstep(-4.8,4.8,offset);
     float scatter=smoothstep(0.,12.,edgeDist);
     f=mix(f,fragments,.65*scatter);
     erase=smoothstep(-26.,-9.,d+row.y*9.+tile.y*12.);
   }
   vec3 sampleInk=texture(paper,uv, -.45).rrr;
   float depth=dot(normal,normalize(vec3(-.69,-.56,.75)));
   float key=clamp(.7+.382*depth,.55,1.);
   float weave=(noise.x+noise.y+fibers.g+fibers.r)*.021;
   float cornerShade=.928+.063*cos(uv.x*3.95-1.51)+.025*(1.-uv.y)-.042*uv.y;
   float sideLight=pow(1.-uv.x,8.);
   vec3 ivory=mix(vec3(.923,.946,.996),vec3(1.022,1.002,.957),.92-uv.x*.82);
   vec3 base=ivory*key*cornerShade+weave+.009*sideLight;
   float edge=1.-smoothstep(.05,.65,edgeDist);

   vec3 reflectance=base*mix(sampleInk,vec3(1.),erase);
   float front=falloff((d-9.)/13.);
   vec3 sheet=vec3(.032,.066,.119)+vec3(.047,.046,.063)*(.5+normal.x*2.1) + .45*weave;
   float side=pow(uv.x,5.)+pow(1.-uv.x,4.);
   sheet+=vec3(.10,.131,.17)*(.22*side+.22*pow2(uv.y)+.54*shadow);
   float ray=sin(phase+.018*y+.015*x);
   vec3 enc=sheet+vec3(.59,.75,.983)*.0042*falloff(length(p)/74.);
   if(layer<.5){
     enc+=vec3(.13,.285,.432)*front*.27;
     enc+=vec3(.28,.46,.71)*falloff((x-102.+16.*ray)/70.)*.095;
     vec2 u=p+vec2(0.,-2.);
     vec2 contour=lockContours(u);
     float shackle=max(abs(contour.x)-1.82,u.y+7.2);
     float body=abs(contour.y)-1.8;
     float hole=min(length(u-vec2(0.,7.55))-3.72,sdBox(u-vec2(0.,12.6),vec2(1.5,4.7),1.5));
     float lock=min(min(shackle,body),hole);
     float aa=clamp(.62*fwidth(lock),.25,1.05);
     float glint=falloff((u.x-.48*u.y-sin(phase)*27.)/14.);
     vec3 seal=mix(vec3(.693,.811,.975),vec3(1.,.997,.956),sat(.52+glint*.49-u.y*.016));
     float solid=smoothstep(2.86,3.39,time-.003*u.y+.52*noise.y);
     float halo=falloff((time-3.23)/.43)*falloff(max(0.,lock)/6.);
     enc+=halo*vec3(.053,.107,.186);
     enc=mix(enc,seal,solid*(1.-smoothstep(-aa,aa,lock)));
   }

   // The previous ink disappears before the new text comes into focus.
   float fresh=smoothstep(7.04,8.,time);
   if(time>7.04){
     enc=mix(enc,sheet,smoothstep(7.04,7.55,time));
     reflectance=base*mix(vec3(1.),sampleInk,smoothstep(7.5,8.,time));
     f=1.-fresh;
   }
   vec3 finalColor=mix(reflectance,enc,f);
   if(layer>.5){
      vec2 under=(vec2(122.,157.9)-abs(p));
      float span=layer>2.5?2.7:layer>1.5?4.7:3.9;
      float over=min(under.x,under.y);
      float fall=clamp(.91-.036*layer-.337*smoothstep(.2,span,over)+.024*sin(.024*y+layer*.51),.44,.945);
      finalColor=mix(fall*base,vec3(.024,.041,.073)+.04*depth,f);
   }
   float ex=falloff((x-102.-42.*sin(phase)+.6*y)/58.);
   float ey=falloff((x+84.-52.*sin(phase+.28)+.72*y)/76.);
   float rim=.032+.66*ex+.58*ey;
   vec3 edgeColor=mix(vec3(1.,.95,.827),vec3(.694,.835,1.),uv.x);
   finalColor+=edgeColor*edge*(mix(.082,.49,f)*rim+.084);
   finalColor+=edgeColor*pow(1.-sat(edgeDist/12.),3.)*.101*f*rim;
   if(layer<.5){
    float lightAngle=falloff((x-y*.21-41.*sin(phase)-21.)/90.);
    finalColor*=.99+.01*lightAngle;
    finalColor+=pow(1.-sat((158.-y)/4.),2.)*vec3(.08,.10,.12);
  }
  color=vec4(finalColor,1.);
 }`,
    )
    const drawParticles = program(
      `${projection}
 layout(location=1) in vec4 glyph;
 uniform float scale, streamTime;
 out vec4 tint;
 out float symbol;
 out float dotMix;
 flat out vec3 maskPoint;
 void main(){
   int id=gl_VertexID;
   vec3 seed=texelFetch(randoms,ivec2(id%512,id/512),0).rgb;
   vec2 p=glyph.xy;
   float size;
   float opacity;
   symbol=glyph.w;
   vec3 ink;
   vec3 frost=mix(vec3(.44,.7,1.),vec3(.95,.97,1.),seed.x);
   maskPoint=vec3(0.);
   if(glyph.z>=0.){
     // The moving front reveals an already flowing stream, column by column.
     float lane=float(id%${columns});
     vec3 route=texelFetch(randoms,ivec2(id%${columns},8),0).rgb;
     float span=315.8*${rows}./${rows + 1}.;
     float age=max(0.,streamTime-.72);
     // Integrate a gentle acceleration from 58% of cruising speed.
     float travel=age-.6*(1.-exp(-.7*age));
     float speed=52.+16.*route.x+17.*cos(lane*.61);
     p.y=mod(p.y+span*.5+speed*travel,span)-span*.5;

     // Moving highlights stay attached to their digits across the wrap.
     float start=(.43+.26*sin(.91*lane)+.36*route.z)*span;
     float head=mod(start-glyph.y+span*.5,span)-span*.5;
     float wake=falloff(head/(head>0.?56.:11.));
     float pulse=falloff(head/10.);
     float depth=.68+.32*route.y;
     float ends=smoothstep(0.,37.,min(122.-abs(p.x),153.-abs(p.y)));
     opacity=ends*(1.-smoothstep(7.04,7.55,time));
     opacity*=(.74+.26*seed.z)*depth*(.15+.14*route.y+.70*wake+.31*pulse);
     size=6.5+depth+1.42*wake;
     ink=mix(vec3(.41,.63,.96),vec3(.9,.955,1.),pulse*.64+.23*wake);
     dotMix=0.;

     // The front releases fragments locally into the same falling column.
     float d=wavefront(p.y)-p.x;
     float t=sat((d+28.+9.*(seed.x-.5))/(66.+seed.y*16.));
     if(t<1.){
       float lift=sin(PI*t)*(1.-smoothstep(.56,1.,t));
       float settle=smoothstep(.5,1.,t);
       float speck=glyph.z;
       float seam=smoothstep(0.,15.,span*.5-abs(p.y));
       vec2 arc=vec2(-8.+7.*t,3.8*sin(p.y*.046+p.x*.027));
       vec2 drift=vec2(-18.+32.*seed.x,34.*(seed.z-.5));
       p+=(arc+drift*mix(.14,.8,speck))*lift;
       dotMix=speck*(1.-settle);
       size=mix(mix(size,7.6+4.6*seed.y,lift),.66+1.42*seed.x,dotMix);
       symbol=mod(glyph.w+floor((1.-t)*5.)*7.,16.);
       float flash=falloff((t-.59)/.22);
       float alpha=smoothstep(0.,.32,t)*mix(.67,1.,seed.y)*(.65+.35*flash);
       opacity=mix(alpha*seam,opacity,settle);
       float shine=smoothstep(-3.,7.,wavefront(p.y)-p.x);
       ink=mix(mix(vec3(.045,.13,.25),frost,shine),ink,settle);
     }
     if(abs(p.x)<44. && abs(p.y)<50.) maskPoint=vec3(p,size);
   } else {
     // Short, curved paths pull the last bytes into the closed seal.
     float t=sat((time-2.22-.69*seed.x-.0027*p.y)/(.94+.21*seed.z));
     float reach=1.-smoothstep(.02,1.,t);
     vec2 from=vec2(sign(p.x)*(34.+42.*seed.z),.67*p.y+14.*(seed.y-.5));
     p+=from*reach+vec2(-p.y,p.x)*(.48*sin(PI*t));
     dotMix=step(seed.y,.86);
     size=mix(mix(12.5,2.,t*t),.8+1.28*seed.z,dotMix);
     symbol=mod(glyph.w+floor(4.*t),16.);
     opacity=(.45+.47*seed.z)*smoothstep(.03,.36,t)*(1.-smoothstep(.74,1.,t));
     ink=frost;
   }
   opacity*=smoothstep(0.,9.,min(121.-abs(p.x),157.-abs(p.y)));
   if(opacity<.005){
     gl_Position=vec4(2.,2.,0.,1.);
     gl_PointSize=1.;
     return;
   }
   float shadow;
   vec2 pos=projectSheet(p/vec2(122.,157.9),0.,shadow).xy;
   gl_Position=vec4(pos/vec2(320.,-220.),0.,1.);
   gl_PointSize=max(1.,size*scale);
   tint=vec4(ink,opacity);
 }`,
      `
 in vec4 tint;
 in float symbol;
 in float dotMix;
 flat in vec3 maskPoint;
 out vec4 color;
 void main(){
   vec2 q=gl_PointCoord-.5;
   vec2 uv=vec2((symbol+.5+q.x*1.25)/16.,gl_PointCoord.y);
   float coverage=texture(letters,uv).r*step(abs(q.x),.39);
   float grain=1.-smoothstep(.24,.53,length(q));
   float a=mix(min(1.,coverage*1.45),grain,dotMix)*tint.a;
   // Clip only the part behind the lock. Columns retain their x position
   // and continue moving underneath, even while fully occluded.
   if(maskPoint.z>0.){
     vec2 u=maskPoint.xy+q*maskPoint.z-vec2(0.,2.);
     vec2 contour=lockContours(u);
     float edge=min(max(contour.x-1.82,u.y+7.2),contour.y-1.8);
     float visible=smoothstep(.25,4.,edge)*(.47+.53*smoothstep(4.,14.,edge));
     a*=mix(1.,visible,smoothstep(2.56,3.2,time));
   }
   color=vec4(tint.rgb*a,a);
 }`,
    )

    const screen = `
 out vec2 v;
 void main(){
   vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
   gl_Position=vec4(p*2.-1.,0.,1.);
   v=(p*2.-1.)*vec2(320.,-220.);
 }`
    const drawAtmos = program(
      screen,
      `
 in vec2 v;
 out vec4 color;
 void main(){
   vec2 p=v;
   float x=p.x,y=p.y,pm=phase;
   float progress=smoothstep(.6,4.,time)*(1.-smoothstep(6.95,8.,time));
   float f=smoothstep(0.,3.08,time)*(1.-smoothstep(6.95,8.,time));
   float s=y<0.?-1.:1.;
   float front=phase+s*.48;
   float offset=sin(phase+2.16*s)*10.;
   float q=x+offset+y*.022;
   float ax=abs(q);
   float sz=199.+16.*(1.-progress);
   float slope=pow(ax/sz,7.43);
   float edge=pow(1.+slope,-1.02);
   float limit=183.+10.*(1.-progress);
   float origin=14.+9.*sin(front-.017*x)+3.2*s;
   float center=.021*x+2.79*sin(.021*x+pm);
   float arc=mix(origin,limit,edge)-s*center;
   float df=abs(y)-arc;
   float extent=1.+1.55*falloff((ax-195.)/51.);
   float distance=df/extent;
   float lead=smoothstep(-339.,232.,mix(-309.,680.,f)-x);
   float grad=.21+.79*smoothstep(.06,1.,lead);
   float aa=1.-smoothstep(250.,320.,abs(x));
   float ay=1.-smoothstep(201.,220.,abs(y));
   vec3 frost=vec3(.67,.809,1.);
   vec3 pearl=vec3(1.,.898,.765);
   float cool=smoothstep(-100.,124.,x);
   vec3 light=mix(pearl,frost,cool);
   float hot=106.*(-s)+40.*sin(front);
   float beam=falloff((x-hot)/56.);
   float c1=falloff((x+hot)/67.);
   float focus=beam+.14*c1;
   float fall=exp(-pow2(x/246.)-pow2(y/218.));
   float opacity=.51*fall;
   vec3 lightfield=vec3(.019,.033,.058)*opacity;
   float lit=grad*(.69+.31*progress);

   float inner=(.34*falloff(distance/15.)+.58*falloff(distance/62.));
   float frontlight=lit*(.14+.85*focus);

   float under=(.27+.58*progress)*falloff((x+5.)/140.)*falloff((y-13.)/183.);
   opacity+=under*.67;
   float obscured=falloff((max(0.,abs(x)-101.))/41.)*falloff((max(0.,abs(y-12.)-142.))/30.);
   opacity+=.38*obscured;
   lightfield+=frost*.032*fall;
   vec3 re=vec3(0.);
   float corona=0.;
   float filaments=0.;
   float core=0.;
   if(distance> -27. && distance<110.){
     float gradQ=grad*smoothstep(-27.,-13.,distance)*(1.-smoothstep(76.,109.,distance))*(.87+.13*cos(phase+x*.013));
     float fil=0.;
     float rise=1.-smoothstep(134.,248.,ax);
     float ext=1.+(1.-rise)*2.03;
     float xs=x*.019;
     float curl=sin(xs*.68+phase+s*2.34);
     float dd=df-(1.1+1.02*curl);
     for(int k=0;k<3;k++){
       float j=float(k);
       float b=(xs*.68+pm*(k==1?-1.:1.)+s*1.4+j*2.155);
       float h=(.55+.45*cos(b))*(.77+.23*cos(xs+j*3.+phase));
       float w=3.+(7.+j*5.4)*h+1.8*j;
       float spread=ext*w;
       float start=j*1.73*ext+sin(.84*xs+front+j*3.)*(.71+j*2.16)*ext+ (1.-rise)*(8.+8.*sin(xs*.47+j+front));
       float delta=(dd-start)/spread;
       float u=delta*(4.64+j*.71)+.12*cos(x*.028+pm+j*3.);
       float rough=sat(.58/max(.14,fwidth(u)));
       float spacing=cos(u*6.2831853);
       float thread=mix(.125,pow(sat(.5+.5*spacing),6.),rough);
       float intensity=(.75+.25*sin(4.*b))*(.65+.35*cos(xs-2.*pm+2.8*j));
       float falloffA=falloff((delta-.38)/.66)*smoothstep(-.47,.18,delta);
       float glow=(.015+thread*.48)*falloffA*intensity/(1.+.49*j);
       float spark=falloff((sin(.39*xs-pm+j*4.+.21*delta))/.4);
       fil+=glow*(.78+.98*spark);
     }
     filaments=fil*(1.36-.50*rise+.07*focus);
     float e=textureLod(randoms,fract(vec2((x+333.+.14*y)/404.,s*.21+.5)),0.).g;
     float edgeLight=.9*falloff(distance/.69)+.19*falloff(distance/2.75);
     core=edgeLight*(.055+.81*focus)*rise;
     float tail=exp(-max(distance,0.)/(2.1+4.*e))*smoothstep(-.7,.7,distance);
     corona=pow(e,3.)*tail*focus*rise*.46;
     re=gradQ*(mix(frost,light,.18)*filaments + (core+corona)*mix(light,vec3(1.),.44));
   }
   float mist=(.095+.22*focus)*inner*lit;
   float f1=falloff((distance+.5)/6.)*frontlight*.145;
   vec3 hdr=re+light*(f1+.52*mist)+vec3(.25,.47,.91)*lit*falloff((distance+16.)/65.)*.06;
   float mask=aa*ay;
   float seam=smoothstep(0.,37.,abs(y));
   float bloomMask=(1.-smoothstep(155.,220.,abs(y)))*(1.-smoothstep(176.,320.,abs(x)));
   vec3 rad=min(vec3(1.),lightfield*bloomMask+seam*(re+light*f1+(hdr-re-light*f1)*bloomMask));
   rad+=(1.-seam)*f*falloff((abs(x)-235.)/73.)*vec3(.023,.035,.052);
   float lum=max(rad.r,max(rad.g,rad.b));
   color=vec4(rad,max(lum,min(.91,opacity*bloomMask+.61*lum)))*mask;
 }`,
    )
    // The close-up on /security stays sealed. Save the lit page once on the
    // GPU, before drawing the stream, so only the glyphs need animating.
    // The homepage keeps turning the paper and never allocates this texture.
    const backdrop = Number.isFinite(holdAt) ? gl.createTexture() : null
    let cached = false
    let cacheFailed = false
    if (backdrop) {
      textures.push(backdrop)
      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_2D, backdrop)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    }
    const drawBackdrop = backdrop
      ? program(
          screen,
          `
 uniform sampler2D backdrop;
 out vec4 color;
 void main(){
   color=texelFetch(backdrop,ivec2(gl_FragCoord.xy),0);
 }`,
        )
      : null
    // Index shared vertices. The four sheets reuse both the grid and its buffers.
    const nx = 64,
      ny = 54
    const points = new Float32Array((nx + 1) * (ny + 1) * 2)
    const cells = new Uint16Array(nx * ny * 6)
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= ny; j++) {
        const a = i * (ny + 1) + j,
          b = a + ny + 1
        points[a * 2] = i / nx
        points[a * 2 + 1] = j / ny
        if (i < nx && j < ny) cells.set([a, b, a + 1, a + 1, b, b + 1], (i * ny + j) * 6)
      }
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices)
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cells, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, particles)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seeds), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0)
    const particleCount = seeds.length / 4
    // Equal depth + LESS: opaque front sheet occludes all covered back sheets
    // and the atmosphere. MSAA still covers subpixel edges at the silhouette.
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    if (gl.getError() !== gl.NO_ERROR) throw new Error('Artwork textures unavailable')
    function resize() {
      const width = Math.min(
        1440,
        Math.round(canvas.clientWidth * Math.min(2.5, window.devicePixelRatio || 1)),
      )
      if (!width) return
      cached = false
      canvas.width = width
      canvas.height = Math.round((width * 11) / 16)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    function paintSheet(seconds: number) {
      const layer = drawPaper(seconds)
      for (let i = 0; i < 4; i++) {
        gl.uniform1f(layer, i)
        gl.drawElements(gl.TRIANGLES, cells.length, gl.UNSIGNED_SHORT, 0)
      }
      drawAtmos(seconds)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    function paint(elapsed: number) {
      const seconds = Math.min(elapsed, holdAt)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      if (drawBackdrop && cached && seconds === holdAt) {
        drawBackdrop(seconds)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      } else {
        paintSheet(seconds)
        if (backdrop && !cacheFailed && seconds === holdAt) {
          gl.activeTexture(gl.TEXTURE3)
          gl.bindTexture(gl.TEXTURE_2D, backdrop)
          gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, canvas.width, canvas.height, 0)
          // A low-memory device can still draw the original sheet directly.
          cached = gl.getError() === gl.NO_ERROR
          cacheFailed = !cached
        }
      }
      if (seconds > 0.72 && seconds < 7.55) {
        // The stream spans the entire pass. Only the seal particles are transient.
        const end = seconds >= 2.14 && seconds < 4.15 ? particleCount : letterCount
        gl.disable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        drawParticles(seconds, elapsed)
        gl.drawArrays(gl.POINTS, 0, end)
        gl.disable(gl.BLEND)
        gl.enable(gl.DEPTH_TEST)
      }
    }
    resize()
    return { paint, resize, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}
