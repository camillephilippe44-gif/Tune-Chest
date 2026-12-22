/* Outils, micro partagé par toute l’appli (micGet, micIdle, micLevel), sortie d’un outil (toolLeave), WAV (wavBlob) et rééchantillonneur (mkRes). Étape 7 : code déplacé tel quel depuis le début de js/legacy/13-outils-dictaphone.js, chargé juste avant lui. */
/* ===== 3.03 : outils de session (métronome, accordeur, dictaphone) ===== */
function toolSegBind(){return;const s=$("tseg");if(s)s.onclick=e=>{const b=e.target.closest("[data-tool]");if(b&&b.dataset.tool!==tab)navGo(b.dataset.tool)}}
function toolLeave(t){if(t!=="met")metStop();if(t!=="tun")tunStop()}
function micLive(){return!!(RC.stream&&RC.stream.getAudioTracks().some(t=>t.readyState==="live"&&!t.muted))}
/* 3.04 : micro — un seul flux et un seul contexte audio pour toute l'appli, capture directe des échantillons (plus de MediaRecorder, source de blocages sur iPhone) */
var MIC={sinks:new Set(),sp:null,an:null,sid:null,z:null};
const micWaitUnmute=ms=>new Promise(ok=>{const tr=RC.stream&&RC.stream.getAudioTracks()[0];if(!tr||!tr.muted)return ok();const t=setTimeout(ok,ms);tr.addEventListener("unmute",()=>{clearTimeout(t);ok()},{once:true})});
async function micGet(){try{if(navigator.audioSession&&navigator.audioSession.type!=="play-and-record")navigator.audioSession.type="play-and-record"}catch(e){}const AC=window.AudioContext||window.webkitAudioContext;if(!RC.ac||RC.ac.state==="closed")RC.ac=new AC();const rs=RC.ac.resume().catch(()=>{});
if(!micLive()&&RC.stream&&RC.stream.getAudioTracks().some(t=>t.readyState==="live"))await micWaitUnmute(1200);
if(!micLive())await recAcquire(true);await rs;if(RC.ac.state!=="running"){try{await RC.ac.resume()}catch(e){}}
RC.stream.getAudioTracks().forEach(t=>t.enabled=true);
if(MIC.sid!==RC.stream.id||!MIC.sp){try{RC.src&&RC.src.disconnect()}catch(e){}try{MIC.sp&&MIC.sp.disconnect()}catch(e){}
RC.src=RC.ac.createMediaStreamSource(RC.stream);MIC.an=RC.ac.createAnalyser();MIC.an.fftSize=4096;MIC.sp=RC.ac.createScriptProcessor(4096,1,1);MIC.z=RC.ac.createGain();MIC.z.gain.value=0;
RC.src.connect(MIC.an);RC.src.connect(MIC.sp);MIC.sp.connect(MIC.z);MIC.z.connect(RC.ac.destination);
MIC.sp.onaudioprocess=e=>{if(!MIC.sinks.size)return;const d=e.inputBuffer.getChannelData(0),sr=e.inputBuffer.sampleRate;MIC.sinks.forEach(f=>{try{f(d,sr)}catch(x){}})};MIC.sid=RC.stream.id;RC.stream.getAudioTracks().forEach(t=>t.addEventListener("ended",()=>{MIC.sid=null}))}
return RC.stream}
function micIdle(){if(MIC.sinks.size||TUN.on)return;try{RC.stream&&RC.stream.getAudioTracks().forEach(t=>t.enabled=false)}catch(e){}}
function micLevel(){if(!MIC.an)return 0;const b=micLevel.b||(micLevel.b=new Float32Array(1024));MIC.an.getFloatTimeDomainData(b);let e=0;for(let i=0;i<b.length;i++)e+=b[i]*b[i];return Math.sqrt(e/b.length)}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState!=="hidden"){try{RC.ac&&RC.ac.state!=="running"&&!TUN.wake&&RC.ac.resume()}catch(e){}}});
function wavBlob(parts,n,sr){const h=new DataView(new ArrayBuffer(44)),w=(o,s)=>{for(let i=0;i<4;i++)h.setUint8(o+i,s.charCodeAt(i))};w(0,"RIFF");h.setUint32(4,36+n*2,true);w(8,"WAVE");w(12,"fmt ");h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,sr,true);h.setUint32(28,sr*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);w(36,"data");h.setUint32(40,n*2,true);return new Blob([h.buffer,...parts],{type:"audio/wav"})}
/* rééchantillonneur simple (filtre passe-bas + interpolation) vers un débit cible, en continu */
function mkRes(outSr){let st=null;return(d,sr)=>{if(!st)st={r:sr/outSr,pos:0,prev:0,lp:0,a:Math.min(1,2*Math.PI*(outSr*.45)/sr/(1+2*Math.PI*(outSr*.45)/sr))};const out=[];let lp=st.lp;const f=new Float32Array(d.length);for(let i=0;i<d.length;i++){lp+=st.a*(d[i]-lp);f[i]=lp}st.lp=lp;let p=st.pos;while(p<d.length){const i=Math.floor(p),fr=p-i,a=i>=0?f[i]:st.prev,b=i+1<d.length?f[i+1]:f[i];out.push(a+(b-a)*fr);p+=st.r}st.pos=p-d.length;st.prev=f[d.length-1];return out}}
