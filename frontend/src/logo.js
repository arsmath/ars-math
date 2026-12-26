import vertex from '../vendor/vertex-shader.glsl';
import fragment from '../vendor/fragment-shader.glsl';
// Original fragment/vertex shaders: Liquid Logo, Alan Ang, MIT. Own brand mask and lifecycle below.
const host=document.querySelector('#liquid-brand');
if(host){
 let gl,program,texture,buffer,frame=0,last=0,visible=false,ready=false;
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.width=800;canvas.height=220;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(t){
  frame=0;if(!ready||!visible||document.hidden)return;
  if(t-last>50){last=t;gl.uniform1f(gl.getUniformLocation(program,'u_time'),t/1000);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  if(!reduce.matches&&document.documentElement.dataset.effects!=='off'&&!navigator.connection?.saveData)frame=requestAnimationFrame(draw);
 }
 function start(){if(ready&&!frame)frame=requestAnimationFrame(draw)}
 async function init(){
  if(ready)return;await document.fonts.ready;
  gl=canvas.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power',premultipliedAlpha:false});if(!gl)return;
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('shader compile')}return s};
  try{
   const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
   gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const attr=gl.getAttribLocation(program,'aVertexPosition');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
   const mask=document.createElement('canvas');mask.width=800;mask.height=220;const ctx=mask.getContext('2d');ctx.fillStyle='white';ctx.font='650 162px Geologica';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('arsinus',400,110);
   texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask);
   gl.viewport(0,0,800,220);gl.uniform2f(gl.getUniformLocation(program,'u_resolution'),800,220);gl.uniform1i(gl.getUniformLocation(program,'u_logoTexture'),0);
   for(const [key,value]of Object.entries({speed:.22,iterations:5,scale:1,dotFactor:.2,vOffset:0,intensityFactor:.8,expFactor:1,colorShift:0,dotMultiplier:1,noiseIntensity:.03,logoOpacity:1,logoScale:.9,logoAspectRatio:800/220,logoInteractStrength:.3}))gl.uniform1f(gl.getUniformLocation(program,'u_'+key),value);
   gl.uniform3f(gl.getUniformLocation(program,'u_colorFactors'),.7,1,.65);gl.uniform1i(gl.getUniformLocation(program,'u_logoBlendMode'),0);
   host.appendChild(canvas);host.dataset.liquidLogo='true';ready=true;start();
  }catch{host.dataset.liquidLogo='fallback'}
 }
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)init().then(start);else if(frame){cancelAnimationFrame(frame);frame=0}},{rootMargin:'100px'});observer.observe(host);
 document.addEventListener('visibilitychange',start);addEventListener('ars-effects',start);reduce.addEventListener('change',start);
 addEventListener('pageshow',start);
 addEventListener('pagehide',event=>{cancelAnimationFrame(frame);frame=0;if(event.persisted)return;observer.disconnect();if(gl){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program)}});
}
