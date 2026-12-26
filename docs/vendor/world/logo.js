(()=>{var _=`attribute vec2 aVertexPosition;

void main() {
    gl_Position = vec4(aVertexPosition, 0.0, 1.0);
}`;var b=`precision highp float;\r
\r
uniform vec2 u_resolution;\r
uniform float u_time;\r
\r
// UI Parameters\r
uniform float u_speed;\r
uniform float u_iterations;\r
uniform float u_scale;\r
uniform float u_dotFactor;\r
uniform float u_vOffset;\r
uniform float u_intensityFactor;\r
uniform float u_expFactor;\r
uniform vec3 u_colorFactors;\r
uniform float u_colorShift;\r
uniform float u_dotMultiplier;\r
uniform float u_noiseIntensity;\r
\r
// Logo Parameters\r
uniform sampler2D u_logoTexture;\r
uniform float u_logoOpacity;\r
uniform float u_logoScale;\r
uniform float u_logoAspectRatio;\r
uniform float u_logoInteractStrength;\r
uniform int u_logoBlendMode;  // 0=Normal, 1=Multiply, 2=Screen, 3=Overlay\r
\r
// Pseudo-random function for noise generation\r
float random(vec2 st) {\r
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);\r
}\r
\r
// 3D Simplex noise functions\r
vec3 mod289(vec3 x) {\r
    return x - floor(x * (1.0 / 289.0)) * 289.0;\r
}\r
\r
vec4 mod289(vec4 x) {\r
    return x - floor(x * (1.0 / 289.0)) * 289.0;\r
}\r
\r
vec4 permute(vec4 x) {\r
    return mod289(((x*34.0)+1.0)*x);\r
}\r
\r
vec4 taylorInvSqrt(vec4 r) {\r
    return 1.79284291400159 - 0.85373472095314 * r;\r
}\r
\r
float snoise(vec3 v) {\r
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);\r
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);\r
\r
    // First corner\r
    vec3 i  = floor(v + dot(v, C.yyy));\r
    vec3 x0 = v - i + dot(i, C.xxx);\r
\r
    // Other corners\r
    vec3 g = step(x0.yzx, x0.xyz);\r
    vec3 l = 1.0 - g;\r
    vec3 i1 = min(g.xyz, l.zxy);\r
    vec3 i2 = max(g.xyz, l.zxy);\r
\r
    //   x0 = x0 - 0.0 + 0.0 * C.xxx;\r
    //   x1 = x0 - i1  + 1.0 * C.xxx;\r
    //   x2 = x0 - i2  + 2.0 * C.xxx;\r
    //   x3 = x0 - 1.0 + 3.0 * C.xxx;\r
    vec3 x1 = x0 - i1 + C.xxx;\r
    vec3 x2 = x0 - i2 + C.yyy; // 2.0*C.x = 1/3 = C.y\r
    vec3 x3 = x0 - D.yyy;      // -1.0+3.0*C.x = -0.5 = -D.y\r
\r
    // Permutations\r
    i = mod289(i);\r
    vec4 p = permute(permute(permute(\r
              i.z + vec4(0.0, i1.z, i2.z, 1.0))\r
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))\r
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));\r
\r
    // Gradients: 7x7 points over a square, mapped onto an octahedron.\r
    // The ring size 17*17 = 289 is close to a multiple of 49 (49*6 = 294)\r
    float n_ = 0.142857142857; // 1.0/7.0\r
    vec3 ns = n_ * D.wyz - D.xzx;\r
\r
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);  //  mod(p,7*7)\r
\r
    vec4 x_ = floor(j * ns.z);\r
    vec4 y_ = floor(j - 7.0 * x_);    // mod(j,N)\r
\r
    vec4 x = x_ *ns.x + ns.yyyy;\r
    vec4 y = y_ *ns.x + ns.yyyy;\r
    vec4 h = 1.0 - abs(x) - abs(y);\r
\r
    vec4 b0 = vec4(x.xy, y.xy);\r
    vec4 b1 = vec4(x.zw, y.zw);\r
\r
    //vec4 s0 = vec4(lessThan(b0,0.0))*2.0 - 1.0;\r
    //vec4 s1 = vec4(lessThan(b1,0.0))*2.0 - 1.0;\r
    vec4 s0 = floor(b0)*2.0 + 1.0;\r
    vec4 s1 = floor(b1)*2.0 + 1.0;\r
    vec4 sh = -step(h, vec4(0.0));\r
\r
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;\r
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;\r
\r
    vec3 p0 = vec3(a0.xy, h.x);\r
    vec3 p1 = vec3(a0.zw, h.y);\r
    vec3 p2 = vec3(a1.xy, h.z);\r
    vec3 p3 = vec3(a1.zw, h.w);\r
\r
    // Normalise gradients\r
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));\r
    p0 *= norm.x;\r
    p1 *= norm.y;\r
    p2 *= norm.z;\r
    p3 *= norm.w;\r
\r
    // Mix final noise value\r
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);\r
    m = m * m;\r
    return 42.0 * dot(m*m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));\r
}\r
\r
// Edge detection for logo interaction\r
float detectEdges(vec2 uv, float threshold) {\r
    float dx = 1.0 / u_resolution.x;\r
    float dy = 1.0 / u_resolution.y;\r
    \r
    vec4 center = texture2D(u_logoTexture, uv);\r
    vec4 left = texture2D(u_logoTexture, uv - vec2(dx, 0.0));\r
    vec4 right = texture2D(u_logoTexture, uv + vec2(dx, 0.0));\r
    vec4 top = texture2D(u_logoTexture, uv - vec2(0.0, dy));\r
    vec4 bottom = texture2D(u_logoTexture, uv + vec2(0.0, dy));\r
    \r
    // Calculate difference between neighboring pixels\r
    float diff = length(center - left) + length(center - right) + \r
                length(center - top) + length(center - bottom);\r
    \r
    // Return edge intensity\r
    return smoothstep(0.0, threshold, diff);\r
}\r
\r
// Liquid metal effect enhancement\r
vec4 liquidMetalEffect(vec4 color, float edge, float time) {\r
    // Create a metallic highlight that moves with time\r
    float highlight = pow(0.5 + 0.5 * sin(time * 0.0 + edge * 6.0), 8.0) * edge;\r
    \r
    // Apply a slight chromatic shift for more realistic metal\r
    vec4 metallic = vec4(\r
        color.r + highlight * 0.4,\r
        color.g + highlight * 0.3,\r
        color.b + highlight * 0.5,\r
        color.a\r
    );\r
    \r
    // Add a subtle ripple effect\r
    float ripple = sin(edge * 15.0 + time) * 0.00;\r
    metallic.rgb += ripple;\r
    \r
    return clamp(metallic, 0.0, 1.0);\r
}\r
\r
// Various blend modes for combining logo with animation\r
vec4 applyBlendMode(vec4 base, vec4 blend, int mode, float opacity) {\r
    vec4 result;\r
    \r
    if (mode == 1) {\r
        // Multiply\r
        result = base * blend;\r
    } else if (mode == 2) {\r
        // Screen\r
        result = 1.0 - (1.0 - base) * (1.0 - blend);\r
    } else if (mode == 3) {\r
        // Overlay\r
        vec4 check = step(0.5, base);\r
        result = mix(2.0 * base * blend, 1.0 - 2.0 * (1.0 - base) * (1.0 - blend), check);\r
    } else {\r
        // Normal\r
        result = blend;\r
    }\r
    \r
    // Apply opacity\r
    return mix(base, result, opacity);\r
}\r
\r
// Apply 3D simplex noise distortion to UV coordinates\r
vec2 applyNoiseDistortion(vec2 uv, float time, float strength) {\r
    // Sample noise at different frequencies and amplitudes\r
    float noise1 = snoise(vec3(uv * 3.0, time * 0.1)) * 0.01 * strength;\r
    float noise2 = snoise(vec3(uv * 7.0, time * 0.2 + 100.0)) * 0.005 * strength;\r
    \r
    // Combine noise samples\r
    vec2 offset = vec2(\r
        noise1 + noise2 * 0.5,\r
        noise1 * 0.8 + noise2\r
    );\r
    \r
    return uv + offset;\r
}\r
\r
void main() {\r
    vec2 r = u_resolution;\r
    vec2 FC = gl_FragCoord.xy;\r
    float time = u_time * u_speed;\r
    \r
    // Calculate UV coordinates for logo texture\r
    vec2 uv = FC.xy / r;\r
\r
    // Center logo based on scale factor\r
    vec2 logoUV = (uv - 0.5) / u_logoScale + 0.5;\r
\r
    // Fix vertical flip for texture\r
    logoUV.y = 1.0 - logoUV.y;\r
\r
    // Sample logo texture with original coordinates to keep edges sharp\r
    vec4 logoColor = texture2D(u_logoTexture, logoUV);\r
    float logoAlpha = logoColor.a;\r
    \r
    // Check if we're inside the logo shape\r
    bool insideLogo = logoAlpha > 0.1;\r
    \r
    // If not inside logo, set pixel to transparent black (no animation outside logo)\r
    if (!insideLogo && logoUV.x >= 0.0 && logoUV.x <= 1.0 && logoUV.y >= 0.0 && logoUV.y <= 1.0) {\r
        gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);\r
        return;\r
    }\r
    \r
    // Edge detection for interaction - use original coordinates to keep edges sharp\r
    float edge = detectEdges(logoUV, 0.2) * u_logoInteractStrength;\r
    \r
    // Original pattern calculation\r
    vec2 p = (FC.xy*2.0-r)/r.y;\r
    vec2 l = vec2(0.0);\r
    float dotP = dot(p, p);\r
    l.x += abs(u_dotFactor-dotP) * u_dotMultiplier;\r
    \r
    // Modify pattern based on logo edges\r
    float edgeInfluence = edge * 20.0;\r
    vec2 v = p*(1.0-l.x)/u_scale;\r
    \r
    // Apply edge interaction to vector field\r
    v += vec2(sin(edge * 10.0), cos(edge * 8.0)) * edgeInfluence;\r
    \r
    // Add more pronounced noise-based movement to the vector field inside the logo\r
    // This noise will affect the shader pattern inside the logo without distorting the edges\r
    float noiseIntensity = insideLogo ? u_noiseIntensity : 0.1; // Stronger effect inside the logo\r
    float flowNoise = snoise(vec3(p * 2.0, time * 0.15)) * noiseIntensity;\r
    v += vec2(flowNoise, flowNoise * 0.7);\r
    \r
    // Original animation logic\r
    vec4 o = vec4(0.0);\r
    for(float i = 0.0; i < 16.0; i++) {\r
        if (i >= u_iterations) break;\r
        float idx = i + 1.0;\r
        \r
        // Make animation flow around logo edges\r
        vec2 offset = cos(v.yx*idx+vec2(0.0,idx)+time)/idx+u_vOffset;\r
        if (logoAlpha > 0.1 && edge > 0.1) {\r
            // Deflect flow around logo edges\r
            offset *= 1.0 + edge * 4.0;\r
        }\r
        \r
        v += offset;\r
        o += (sin(vec4(v.x,v.y,v.y,v.x))+1.0)*abs(v.x-v.y)*u_intensityFactor;\r
    }\r
    \r
    // Apply color shift if requested\r
    if (u_colorShift > 0.0) {\r
        o = o.wxyz * u_colorShift + o * (1.0 - u_colorShift);\r
    }\r
    \r
    // Apply tanh function (implemented manually)\r
    vec4 expPy = exp(p.y*vec4(u_colorFactors.x, u_colorFactors.y, u_colorFactors.z, 0.0));\r
    float expLx = exp(-u_expFactor*l.x);\r
    vec4 ratio = expPy*expLx/o;\r
    \r
    vec4 exp2x = exp(2.0 * ratio);\r
    o = (exp2x - 1.0) / (exp2x + 1.0);\r
    \r
    // Add film grain\r
    vec2 noiseCoord = FC / 1.5;\r
    float noise = random(noiseCoord + time * 0.0004) * 0.12 - 0.075;\r
    o = o + vec4(noise);\r
    \r
    // Apply liquid metal effect\r
    o = liquidMetalEffect(o, edge, time);\r
    \r
    // Clamp values to avoid artifacts\r
    o = clamp(o, 0.0, 1.0);\r
    \r
    // Final output\r
    if (logoUV.x >= 0.0 && logoUV.x <= 1.0 && logoUV.y >= 0.0 && logoUV.y <= 1.0) {\r
        if (insideLogo) {\r
            // Inside logo shape - keep animation \r
            // Blend the logo with animation for liquid metal look\r
            vec4 finalColor = mix(o, vec4(o.rgb * 0.8 + 0.2, logoAlpha), 0.3);\r
            \r
            // Apply metallic highlights along edges\r
            float highlight = pow(edge * 1.2, 4.0);\r
            finalColor.rgb += highlight * vec3(0.6, 0.7, 0.8);\r
            finalColor.a = min(finalColor.a + 0.4, 1.0); //increase alpha for all pixels\r
            // Arsinus palette adaptation; original Liquid Logo shader retained.\r
            float brandLuma = dot(finalColor.rgb, vec3(0.2126, 0.7152, 0.0722));\r
            finalColor.rgb = mix(vec3(0.07, 0.22, 0.17), vec3(0.77, 0.90, 0.63), smoothstep(0.12, 0.95, brandLuma));\r
            gl_FragColor = finalColor;\r
        } else {\r
            // Outside logo shape - transparent\r
            //gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);\r
            discard;\r
        }\r
    } else {\r
        // Completely outside logo bounds\r
        //gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);\r
        discard;\r
    }\r
}`;var c=document.querySelector("#liquid-brand");if(c){let h=function(t){i=0,!(!s||!x||document.hidden)&&(t-m>50&&(m=t,e.uniform1f(e.getUniformLocation(o,"u_time"),t/1e3),e.drawArrays(e.TRIANGLE_STRIP,0,4)),!p.matches&&document.documentElement.dataset.effects!=="off"&&!navigator.connection?.saveData&&(i=requestAnimationFrame(h)))},a=function(){s&&!i&&(i=requestAnimationFrame(h))},e,o,g,v,i=0,m=0,x=!1,s=!1,n=document.createElement("canvas");n.setAttribute("aria-hidden","true"),n.width=800,n.height=220;let p=matchMedia("(prefers-reduced-motion: reduce)");async function A(){if(s||(await document.fonts.ready,e=n.getContext("webgl",{alpha:!0,antialias:!1,powerPreference:"low-power",premultipliedAlpha:!1}),!e))return;let t=(d,f)=>{let r=e.createShader(d);if(e.shaderSource(r,f),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS))throw e.deleteShader(r),Error("shader compile");return r};try{let d=t(e.VERTEX_SHADER,_),f=t(e.FRAGMENT_SHADER,b);if(o=e.createProgram(),e.attachShader(o,d),e.attachShader(o,f),e.linkProgram(o),e.deleteShader(d),e.deleteShader(f),!e.getProgramParameter(o,e.LINK_STATUS))return;e.useProgram(o),v=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,v),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);let r=e.getAttribLocation(o,"aVertexPosition");e.enableVertexAttribArray(r),e.vertexAttribPointer(r,2,e.FLOAT,!1,0,0);let u=document.createElement("canvas");u.width=800,u.height=220;let l=u.getContext("2d");l.fillStyle="white",l.font="650 162px Geologica",l.textAlign="center",l.textBaseline="middle",l.fillText("arsinus",400,110),g=e.createTexture(),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,g),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,u),e.viewport(0,0,800,220),e.uniform2f(e.getUniformLocation(o,"u_resolution"),800,220),e.uniform1i(e.getUniformLocation(o,"u_logoTexture"),0);for(let[T,E]of Object.entries({speed:.22,iterations:5,scale:1,dotFactor:.2,vOffset:0,intensityFactor:.8,expFactor:1,colorShift:0,dotMultiplier:1,noiseIntensity:.03,logoOpacity:1,logoScale:.9,logoAspectRatio:800/220,logoInteractStrength:.3}))e.uniform1f(e.getUniformLocation(o,"u_"+T),E);e.uniform3f(e.getUniformLocation(o,"u_colorFactors"),.7,1,.65),e.uniform1i(e.getUniformLocation(o,"u_logoBlendMode"),0),c.appendChild(n),c.dataset.liquidLogo="true",s=!0,a()}catch{c.dataset.liquidLogo="fallback"}}let y=new IntersectionObserver(([t])=>{x=t.isIntersecting,x?A().then(a):i&&(cancelAnimationFrame(i),i=0)},{rootMargin:"100px"});y.observe(c),document.addEventListener("visibilitychange",a),addEventListener("ars-effects",a),p.addEventListener("change",a),addEventListener("pageshow",a),addEventListener("pagehide",t=>{cancelAnimationFrame(i),i=0,!t.persisted&&(y.disconnect(),e&&(e.deleteTexture(g),e.deleteBuffer(v),e.deleteProgram(o)))})}})();
