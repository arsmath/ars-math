import React,{useEffect,useRef,useState,Component} from 'react';
import {createRoot} from 'react-dom/client';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {ShaderGradient,ShaderGradientCanvas} from '@shadergradient/react';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {PMREMGenerator,TOUCH} from 'three';

function Sculpture({active}:{active:boolean}){
 const object=useRef<any>(null),{camera,gl,invalidate,scene}=useThree();
 useEffect(()=>{
  const controls=new OrbitControls(camera,gl.domElement);controls.enableZoom=false;controls.enablePan=false;controls.enableDamping=false;controls.touches.ONE=undefined;controls.touches.TWO=TOUCH.DOLLY_ROTATE;gl.domElement.style.touchAction='pan-y';controls.addEventListener('change',invalidate);
  const generator=new PMREMGenerator(gl),room=new RoomEnvironment(),texture=generator.fromScene(room,.05);scene.environment=texture.texture;
  return()=>{controls.dispose();texture.dispose();generator.dispose();room.dispose();scene.environment=null};
 },[camera,gl,invalidate,scene]);
 useFrame((_,dt)=>{if(active&&object.current)object.current.rotation.y+=Math.min(dt,.05)*.15});
 return <group ref={object} rotation={[.35,.2,-.4]}>
  <mesh castShadow><torusKnotGeometry args={[1.3,.33,160,24,2,3]}/><meshPhysicalMaterial color="#a6c990" metalness={.75} roughness={.2} clearcoat={1} clearcoatRoughness={.1}/></mesh>
  <mesh rotation={[0,0,.7]} scale={1.18}><torusGeometry args={[1.5,.018,8,96]}/><meshStandardMaterial color="#e0fa8e" metalness={.55} roughness={.22}/></mesh>
 </group>;
}
class SceneBoundary extends Component<{children:React.ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true}}render(){return this.state.failed?<div className="world-no-gl">Геометрия начинается с любопытства.</div>:this.props.children}}
function World(){
 const [visible,setVisible]=useState(true),[paused,setPaused]=useState(true);
 useEffect(()=>{
  const node=document.getElementById('world-mount'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const update=()=>setPaused(reduce.matches||document.documentElement.dataset.effects==='off'||!!navigator.connection?.saveData||document.hidden);
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:'80px'});if(node)observer.observe(node);
  update();addEventListener('ars-effects',update);document.addEventListener('visibilitychange',update);reduce.addEventListener('change',update);
  return()=>{observer.disconnect();removeEventListener('ars-effects',update);document.removeEventListener('visibilitychange',update);reduce.removeEventListener('change',update)};
 },[]);
 const active=visible&&!paused;
 return <SceneBoundary><div className="world-gradient" aria-hidden="true">{active&&<ShaderGradientCanvas pixelDensity={1} pointerEvents="none" lazyLoad={false} preserveDrawingBuffer={false} powerPreference="low-power"><ShaderGradient type="sphere" animate="on" uSpeed={.12} uStrength={1.4} uDensity={1.1} uFrequency={3} color1="#d6ef95" color2="#214f42" color3="#8ba99a" lightType="3d" brightness={1.2} grain="off" cDistance={4.5} cPolarAngle={90} reflection={0}/></ShaderGradientCanvas>}</div>
 <div className="world-sculpture" role="img" aria-label="Объёмный математический узел. На компьютере вращай мышью, на телефоне — двумя пальцами.">
 <Canvas camera={{position:[0,0,6.6],fov:43}} dpr={[1,1.5]} frameloop={active?'always':'demand'} gl={{alpha:true,antialias:true,powerPreference:'low-power'}} fallback={<div className="world-no-gl">Математика в твоих руках</div>}><ambientLight intensity={.7}/><directionalLight position={[4,5,4]} intensity={3}/><pointLight position={[-3,-2,3]} intensity={30} color="#e3ffc0"/><Sculpture active={active}/></Canvas>
 </div></SceneBoundary>;
}
const host=document.getElementById('world-mount');if(host){createRoot(host).render(<World/>);host.dataset.renderer='react-three-fiber';}
