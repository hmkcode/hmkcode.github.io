(()=>{function Bt(t,e,o){return e}var je={IL_COUNT:651,CL_COUNT:951,TIME_COUNT:463,IL_MIN:100,IL_MAX:750,CL_MIN:300,CL_MAX:1250,T_MIN:0,T_MAX:1848,INIT_IL_SLICE_VALUE:425,INIT_CL_SLICE_VALUE:700,INIT_T_SLICE_VALUE:500};function ue(t=je){let{IL_COUNT:e,CL_COUNT:o,TIME_COUNT:r,IL_MIN:n,IL_MAX:c,CL_MIN:i,CL_MAX:s,T_MIN:l,T_MAX:a,INIT_IL_SLICE_VALUE:h=n,INIT_CL_SLICE_VALUE:L=i,INIT_T_SLICE_VALUE:u=l}=t,d=Bt(n,c,e),I=Bt(i,s,o),m=Bt(l,a,r),f=e*o*r,x=new Float16Array(f);for(let p=0;p<f;p++)x[p]=Math.random();return{volume:x,meta:{IL_COUNT:e,CL_COUNT:o,TIME_COUNT:r,IL_MIN:n,IL_MAX:c,CL_MIN:i,CL_MAX:s,T_MIN:l,T_MAX:a,IL_STEP:d,CL_STEP:I,T_STEP:m,INIT_IL_SLICE_VALUE:h,INIT_CL_SLICE_VALUE:L,INIT_T_SLICE_VALUE:u,FORMAT:"random-f32",LAYOUT:"IL-major-CL-mid-T-fast"}}}async function de(t,e={}){if(!t)throw new Error("readSEGYFile: no file provided");let{onProgress:o}=e,r=(E,v)=>{o&&o(E,v)};r(0,"Reading SEG-Y headers\u2026");let c=await t.slice(0,3600).arrayBuffer(),i=new DataView(c);function s(E,v,P){return{jobId:E.getInt32(v+0,P),lineNumber:E.getInt32(v+4,P),reelNumber:E.getInt32(v+8,P),sampleInterval:E.getUint16(v+16,P),samplesPerTrace:E.getUint16(v+20,P),sampleFormat:E.getUint16(v+24,P),revision:E.getUint16(v+300,P),extTextHeaders:E.getInt16(v+304,P)}}function l(E){return E.samplesPerTrace>0&&E.samplesPerTrace<2e4&&E.sampleInterval>0&&E.sampleInterval<1e5&&E.sampleFormat>=1&&E.sampleFormat<=8}function a(E,v){return Math.abs(E)<1e6&&Math.abs(v)<1e6}let h="BE",L=!1,u=s(i,3200,!1);l(u)||(h="LE",L=!0,u=s(i,3200,!0));let d=188,I=192,m=u.extTextHeaders;m<0&&(m=0);let f=3600+m*3200,x=Math.min(1e4,t.size-f);if(x>240){let E=await t.slice(f,f+x).arrayBuffer(),v=new DataView(E),P=0,J=0,tt=0,Mt=0,xt=Math.floor((x-240)/240);for(let rt=0;rt<Math.min(xt,20);rt++){let it=rt*240;if(it+I+4>x)break;let se=v.getInt32(it+d,L),ae=v.getInt32(it+I,L),ce=v.getInt32(it+d,!L),le=v.getInt32(it+I,!L);se!==0&&ae!==0&&(a(se,ae)?P++:J++),ce!==0&&le!==0&&(a(ce,le)?tt++:Mt++)}tt>P+2&&tt>3&&(console.warn(`Secondary endianness check: flipping from ${h} to ${h==="BE"?"LE":"BE"} based on IL/CL values (current: ${P} reasonable, flipped: ${tt} reasonable)`),h=h==="BE"?"LE":"BE",L=!L,u=s(i,3200,L),l(u)||console.error("Warning: After flipping endianness, binary header values are still invalid. Using flipped values anyway."))}let g=u.samplesPerTrace,p=u.sampleInterval,M=u.sampleFormat,b=u.extTextHeaders;b<0&&(b=0);let A=3600+b*3200,S={1:4,2:4,3:2,5:4,8:1}[M]||4,D=240+g*S,U=Math.floor((t.size-A)/D);r(10,"Scanning trace headers\u2026");let R=1/0,X=-1/0,F=1/0,G=-1/0,Y=new Set,T=new Set,C=await t.arrayBuffer(),N=new DataView(C),ft=Math.max(1,Math.floor(U/50));for(let E=0;E<U;E++){let v=A+E*D,P=N.getInt32(v+d,L),J=N.getInt32(v+I,L);P!==0&&(R=Math.min(R,P),X=Math.max(X,P),Y.add(P)),J!==0&&(F=Math.min(F,J),G=Math.max(G,J),T.add(J)),E%ft===0&&r(10+E/U*40,`Scanning trace headers\u2026 (${E}/${U})`)}let Z=Y.size||(X!==-1/0?X-R+1:0),H=T.size||(G!==-1/0?G-F+1:0),ot=Z*H*g*S;if(Z===0||H===0)throw new Error("Could not determine IL/CL dimensions from SEG-Y file");r(50,"Allocating volume\u2026");let W=new Uint8Array(ot);r(55,"Reordering traces into grid\u2026");let ht=0,j=0;for(let E=0;E<U;E++){let v=A+E*D,P=v+240,J=N.getInt32(v+d,L),tt=N.getInt32(v+I,L);if(J===0||tt===0){j++;continue}if(J<R||J>X||tt<F||tt>G){j++;continue}let Mt=J-R,xt=tt-F;if(Mt<0||Mt>=Z||xt<0||xt>=H){j++;continue}let rt=(Mt*H+xt)*g*S;if(rt<0||rt+g*S>ot){j++;continue}try{W.set(new Uint8Array(C,P,g*S),rt),ht++}catch(it){console.warn(`Error copying trace ${E}:`,it),j++}E%ft===0&&r(55+E/U*40,`Reordering traces\u2026 (${E}/${U}, valid: ${ht}, skipped: ${j})`)}j>0&&console.warn(`Skipped ${j} traces (zero or out-of-range IL/CL values)`),r(100,"Complete!");let re=0,ie=(g-1)*p/1e3,Pt={format:"VOLZ",layout:"GRID_IL_CL_T",endianness:h,sampleFormat:{code:M,bytesPerSample:S},dimensions:{IL:{min:R,max:X,count:Z},CL:{min:F,max:G,count:H},T:{samples:g,dt_us:p}},strides:{T:1,CL:g,IL:g*H},volume:{totalSamples:Z*H*g,rawBytes:ot},indexing:{order:["IL","CL","T"],addressing:"O(1)"},traceStats:{total:U,valid:ht,skipped:j}},It=Je(Pt);return{volume:W,meta:It}}function Je(t){if(t.IL_COUNT!==void 0)return t;let e,o,r,n,c,i,s,l,a,h,L,u;if(t.dimensions){let f=t.dimensions;e=f.IL?.count||0,o=f.CL?.count||0,r=f.T?.samples||0,n=Number.isFinite(f.IL?.min)?f.IL.min:0,c=Number.isFinite(f.IL?.max)?f.IL.max:n+e-1,i=Number.isFinite(f.CL?.min)?f.CL.min:0,s=Number.isFinite(f.CL?.max)?f.CL.max:i+o-1,l=0,a=(r-1)*(f.T?.dt_us||1)/1e3,h=e,L=s,u=a}else if(t.dims){e=t.dims.ilCount||t.dims.IL_COUNT||0,o=t.dims.clCount||t.dims.CL_COUNT||0,r=t.dims.tCount||t.dims.TIME_COUNT||0;let f=t.ranges||{};n=Number.isFinite(f.IL_MIN)?f.IL_MIN:0,c=Number.isFinite(f.IL_MAX)?f.IL_MAX:n+e-1,i=Number.isFinite(f.CL_MIN)?f.CL_MIN:0,s=Number.isFinite(f.CL_MAX)?f.CL_MAX:i+o-1,l=Number.isFinite(f.T_MIN)?f.T_MIN:0,a=Number.isFinite(f.T_MAX)?f.T_MAX:l+r-1;let x=t.steps||{};h=Number.isFinite(x.IL_STEP)&&x.IL_STEP!==0?x.IL_STEP:1,L=Number.isFinite(x.CL_STEP)&&x.CL_STEP!==0?x.CL_STEP:1,u=Number.isFinite(x.T_STEP)&&x.T_STEP!==0?x.T_STEP:1}else throw new Error("Unrecognized metadata format");let d=n+Math.floor(e/2)*h,I=i+Math.floor(o/2)*L,m=l+Math.floor(r/2)*u;return{IL_COUNT:e,CL_COUNT:o,TIME_COUNT:r,IL_MIN:n,IL_MAX:c,CL_MIN:i,CL_MAX:s,T_MIN:l,T_MAX:a,IL_STEP:h,CL_STEP:L,T_STEP:u,INIT_IL_SLICE_VALUE:d,INIT_CL_SLICE_VALUE:I,INIT_T_SLICE_VALUE:m,FORMAT:t.FORMAT||t.format||"volz-u8",LAYOUT:t.LAYOUT||t.layout||"IL-major-CL-mid-T-fast",sampleFormat:t.sampleFormat||null}}function pt(t,e,o){return Math.max(e,Math.min(o,t))}function st(t,e,o){return t+(e-t)*o}function Ot(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function Et(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function Qe(t){return Math.hypot(t[0],t[1],t[2])}function Ct(t){let e=Qe(t)||1;return[t[0]/e,t[1]/e,t[2]/e]}function _t(t){let e=Math.hypot(t[0],t[1],t[2],t[3])||1;return[t[0]/e,t[1]/e,t[2]/e,t[3]/e]}function yt(t,e){let o=t[0],r=t[1],n=t[2],c=t[3],i=e[0],s=e[1],l=e[2],a=e[3];return[c*i+o*a+r*l-n*s,c*s-o*l+r*a+n*i,c*l+o*s-r*i+n*a,c*a-o*i-r*s-n*l]}function fe(t,e){let o=t[0],r=t[1],n=t[2],c=t[3],i=e[0],s=e[1],l=e[2],a=2*(r*l-n*s),h=2*(n*i-o*l),L=2*(o*s-r*i);return[i+c*a+(r*L-n*h),s+c*h+(n*a-o*L),l+c*L+(o*h-r*a)]}function Vt(t,e){let[o,r,n]=Ct(t),c=Math.sin(e/2);return[o*c,r*c,n*c,Math.cos(e/2)]}function Dt(t,e){let o=new Float32Array(16);for(let r=0;r<4;r++)for(let n=0;n<4;n++)o[r*4+n]=t[0+n]*e[r*4+0]+t[4+n]*e[r*4+1]+t[8+n]*e[r*4+2]+t[12+n]*e[r*4+3];return o}function pe(t,e,o){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,t,e,o,1])}function Le(t,e,o,r){let n=1/Math.tan(t/2),c=1/(o-r);return new Float32Array([n/e,0,0,0,0,n,0,0,0,0,(r+o)*c,-1,0,0,2*r*o*c,0])}function me(t){let e=t[0],o=t[1],r=t[2],n=t[3],c=e+e,i=o+o,s=r+r,l=e*c,a=o*i,h=r*s,L=e*i,u=e*s,d=o*s,I=n*c,m=n*i,f=n*s;return new Float32Array([1-(a+h),L+f,u-m,0,L-f,1-(l+h),d+I,0,u+m,d-I,1-(l+a),0,0,0,0,1])}function he(t,e){let o=e[0],r=e[1],n=e[2],c=e[3];return[t[0]*o+t[4]*r+t[8]*n+t[12]*c,t[1]*o+t[5]*r+t[9]*n+t[13]*c,t[2]*o+t[6]*r+t[10]*n+t[14]*c,t[3]*o+t[7]*r+t[11]*n+t[15]*c]}var Rt={IL:0,CL:1,T:2},k={RED_BLUE:"redblue",GRAYSCALE:"grayscale",RAINBOW:"rainbow",SPECTRAL:"spectral",HOT_COLD:"hotcold",PHASE:"phase"},q={AMPLITUDE:"amplitude",ENVELOPE:"envelope",PHASE:"phase",GRADIENT:"gradient",VARIANCE:"variance",DIP:"dip"};function Ie(t,e,o,r=1){let n=Math.cbrt(Math.max(1,t)*Math.max(1,e)*Math.max(1,o)),c=r*(t/n),i=r*(e/n),s=r*(o/n);return{sx:c,sy:i,sz:s}}function $(t,e,o,r){let n=(t-e)/(o-e);return-r+n*(2*r)}function Ke(t,e,o,r){return(1-(t-e)/Math.max(1e-9,o-e))*(r*2)-r}function Ft(t,e,o,r){let n=(t-e)/(o-e);return pt(Math.round(n*(r-1)),0,r-1)}function Me(t,{IL_COUNT:e,CL_COUNT:o,TIME_COUNT:r,ilValue:n,IL_MIN:c,IL_MAX:i,alpha:s=255,sampleFormat:l=null,bytesPerSample:a=1,clipValue:h=null,colormapMode:L=k.RED_BLUE,attributeMode:u=q.AMPLITUDE}){let d=Ft(n,c,i,e),I=cn(t,d,e,o,r,s,l,a,h,L,u);return{mode:Rt.IL,rgba:I,width:o,height:r,index:d}}function xe(t,{IL_COUNT:e,CL_COUNT:o,TIME_COUNT:r,clValue:n,CL_MIN:c,CL_MAX:i,alpha:s=255,sampleFormat:l=null,bytesPerSample:a=1,clipValue:h=null,colormapMode:L=k.RED_BLUE,attributeMode:u=q.AMPLITUDE}){let d=Ft(n,c,i,o),I=ln(t,d,e,o,r,s,l,a,h,L,u);return{mode:Rt.CL,rgba:I,width:e,height:r,index:d}}function _e(t,{IL_COUNT:e,CL_COUNT:o,TIME_COUNT:r,tValue:n,T_MIN:c,T_MAX:i,alpha:s=255,sampleFormat:l=null,bytesPerSample:a=1,clipValue:h=null,colormapMode:L=k.RED_BLUE,attributeMode:u=q.AMPLITUDE}){let d=Ft(n,c,i,r),I=un(t,d,e,o,r,s,l,a,h,L,u);return{mode:Rt.T,rgba:I,width:e,height:o,index:d}}function V(t,e,o,r){if(t instanceof Float16Array||t instanceof Float32Array)return(t[e]-.5)*2;if(t instanceof Uint8Array){if(!o||r===1)return(t[e]/255-.5)*2;let c=e*r;if(c+r>t.length)return 0;let i=new DataView(t.buffer,t.byteOffset+c,r),s;switch(o.code){case 1:s=tn(i.getUint32(0,!1));break;case 2:s=i.getInt32(0,!1);break;case 3:s=i.getInt16(0,!1);break;case 5:s=i.getFloat32(0,!1);break;case 8:s=i.getInt8(0);break;default:return(t[c]/255-.5)*2}return s}return((t[e]||0)-.5)*2}function tn(t){if(t===0)return 0;let e=t>>>31?-1:1,o=t>>>24&127,r=(t&16777215)/16777216;return e*r*Math.pow(16,o-64)}function ge(t,e,o){t=t%360;let r=(1-Math.abs(2*o-1))*e,n=r*(1-Math.abs(t/60%2-1)),c=o-r/2,i,s,l;return t<60?(i=r,s=n,l=0):t<120?(i=n,s=r,l=0):t<180?(i=0,s=r,l=n):t<240?(i=0,s=n,l=r):t<300?(i=n,s=0,l=r):(i=r,s=0,l=n),{r:Math.round((i+c)*255),g:Math.round((s+c)*255),b:Math.round((l+c)*255)}}function Te(t,e,o,r){let n=Math.min(5e4,r),c=Math.max(1,Math.floor(r/n)),i=[];for(let l=0;l<r;l+=c){let a=V(t,l,e,o);i.push(Math.abs(a))}i.sort((l,a)=>l-a);let s=Math.min(i.length-1,Math.floor(i.length*.98));return Math.max(1e-9,i[s]||1)}function en(t,e=1){let o=Math.max(-1,Math.min(1,t/e)),c=(Math.sign(o)*Math.pow(Math.abs(o),1/1.2)+1)/2,i=Math.round(255*c);return{r:i,g:i,b:i}}function nn(t,e=1){let o=Math.max(-1,Math.min(1,t/e)),n=Math.sign(o)*Math.pow(Math.abs(o),1/1.2);if(n>=0){let c=Math.abs(n);return{r:Math.round(255*c),g:Math.round(100*c*.3),b:Math.round(100*c*.2)}}else{let c=Math.abs(n);return{r:Math.round(100*c*.2),g:Math.round(200*c*.7),b:Math.round(255*c)}}}function on(t,e=1){let r=(Math.max(-1,Math.min(1,t/e))+1)/2;if(r<.2){let n=r/.2;return{r:255,g:Math.round(255*n),b:0}}else if(r<.4){let n=(r-.2)/.2;return{r:Math.round(255*(1-n)),g:255,b:0}}else if(r<.6){let n=(r-.4)/.2;return{r:0,g:255,b:Math.round(255*n)}}else if(r<.8){let n=(r-.6)/.2;return{r:0,g:Math.round(255*(1-n)),b:255}}else{let n=(r-.8)/.2;return{r:Math.round(255*n),g:0,b:255}}}function rn(t,e=1){let n=(1-(Math.max(-1,Math.min(1,t/e))+1)/2)*270;return ge(n,1,.5)}function sn(t,e=1){let o=Math.max(-1,Math.min(1,t/e));if(o>=0){let r=o;if(r<.33){let n=r/.33;return{r:Math.round(255*n),g:0,b:0}}else if(r<.66){let n=(r-.33)/.33;return{r:255,g:Math.round(255*n),b:0}}else{let n=(r-.66)/.34;return{r:255,g:255,b:Math.round(255*n)}}}else{let r=-o;if(r<.33){let n=r/.33;return{r:0,g:0,b:Math.round(255*n)}}else if(r<.66){let n=(r-.33)/.33;return{r:0,g:Math.round(255*n),b:255}}else{let n=(r-.66)/.34;return{r:Math.round(255*n),g:255,b:255}}}}function an(t,e=1){let o=Math.max(-1,Math.min(1,t/e)),r=Math.abs(o),n=(o+1)*180;return ge(n,1,r*.5+.5)}function zt(t,e=1,o=k.RED_BLUE){switch(o){case k.GRAYSCALE:return en(t,e);case k.RAINBOW:return on(t,e);case k.SPECTRAL:return rn(t,e);case k.HOT_COLD:return sn(t,e);case k.PHASE:return an(t,e);case k.RED_BLUE:default:return nn(t,e)}}function Gt(t,e,o,r,n,c,i,s){if(s===q.AMPLITUDE)return V(t,e,c,i);let l=e%n,a=Math.floor(e/n%r),h=Math.floor(e/(r*n)),L=V(t,e,c,i);switch(s){case q.ENVELOPE:{let u=l>0?V(t,e-1,c,i):0,d=l<n-1?V(t,e+1,c,i):0;return Math.sqrt(L*L+Math.pow((d-u)/2,2))}case q.PHASE:{let u=l>0?V(t,e-1,c,i):0,I=((l<n-1?V(t,e+1,c,i):0)-u)/2;return Math.atan2(I,L)/Math.PI}case q.GRADIENT:{let u=0;if(h>0){let d=L-V(t,e-r*n,c,i);u+=d*d}if(h<o-1){let d=L-V(t,e+r*n,c,i);u+=d*d}if(a>0){let d=L-V(t,e-n,c,i);u+=d*d}if(a<r-1){let d=L-V(t,e+n,c,i);u+=d*d}if(l>0){let d=L-V(t,e-1,c,i);u+=d*d}if(l<n-1){let d=L-V(t,e+1,c,i);u+=d*d}return Math.sqrt(u/6)}case q.VARIANCE:{let u=[];for(let m=-1;m<=1;m++)for(let f=-1;f<=1;f++)for(let x=-1;x<=1;x++){let g=h+m,p=a+f,M=l+x;if(g>=0&&g<o&&p>=0&&p<r&&M>=0&&M<n){let b=(g*r+p)*n+M;u.push(V(t,b,c,i))}}if(u.length===0)return 0;let d=u.reduce((m,f)=>m+f,0)/u.length,I=u.reduce((m,f)=>m+(f-d)*(f-d),0)/u.length;return Math.sqrt(I)}case q.DIP:{let u=0,d=0;if(h>0&&h<o-1){let I=Math.abs(V(t,e+r*n,c,i)-V(t,e-r*n,c,i));I>u&&(u=I,d=Math.atan(I))}if(a>0&&a<r-1){let I=Math.abs(V(t,e+n,c,i)-V(t,e-n,c,i));I>u&&(u=I,d=Math.atan(I))}return d/(Math.PI/2)}default:return L}}function cn(t,e,o,r,n,c=255,i=null,s=1,l=null,a=k.RED_BLUE,h=q.AMPLITUDE){let L=r,u=n,d=new Uint8Array(L*u*4);for(let m=0;m<d.length;m+=4)d[m]=255,d[m+1]=255,d[m+2]=255,d[m+3]=255;let I=l;if(!I){let m=L*u,f=[];for(let g=0;g<n;g++)for(let p=0;p<r;p++){let M=(e*r+p)*n+g,b=V(t,M,i,s);f.push(Math.abs(b))}f.sort((g,p)=>g-p);let x=Math.min(f.length-1,Math.floor(f.length*.98));I=Math.max(1e-9,f[x]||1)}for(let m=0;m<n;m++)for(let f=0;f<r;f++){let x=(e*r+f)*n+m,g=Gt(t,x,o,r,n,i,s,h),p=zt(g,I,a),M=(m*r+f)*4;d[M]=p.r,d[M+1]=p.g,d[M+2]=p.b,d[M+3]=c}return d}function be(t,e,o){let{IL_MIN:r,IL_MAX:n,CL_MIN:c,CL_MAX:i,T_MIN:s,T_MAX:l}=e,{sx:a,sy:h,sz:L}=o,u=$(t,r,n,a),d=$(s,s,l,h),I=$(l,s,l,h),m=$(c,c,i,L),f=$(i,c,i,L);return{sliceX:u,yTop:d,yBot:I,zMin:m,zMax:f}}function ln(t,e,o,r,n,c=255,i=null,s=1,l=null,a=k.RED_BLUE,h=q.AMPLITUDE){let L=o,u=n,d=new Uint8Array(L*u*4);for(let m=0;m<d.length;m+=4)d[m]=255,d[m+1]=255,d[m+2]=255,d[m+3]=255;let I=l;if(!I){let m=L*u,f=[];for(let g=0;g<n;g++)for(let p=0;p<o;p++){let M=(p*r+e)*n+g,b=V(t,M,i,s);f.push(Math.abs(b))}f.sort((g,p)=>g-p);let x=Math.min(f.length-1,Math.floor(f.length*.98));I=Math.max(1e-9,f[x]||1)}for(let m=0;m<n;m++)for(let f=0;f<o;f++){let x=(f*r+e)*n+m,g=Gt(t,x,o,r,n,i,s,h),p=zt(g,I,a),M=(m*o+f)*4;d[M]=p.r,d[M+1]=p.g,d[M+2]=p.b,d[M+3]=c}return d}function un(t,e,o,r,n,c=255,i=null,s=1,l=null,a=k.RED_BLUE,h=q.AMPLITUDE){let L=o,u=r,d=new Uint8Array(L*u*4);for(let m=0;m<d.length;m+=4)d[m]=255,d[m+1]=255,d[m+2]=255,d[m+3]=255;let I=l;if(!I){let m=L*u,f=[];for(let g=0;g<r;g++)for(let p=0;p<o;p++){let M=(p*r+g)*n+e,b=V(t,M,i,s);f.push(Math.abs(b))}f.sort((g,p)=>g-p);let x=Math.min(f.length-1,Math.floor(f.length*.98));I=Math.max(1e-9,f[x]||1)}for(let m=0;m<r;m++){let f=r-1-m;for(let x=0;x<o;x++){let g=(x*r+f)*n+e,p=Gt(t,g,o,r,n,i,s,h),M=zt(p,I,a),b=(m*o+x)*4;d[b]=M.r,d[b+1]=M.g,d[b+2]=M.b,d[b+3]=c}}return d}function Ee(t,e,o){let{IL_MIN:r,IL_MAX:n,CL_MIN:c,CL_MAX:i,T_MIN:s,T_MAX:l}=e,{sx:a,sy:h,sz:L}=o,u=$(t,c,i,L),d=$(r,r,n,a),I=$(n,r,n,a),m=$(s,s,l,h),f=$(l,s,l,h);return{sliceZ:u,xMin:d,xMax:I,yTop:m,yBot:f}}function Ce(t,e,o){let{IL_MIN:r,IL_MAX:n,CL_MIN:c,CL_MAX:i,T_MIN:s,T_MAX:l}=e,{sx:a,sy:h,sz:L}=o,u=Ke(t,s,l,h),d=$(r,r,n,a),I=$(n,r,n,a),m=$(c,c,i,L),f=$(i,c,i,L);return{sliceY:u,xMin:d,xMax:I,zMin:m,zMax:f}}var dn=[1,1,1],At=[.35,.85,1],St=[.2,1,.2],vt=[1,.7,.2];function Q(t,e,o,r,n,c,i,s){t.push(e,o,r,s[0],s[1],s[2]),t.push(n,c,i,s[0],s[1],s[2])}function fn(t){let{sx:e,sy:o,sz:r}=t,n=-1*e,c=1*e,i=-1*o,s=1*o,l=-1*r,a=1*r,h=[];Q(h,n,s,l,c,s,l,At),Q(h,n,s,l,n,s,a,St),Q(h,n,i,l,n,s,l,vt);let L=[[n,i,l,c,i,l],[c,i,l,c,i,a],[c,i,a,n,i,a],[n,i,a,n,i,l],[n,s,l,c,s,l],[c,s,l,c,s,a],[c,s,a,n,s,a],[n,s,a,n,s,l],[n,i,l,n,s,l],[c,i,l,c,s,l],[c,i,a,c,s,a],[n,i,a,n,s,a]];for(let u of L){let d=u[1]===s&&u[2]===l&&(u[0]===n&&u[3]===c||u[0]===c&&u[3]===n),I=u[1]===s&&u[0]===n&&(u[2]===l&&u[5]===a||u[2]===a&&u[5]===l),m=u[0]===n&&u[2]===l&&(u[1]===i&&u[4]===s||u[1]===s&&u[4]===i);d||I||m||Q(h,u[0],u[1],u[2],u[3],u[4],u[5],dn)}return h}function ye(t){return new Float32Array(fn(t))}function Xt(t,e,o,r,n,c){let{sx:i,sy:s,sz:l}=c,a=-1*i,h=1*i,L=-1*s,u=1*s,d=-1*l,I=1*l;if(e===0||e===1){let m=e===0?h:a;for(let f=1;f<o;f++){let x=st(L,u,f/o);Q(t,m,x,d,m,x,I,n)}for(let f=1;f<r;f++){let x=st(d,I,f/r);Q(t,m,L,x,m,u,x,n)}}if(e===2||e===3){let m=e===2?u:L;for(let f=1;f<o;f++){let x=st(a,h,f/o);Q(t,x,m,d,x,m,I,n)}for(let f=1;f<r;f++){let x=st(d,I,f/r);Q(t,a,m,x,h,m,x,n)}}if(e===4||e===5){let m=e===4?I:d;for(let f=1;f<o;f++){let x=st(a,h,f/o);Q(t,x,L,m,x,u,m,n)}for(let f=1;f<r;f++){let x=st(L,u,f/r);Q(t,a,x,m,h,x,m,n)}}}function Ae(t,e,o){let r=[],{divX:n,divY:c,divZ:i}=o,s=[.25,.25,.25];return(t===4||t===5)&&Xt(r,t,n,c,s,e),(t===0||t===1)&&Xt(r,t,c,i,s,e),(t===2||t===3)&&Xt(r,t,n,i,s,e),new Float32Array(r)}var pn=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];function Se(t){let e=new Set;for(let o=0;o<6;o++)fe(t,pn[o])[2]>0&&e.add(o);return e}function at(t,e,o,r){let n=he(e,[t[0],t[1],t[2],1]);if(Math.abs(n[3])<1e-6)return null;let c=n[0]/n[3],i=n[1]/n[3];return{x:(c*.5+.5)*o,y:(-i*.5+.5)*r}}function ve(t){return`rgb(${Math.round(t[0]*255)},${Math.round(t[1]*255)},${Math.round(t[2]*255)})`}function Ln(t,e){let o=t.x-e.x,r=t.y-e.y;return o*o+r*r}function mn(t,e,o){for(let r of e)if(Ln(t,r)<o)return!0;return!1}function kt(t,e,o,r,n,c,i,s={}){let l=s.inside3??[0,0,0],a=s.offsetPx??12,h=at(r,i,e.width,e.height),L=at(n,i,e.width,e.height);if(!h||!L)return;let u=(h.x+L.x)*.5,d=(h.y+L.y)*.5,I=L.x-h.x,m=L.y-h.y,f=Math.hypot(I,m);if(f<1e-6)return;let x=-m/f,g=I/f,p=at(l,i,e.width,e.height);if(p){let D=p.x-u,U=p.y-d;x*D+g*U>0&&(x=-x,g=-g)}let M=Math.atan2(m,I);(M>Math.PI/2||M<-Math.PI/2)&&(M+=Math.PI);let b=u+x*a,A=d+g*a;t.save(),t.translate(b,A),t.rotate(M),t.font="14px system-ui, Segoe UI, Arial",t.textAlign="center",t.textBaseline="middle";let S=ve(c);t.lineWidth=3,t.strokeStyle="rgba(0,0,0,0.65)",t.fillStyle=S,t.strokeText(o,0,0),t.fillText(o,0,0),t.restore()}function qt(t,e,o,r,n,c,i,s,l,a={}){let h=a.tickPx??10,L=a.textOffsetPx??16,u=a.inside3??[0,0,0],d=a.usedLabelPts??[],I=a.minLabelDistPx??28,m=I*I,f=a.minPxPerStepForNumbers??26,x=at(o,l,e.width,e.height),g=at(r,l,e.width,e.height);if(!x||!g)return;let p=g.x-x.x,M=g.y-x.y,b=Math.hypot(p,M);if(b<1e-6)return;let A=-M/b,S=p/b,D=at(u,l,e.width,e.height);if(D){let Z=(x.x+g.x)*.5,H=(x.y+g.y)*.5,ot=D.x-Z,W=D.y-H;A*ot+S*W>0&&(A=-A,S=-S)}let U=ve(s);i=Math.max(1e-9,i);let R=c-n||1,X=Math.max(1,Math.floor(R/i)),F=b/X,G=1;F<6&&(G=Math.ceil(6/Math.max(1e-6,F)));let Y=F*G>=f,T=0,C=0,N=n,ft=c;for(let Z=N;Z<=ft+1e-9;Z+=i,T++){if(T%G!==0)continue;let H=(Z-n)/R,ot=[o[0]+(r[0]-o[0])*H,o[1]+(r[1]-o[1])*H,o[2]+(r[2]-o[2])*H],W=at(ot,l,e.width,e.height);if(!W)continue;let ht=W.x-A*(h*.5),j=W.y-S*(h*.5),re=W.x+A*(h*.5),ie=W.y+S*(h*.5);if(t.save(),t.lineWidth=2,t.strokeStyle=U,t.beginPath(),t.moveTo(ht,j),t.lineTo(re,ie),t.stroke(),Y){let Pt=F*G<f*1.6?2:1;if(C%Pt===0){let It=W.x+A*L,E=W.y+S*L,v={x:It,y:E};if(!mn(v,d,m)){let P=String(Math.round(Z));t.font="12px system-ui, Segoe UI, Arial",t.textAlign="center",t.textBaseline="middle",t.lineWidth=3,t.strokeStyle="rgba(0,0,0,0.65)",t.strokeText(P,It,E),t.fillStyle=U,t.fillText(P,It,E),d.push(v)}}}t.restore(),C++}}function we({octx:t,overlay:e,mvp:o,scales:r,ranges:n,steps:c,showEdgeLabels:i=!0}){t.clearRect(0,0,e.width,e.height);let s=[],{sx:l,sy:a,sz:h}=r,L=-1*l,u=1*l,d=-1*a,I=1*a,m=-1*h,f=1*h;i&&(kt(t,e,"In-line",[L,I,m],[u,I,m],At,o,{inside3:[0,0,0],offsetPx:14}),kt(t,e,"Cross-line",[L,I,m],[L,I,f],St,o,{inside3:[0,0,0],offsetPx:14}),kt(t,e,"Time (ms)",[L,d,m],[L,I,m],vt,o,{inside3:[0,0,0],offsetPx:14})),qt(t,e,[L,I,m],[u,I,m],n.IL_MIN,n.IL_MAX,c.IL_STEP,At,o,{inside3:[0,0,0],usedLabelPts:s,minLabelDistPx:28,minPxPerStepForNumbers:26}),qt(t,e,[L,I,m],[L,I,f],n.CL_MIN,n.CL_MAX,c.CL_STEP,St,o,{inside3:[0,0,0],usedLabelPts:s,minLabelDistPx:28,minPxPerStepForNumbers:26}),qt(t,e,[L,I,m],[L,d,m],n.T_MIN,n.T_MAX,c.T_STEP,vt,o,{inside3:[0,0,0],usedLabelPts:s,minLabelDistPx:28,minPxPerStepForNumbers:26})}function Ue(t,e,o){let r=t.getBoundingClientRect(),n=(e-r.left)/r.width*2-1,c=(o-r.top)/r.height*2-1,i=n,s=-c,l=i*i+s*s;if(l<=1)return[i,s,Math.sqrt(1-l)];let a=1/Math.sqrt(l);return[i*a,s*a,0]}function hn(t,e){let o=Et(t,e),r=Ot(t,e);if(r<-.999999){let n=Ct(Math.abs(t[0])<.9?Et(t,[1,0,0]):Et(t,[0,1,0]));return[n[0],n[1],n[2],0]}return _t([o[0],o[1],o[2],1+r])}function Ne({wrap:t,gpuCanvas:e,getState:o,setState:r,requestRender:n,clamp:c}){let i=!1,s=[0,0,1],l=[0,0,0,1];t.addEventListener("pointerdown",a=>{i=!0,t.setPointerCapture(a.pointerId),s=Ue(e,a.clientX,a.clientY),l=o().qRot,n()}),t.addEventListener("pointerup",a=>{i=!1,t.releasePointerCapture(a.pointerId),n()}),t.addEventListener("pointermove",a=>{if(!i)return;let h=Ue(e,a.clientX,a.clientY),L=hn(s,h),u=o(),d=_t(yt(L,l));r({...u,qRot:d}),n()}),t.addEventListener("wheel",a=>{a.preventDefault();let h=o(),L=c(h.dist*Math.exp(a.deltaY*.0015),1.2,14);r({...h,dist:L}),n()},{passive:!1})}var B={IL:0,CL:1,T:2};function Pe({mountId:t="leftPanel",IL_MIN:e,IL_MAX:o,CL_MIN:r,CL_MAX:n,T_MAX:c,T_MIN:i,getState:s,setState:l,onToggle:a,onValue:h,requestRender:L}){let u=document.getElementById(t);if(!u)throw new Error(`Missing #${t} in HTML`);u.innerHTML=`
    <div class="lp-title">Slice Controls</div>

    <!-- COLORMAP -->
    <div class="lp-group" id="ctlColormap">
      <div class="lp-rowTop">
        <label class="lp-label" for="selColormap">Colormap:</label>
      </div>
      <select id="selColormap" style="width: 100%; padding: 4px; margin-top: 4px;">
        <option value="redblue">Red/Blue</option>
        <option value="grayscale">Grayscale</option>
        <option value="rainbow">Rainbow</option>
        <option value="spectral">Spectral</option>
        <option value="hotcold">Hot/Cold</option>
        <option value="phase">Phase</option>
      </select>
    </div>

    <!-- ATTRIBUTE -->
    <div class="lp-group" id="ctlAttribute">
      <div class="lp-rowTop">
        <label class="lp-label" for="selAttribute">Attribute:</label>
      </div>
      <select id="selAttribute" style="width: 100%; padding: 4px; margin-top: 4px;">
        <option value="amplitude">Amplitude</option>
        <option value="envelope">Envelope</option>
        <option value="phase">Phase</option>
        <option value="gradient">Gradient</option>
        <option value="variance">Variance</option>
        <option value="dip">Dip</option>
      </select>
    </div>

    <!-- EDGE LABELS -->
    <div class="lp-group" id="ctlEdgeLabels">
      <div class="lp-rowTop">
        <label class="lp-label">
          <input type="checkbox" id="chkEdgeLabels" />
          <span>Show Edge Labels</span>
        </label>
      </div>
    </div>

    <!-- INLINE -->
    <div class="lp-group" id="ctlIL">
      <div class="lp-rowTop">
        <label class="lp-label">
          <input type="checkbox" id="chkIL" />
          <span>Inline</span>
        </label>
        <div class="lp-value" id="valIL">\u2014</div>
      </div>
      <input type="range" id="rngIL" />
      <div class="lp-minmax">
        <span id="minIL">\u2014</span>
        <span id="maxIL">\u2014</span>
      </div>
    </div>

    <!-- CROSSLINE -->
    <div class="lp-group" id="ctlCL">
      <div class="lp-rowTop">
        <label class="lp-label">
          <input type="checkbox" id="chkCL" />
          <span>Cross-line</span>
        </label>
        <div class="lp-value" id="valCL">\u2014</div>
      </div>
      <input type="range" id="rngCL" />
      <div class="lp-minmax">
        <span id="minCL">\u2014</span>
        <span id="maxCL">\u2014</span>
      </div>
    </div>

    <!-- TIME -->
    <div class="lp-group" id="ctlT">
      <div class="lp-rowTop">
        <label class="lp-label">
          <input type="checkbox" id="chkT" />
          <span>Time (ms)</span>
        </label>
        <div class="lp-value" id="valT">\u2014</div>
      </div>
      <input type="range" id="rngT" />
      <div class="lp-minmax">
        <span id="minT">\u2014</span>
        <span id="maxT">\u2014</span>
      </div>
    </div>
  `;let d=u.querySelector("#selColormap"),I=u.querySelector("#selAttribute"),m=u.querySelector("#chkEdgeLabels"),f=u.querySelector("#chkIL"),x=u.querySelector("#chkCL"),g=u.querySelector("#chkT"),p=u.querySelector("#rngIL"),M=u.querySelector("#rngCL"),b=u.querySelector("#rngT"),A=u.querySelector("#valIL"),S=u.querySelector("#valCL"),D=u.querySelector("#valT");u.querySelector("#minIL").textContent=String(e),u.querySelector("#maxIL").textContent=String(o),u.querySelector("#minCL").textContent=String(r),u.querySelector("#maxCL").textContent=String(n),u.querySelector("#minT").textContent=String(i),u.querySelector("#maxT").textContent=String(c),p.min=e,p.max=o,p.step=1,M.min=r,M.max=n,M.step=1,b.min=i,b.max=c,b.step=1;let U=Math.round((e+o)/2),R=Math.round((r+n)/2),X=Math.round((i+c)/2);function F(){let T=s();d.value=T.colormapMode||k.RED_BLUE,I.value=T.attributeMode||q.AMPLITUDE,m.checked=T.showEdgeLabels!==!1,f.checked=!!T.enabledIL,x.checked=!!T.enabledCL,g.checked=!!T.enabledT,p.disabled=!f.checked,M.disabled=!x.checked,b.disabled=!g.checked,u.querySelector("#ctlIL").classList.toggle("lp-disabled",!f.checked),u.querySelector("#ctlCL").classList.toggle("lp-disabled",!x.checked),u.querySelector("#ctlT").classList.toggle("lp-disabled",!g.checked),p.value=String(T.IL_SLICE_VALUE??U),M.value=String(T.CL_SLICE_VALUE??R),b.value=String(T.T_SLICE_VALUE??X),A.textContent=String(p.value),S.textContent=String(M.value),D.textContent=String(b.value)}function G(){let C={...s()};C.IL_SLICE_VALUE==null&&(C.IL_SLICE_VALUE=U),C.CL_SLICE_VALUE==null&&(C.CL_SLICE_VALUE=R),C.T_SLICE_VALUE==null&&(C.T_SLICE_VALUE=X),l(C)}G(),F(),d.addEventListener("change",()=>{let T=s(),C=d.value;l({...T,colormapMode:C});let N=s();N.enabledIL&&h?.(B.IL,N.IL_SLICE_VALUE),N.enabledCL&&h?.(B.CL,N.CL_SLICE_VALUE),N.enabledT&&h?.(B.T,N.T_SLICE_VALUE),L()}),I.addEventListener("change",()=>{let T=s(),C=I.value;l({...T,attributeMode:C});let N=s();N.enabledIL&&h?.(B.IL,N.IL_SLICE_VALUE),N.enabledCL&&h?.(B.CL,N.CL_SLICE_VALUE),N.enabledT&&h?.(B.T,N.T_SLICE_VALUE),L()}),m.addEventListener("change",()=>{let T=s();l({...T,showEdgeLabels:m.checked}),L()}),f.addEventListener("change",()=>{let T=f.checked;p.disabled=!T,u.querySelector("#ctlIL").classList.toggle("lp-disabled",!T);let C=s();l({...C,enabledIL:T}),T?(a?.(B.IL,!0),h?.(B.IL,Number(p.value))):a?.(B.IL,!1),L()}),x.addEventListener("change",()=>{let T=x.checked;M.disabled=!T,u.querySelector("#ctlCL").classList.toggle("lp-disabled",!T);let C=s();l({...C,enabledCL:T}),T?(a?.(B.CL,!0),h?.(B.CL,Number(M.value))):a?.(B.CL,!1),L()}),g.addEventListener("change",()=>{let T=g.checked;b.disabled=!T,u.querySelector("#ctlT").classList.toggle("lp-disabled",!T);let C=s();l({...C,enabledT:T}),T?(a?.(B.T,!0),h?.(B.T,Number(b.value))):a?.(B.T,!1),L()}),p.addEventListener("input",()=>{A.textContent=String(p.value);let T=Number(p.value),C=s();l({...C,IL_SLICE_VALUE:T}),f.checked&&h?.(B.IL,T),L()}),M.addEventListener("input",()=>{S.textContent=String(M.value);let T=Number(M.value),C=s();l({...C,CL_SLICE_VALUE:T}),x.checked&&h?.(B.CL,T),L()}),b.addEventListener("input",()=>{D.textContent=String(b.value);let T=Number(b.value),C=s();l({...C,T_SLICE_VALUE:T}),g.checked&&h?.(B.T,T),L()});let Y=s();Y.enabledIL&&h?.(B.IL,Y.IL_SLICE_VALUE),Y.enabledCL&&h?.(B.CL,Y.CL_SLICE_VALUE),Y.enabledT&&h?.(B.T,Y.T_SLICE_VALUE)}async function Be(t){if(!navigator.gpu)throw new Error("WebGPU not supported");let e=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(console.log(e),!e)throw new Error("No WebGPU adapter found");let o=await e.requestDevice(),r=t.getContext("webgpu"),n=navigator.gpu.getPreferredCanvasFormat();return{adapter:e,device:o,context:r,format:n}}function wt({gpuCanvas:t,overlay:e,context:o,device:r,format:n}){let c=Math.max(1,window.devicePixelRatio||1),i=Math.floor(t.clientWidth*c),s=Math.floor(t.clientHeight*c);(t.width!==i||t.height!==s)&&(t.width=i,t.height=s,e.width=i,e.height=s),o.configure({device:r,format:n,alphaMode:"opaque"})}function Oe({device:t,gpuCanvas:e,depthTex:o}){return(!o||o.width!==e.width||o.height!==e.height)&&(o?.destroy?.(),o=t.createTexture({size:[e.width,e.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT})),o}function Yt(t,e){return t.createBuffer({size:e,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}function $t(t,e){let o=t.createBuffer({size:e.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return t.queue.writeBuffer(o,0,e),o}function Ve(t,e,o){let r=t.createShaderModule({code:`
struct Uniforms {
  mvp : mat4x4<f32>,
  sliceParams0 : vec4<f32>,
  sliceParams1 : vec4<f32>,
}
@group(0) @binding(0) var<uniform> u : Uniforms;

struct VSOut {
  @builtin(position) pos : vec4<f32>,
  @location(0) col : vec3<f32>,
};

@vertex
fn vs_main(@location(0) p : vec3<f32>, @location(1) c : vec3<f32>) -> VSOut {
  var o : VSOut;
  o.pos = u.mvp * vec4<f32>(p, 1.0);
  o.col = c;
  return o;
}

@fragment
fn fs_main(i : VSOut) -> @location(0) vec4<f32> {
  return vec4<f32>(i.col, 1.0);
}
`}),n=t.createRenderPipeline({layout:"auto",vertex:{module:r,entryPoint:"vs_main",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}]},fragment:{module:r,entryPoint:"fs_main",targets:[{format:e}]},primitive:{topology:"line-list"},depthBias:-2,depthBiasSlopeScale:-2,depthBiasClamp:0,depthStencil:{format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less"}}),c=t.createBindGroup({layout:n.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}}]});return{pipeline:n,bindGroup:c}}function De(t,e){let o=t.createShaderModule({code:`
struct Uniforms {
  mvp : mat4x4<f32>,
  // sliceParams0 = (a0, a1, a2, mode)
  // sliceParams1 = (b0, b1, _, _)
  // mode: 0=IL, 1=CL, 2=T
  sliceParams0 : vec4<f32>,
  sliceParams1 : vec4<f32>,
};

@group(0) @binding(0) var<uniform> u : Uniforms;
@group(0) @binding(1) var s : sampler;
@group(0) @binding(2) var t : texture_2d<f32>;

struct VSOut {
  @builtin(position) pos : vec4<f32>,
  @location(0) uv : vec2<f32>,
};

@vertex
fn vs(@location(0) p : vec2<f32>, @location(1) uv : vec2<f32>) -> VSOut {
  var o : VSOut;

  let mode = i32(u.sliceParams0.w + 0.5);

  if (mode == 0) {
    // IL: X=const, Y=TIME, Z=CL
    let sliceX = u.sliceParams0.x;
    let yTop   = u.sliceParams0.y;
    let yBot   = u.sliceParams0.z;
    let zMin   = u.sliceParams1.x;
    let zMax   = u.sliceParams1.y;

    let y = mix(yTop, yBot, p.y);
    let z = mix(zMin, zMax, p.x);
    o.pos = u.mvp * vec4<f32>(vec3<f32>(sliceX, y, z), 1.0);

  } else if (mode == 1) {
    // CL: Z=const, X=IL, Y=TIME
    let sliceZ = u.sliceParams0.x;
    let yTop   = u.sliceParams0.y;
    let yBot   = u.sliceParams0.z;
    let xMin   = u.sliceParams1.x;
    let xMax   = u.sliceParams1.y;

    let x = mix(xMin, xMax, p.x);
    let y = mix(yTop, yBot, p.y);
    o.pos = u.mvp * vec4<f32>(vec3<f32>(x, y, sliceZ), 1.0);

  } else {
    // T: Y=const, X=IL, Z=CL
    let sliceY = u.sliceParams0.x;
    let xMin   = u.sliceParams0.y;
    let xMax   = u.sliceParams0.z;
    let zMin   = u.sliceParams1.x;
    let zMax   = u.sliceParams1.y;

    let x = mix(xMin, xMax, p.x);
    let z = mix(zMin, zMax, p.y);
    o.pos = u.mvp * vec4<f32>(vec3<f32>(x, sliceY, z), 1.0);
  }

  o.uv = uv;
  return o;
}

@fragment
fn fs(i : VSOut) -> @location(0) vec4<f32> {
  return textureSample(t, s, i.uv);
}
`});return t.createRenderPipeline({layout:"auto",vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:e}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less"}})}function Re(t,e,o,r,n){return t.createBindGroup({layout:e.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:r},{binding:2,resource:n}]})}function Fe(t,e,o){return t.createTexture({size:[e,o],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})}function gt(t,e,o,r,n){t.queue.writeTexture({texture:e},o,{bytesPerRow:r*4},{width:r,height:n})}function ze(t){return t.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"})}var An=document.getElementById("wrap"),K=document.getElementById("gpu"),bt=document.getElementById("overlay"),Sn=bt.getContext("2d"),vn=document.getElementById("hud"),z={IL:0,CL:1,T:2},_=null,Lt=null,nt=null,Tt=null,O={enabledIL:!1,enabledCL:!1,enabledT:!1,IL_SLICE_VALUE:0,CL_SLICE_VALUE:0,T_SLICE_VALUE:0,colormapMode:k.RED_BLUE,attributeMode:q.AMPLITUDE,showEdgeLabels:!0,dist:6,qRot:_t(yt(Vt([0,1,0],2.1),Vt([1,0,0],-0)))},Zt=()=>O,Ge=t=>{O=t,lt()},Wt=!1,Xe="";function wn(t){let e=t.qRot.map(c=>c.toFixed(4)).join(","),o=t.dist.toFixed(3),r=K.width,n=K.height;return[e,o,t.enabledIL,t.enabledCL,t.enabledT,t.IL_SLICE_VALUE,t.CL_SLICE_VALUE,t.T_SLICE_VALUE,t.colormapMode||"redblue",t.attributeMode||"amplitude",t.showEdgeLabels!==!1,`${r}x${n}`].join("|")}function lt(){let t=wn(O);t!==Xe&&(Xe=t,!Wt&&(Wt=!0,requestAnimationFrame(()=>{Wt=!1,Bn()})))}var Qt=!1,w=null,mt=null,ut=null,Ut=null,Kt=null,qe=null,Ye=null,$e=null,He=0,te=null,ee=null,Ze=null,Nt=null,ne=null,Un=6,et=null;function jt(){return{enabled:!1,value:0,w:0,h:0,rgba:null,tex:null,ubuf:null,bindGroup:null}}var y={IL:jt(),CL:jt(),T:jt()};function We(){return!!(Qt&&w&&mt&&ut&&et&&_&&Lt&&nt)}function Nn(t){t.ubuf||(t.ubuf=Yt(w,96))}function Jt(t,e,o,r){t.tex?.destroy?.(),t.tex=Fe(w,e,o),gt(w,t.tex,r,e,o),t.w=e,t.h=o,t.rgba=r,Nn(t),t.bindGroup=Re(w,Nt,t.ubuf,Ze,t.tex.createView())}function ct(t,e){if(!We())return;let o;if(t===z.IL){o=Me(et,{IL_COUNT:_.IL_COUNT,CL_COUNT:_.CL_COUNT,TIME_COUNT:_.TIME_COUNT,ilValue:e,IL_MIN:_.IL_MIN,IL_MAX:_.IL_MAX,alpha:255,sampleFormat:_.sampleFormat,bytesPerSample:_.sampleFormat?.bytesPerSample||1,clipValue:Tt,colormapMode:O.colormapMode,attributeMode:O.attributeMode});let n=y.IL;n.value=e,!n.tex||n.w!==o.width||n.h!==o.height?Jt(n,o.width,o.height,o.rgba):(gt(w,n.tex,o.rgba,o.width,o.height),n.rgba=o.rgba);return}if(t===z.CL){o=xe(et,{IL_COUNT:_.IL_COUNT,CL_COUNT:_.CL_COUNT,TIME_COUNT:_.TIME_COUNT,clValue:e,CL_MIN:_.CL_MIN,CL_MAX:_.CL_MAX,alpha:255,sampleFormat:_.sampleFormat,bytesPerSample:_.sampleFormat?.bytesPerSample||1,clipValue:Tt,colormapMode:O.colormapMode,attributeMode:O.attributeMode});let n=y.CL;n.value=e,!n.tex||n.w!==o.width||n.h!==o.height?Jt(n,o.width,o.height,o.rgba):(gt(w,n.tex,o.rgba,o.width,o.height),n.rgba=o.rgba);return}o=_e(et,{IL_COUNT:_.IL_COUNT,CL_COUNT:_.CL_COUNT,TIME_COUNT:_.TIME_COUNT,tValue:e,T_MIN:_.T_MIN,T_MAX:_.T_MAX,alpha:255,sampleFormat:_.sampleFormat,bytesPerSample:_.sampleFormat?.bytesPerSample||1,clipValue:Tt,colormapMode:O.colormapMode,attributeMode:O.attributeMode});let r=y.T;r.value=e,!r.tex||r.w!==o.width||r.h!==o.height?Jt(r,o.width,o.height,o.rgba):(gt(w,r.tex,o.rgba,o.width,o.height),r.rgba=o.rgba)}async function oe(t){et=t.volume,_=t.meta,await Pn(et,_)}async function Pn(t,e){if(Qt)return;if(Qt=!0,!navigator.gpu){vn.textContent="WebGPU not supported in this browser.";return}_=e,et=t,Lt={IL_MIN:_.IL_MIN,IL_MAX:_.IL_MAX,CL_MIN:_.CL_MIN,CL_MAX:_.CL_MAX,T_MIN:_.T_MIN,T_MAX:_.T_MAX},O={...O,IL_SLICE_VALUE:_.INIT_IL_SLICE_VALUE??Math.round((_.IL_MIN+_.IL_MAX)/2),CL_SLICE_VALUE:_.INIT_CL_SLICE_VALUE??Math.round((_.CL_MIN+_.CL_MAX)/2),T_SLICE_VALUE:_.INIT_T_SLICE_VALUE??Math.round((_.T_MIN+_.T_MAX)/2)},nt=Ie(_.IL_COUNT,_.TIME_COUNT,_.CL_COUNT,1);let o=_.IL_COUNT*_.CL_COUNT*_.TIME_COUNT;Tt=Te(et,_.sampleFormat,_.sampleFormat?.bytesPerSample||1,o),console.log("Estimated clip value:",Tt),{device:w,context:mt,format:ut}=await Be(K),window.addEventListener("resize",()=>{wt({gpuCanvas:K,overlay:bt,context:mt,device:w,format:ut}),lt()}),wt({gpuCanvas:K,overlay:bt,context:mt,device:w,format:ut}),Ut=null,Kt=Yt(w,96);let r=Ve(w,ut,Kt);qe=r.pipeline,Ye=r.bindGroup;let n=ye(nt);$e=$t(w,n),He=n.length/6;let c={divX:6,divY:4,divZ:6};te=new Array(6),ee=new Array(6);for(let s=0;s<6;s++){let l=Ae(s,nt,c);te[s]=$t(w,l),ee[s]=l.length/6}let i=new Float32Array([0,0,0,0,1,0,1,0,1,1,1,1,0,0,0,0,1,1,1,1,0,1,0,1]);ne=w.createBuffer({size:i.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),w.queue.writeBuffer(ne,0,i),Ze=ze(w),Nt=De(w,ut),y.IL.enabled=!!O.enabledIL,y.CL.enabled=!!O.enabledCL,y.T.enabled=!!O.enabledT,y.IL.enabled&&ct(z.IL,O.IL_SLICE_VALUE),y.CL.enabled&&ct(z.CL,O.CL_SLICE_VALUE),y.T.enabled&&ct(z.T,O.T_SLICE_VALUE),Ne({wrap:An,gpuCanvas:K,getState:Zt,setState:Ge,requestRender:lt,clamp:pt}),Pe({mountId:"leftPanel",IL_MIN:_.IL_MIN,IL_MAX:_.IL_MAX,CL_MIN:_.CL_MIN,CL_MAX:_.CL_MAX,T_MIN:_.T_MIN,T_MAX:_.T_MAX,getState:Zt,setState:Ge,onToggle:(s,l)=>{if(s===z.IL&&(y.IL.enabled=l),s===z.CL&&(y.CL.enabled=l),s===z.T&&(y.T.enabled=l),l){let a=Zt();s===z.IL&&ct(s,a.IL_SLICE_VALUE),s===z.CL&&ct(s,a.CL_SLICE_VALUE),s===z.T&&ct(s,a.T_SLICE_VALUE)}lt()},onValue:(s,l)=>{ct(s,l),lt()},requestRender:lt}),lt()}function Bn(){if(!We())return;try{window.BottomBarHUD?.beginFrame?.()}catch{}wt({gpuCanvas:K,overlay:bt,context:mt,device:w,format:ut}),Ut=Oe({device:w,gpuCanvas:K,depthTex:Ut});let t=K.width/K.height,e=Le(55*Math.PI/180,t,.05,90),o=me(O.qRot),r=pe(0,0,-O.dist),n=Dt(e,Dt(r,o));w.queue.writeBuffer(Kt,0,n);let c=w.createCommandEncoder(),i=c.beginRenderPass({colorAttachments:[{view:mt.getCurrentTexture().createView(),loadOp:"clear",storeOp:"store",clearValue:{r:.18,g:.18,b:.18,a:1}}],depthStencilAttachment:{view:Ut.createView(),depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:1}}),s=Se(O.qRot);if(Nt){let l=function(a,h){if(!a.enabled||!a.bindGroup||!a.ubuf)return;w.queue.writeBuffer(a.ubuf,0,n);let L,u;if(h===z.IL){let d=be(a.value,Lt,nt);L=[d.sliceX,d.yTop,d.yBot,z.IL],u=[d.zMin,d.zMax,0,0]}else if(h===z.CL){let d=Ee(a.value,Lt,nt);L=[d.sliceZ,d.yTop,d.yBot,z.CL],u=[d.xMin,d.xMax,0,0]}else{let d=Ce(a.value,Lt,nt);L=[d.sliceY,d.xMin,d.xMax,z.T],u=[d.zMin,d.zMax,0,0]}w.queue.writeBuffer(a.ubuf,64,new Float32Array([...L,...u])),i.setBindGroup(0,a.bindGroup),i.draw(Un)};i.setPipeline(Nt),i.setVertexBuffer(0,ne),l(y.IL,z.IL),l(y.CL,z.CL),l(y.T,z.T)}i.setPipeline(qe),i.setBindGroup(0,Ye),i.setVertexBuffer(0,$e),i.draw(He);for(let l=0;l<6;l++){if(s.has(l))continue;let a=ee[l];a&&(i.setVertexBuffer(0,te[l]),i.draw(a))}i.end(),w.queue.submit([c.finish()]),we({octx:Sn,overlay:bt,mvp:n,scales:nt,ranges:Lt,steps:{IL_STEP:_.IL_STEP,CL_STEP:_.CL_STEP,T_STEP:_.T_STEP},showEdgeLabels:O.showEdgeLabels});try{let l=(y.IL.enabled&&y.IL.rgba?y.IL.rgba.byteLength:0)+(y.CL.enabled&&y.CL.rgba?y.CL.rgba.byteLength:0)+(y.T.enabled&&y.T.rgba?y.T.rgba.byteLength:0),a=(y.IL.enabled?y.IL.w*y.IL.h*4:0)+(y.CL.enabled?y.CL.w*y.CL.h*4:0)+(y.T.enabled?y.T.w*y.T.h*4:0);window.BottomBarHUD?.endFrame?.({qRot:O.qRot,volumeBytes:et?.byteLength??0,volumeDims:[_.IL_COUNT,_.CL_COUNT,_.TIME_COUNT],sliceCpuBytes:l,sliceGpuBytes:a})}catch{}}(function(){let t="bottomBar";function e(p,M,b){return Math.max(M,Math.min(b,p))}function o(p){return(p/(1024*1024)).toFixed(1)+" MB"}function r(p){return p*180/Math.PI}function n(p){let M=((p+180)%360+360)%360-180;return`${Math.round(M)}\xB0`}function c(p){if(!p)return"n/a";let M=p[0],b=p[1],A=p[2];return M!=null&&b!=null&&A!=null?`${M}\xD7${b}\xD7${A}`:M!=null&&b!=null?`${M}\xD7${b}`:"n/a"}function i(p){return p===0||p==="IL"||p==="Inline"?"IL":p===1||p==="CL"||p==="Crossline"||p==="Cross-line"?"CL":p===2||p==="T"||p==="Time"?"T":"\u2014"}function s(p){let M=p[0],b=p[1],A=p[2],S=p[3],D=2*(S*M-A*b),U=Math.asin(e(D,-1,1)),R=2*(S*b+M*A),X=1-2*(M*M+b*b),F=Math.atan2(R,X),G=2*(S*A+M*b),Y=1-2*(M*M+A*A),T=Math.atan2(G,Y);return{yaw:F,pitch:U,roll:T}}function l(){let p=document.getElementById(t);if(p||(p=document.createElement("div"),p.id=t,document.body.appendChild(p)),!document.getElementById("bottomBarStyles")){let M=document.createElement("style");M.id="bottomBarStyles",M.textContent=`
#${t}{
  position:fixed;
  bottom:0;
  left: var(--bb-left, 0px);
  right:0;
  z-index:9999;

  height:34px;
  display:flex; align-items:center; gap:18px;
  padding:0 14px;
  color:#fff;
  font:13px system-ui, Segoe UI, Arial;
  background:rgba(0,0,0,.55);
  border-top:1px solid rgba(255,255,255,.12);
  user-select:none;
  white-space:nowrap;
  overflow:hidden;
}
#${t} .item{ opacity:.95; }
#${t} .val{ font-variant-numeric: tabular-nums; }
      `.trim(),document.head.appendChild(M)}return p.dataset.ready||(p.innerHTML=`
        <div class="item">Yaw: <span class="val" id="bbYaw">0\xB0</span></div>
        <div class="item">Pitch: <span class="val" id="bbPitch">0\xB0</span></div>
        <div class="item">Roll: <span class="val" id="bbRoll">0\xB0</span></div>

        <div class="item">FPS: <span class="val" id="bbFps">0</span></div>
        <div class="item">Frame: <span class="val" id="bbMs">0</span> ms</div>
        <div class="item">CPU~: <span class="val" id="bbCpu">0%</span></div>

        <div class="item">Heap: <span class="val" id="bbHeap">n/a</span></div>
        <div class="item">Data: <span class="val" id="bbData">n/a</span></div>
      `.trim(),p.dataset.ready="1"),p}let a={};function h(){l(),a.yaw=document.getElementById("bbYaw"),a.pitch=document.getElementById("bbPitch"),a.roll=document.getElementById("bbRoll"),a.fps=document.getElementById("bbFps"),a.ms=document.getElementById("bbMs"),a.cpu=document.getElementById("bbCpu"),a.heap=document.getElementById("bbHeap"),a.data=document.getElementById("bbData")}let L=0,u=0,d=0,I=performance.now();function m(p){return Math.min(999,Math.max(0,p/16.67*100))}function f(){a.fps||h(),L=performance.now()}function x(p={}){a.fps||h();let M=performance.now(),b=M-L;if(u+=b,d++,M-I>=250){let A=u/Math.max(1,d),S=1e3/Math.max(1e-4,A);if(a.fps.textContent=S.toFixed(0),a.ms.textContent=A.toFixed(1),a.cpu.textContent=m(A).toFixed(0)+"%",p.qRot&&p.qRot.length===4){let{yaw:C,pitch:N,roll:ft}=s(p.qRot);a.yaw.textContent=n(r(C)),a.pitch.textContent=n(r(N)),a.roll.textContent=n(r(ft))}if(performance&&performance.memory){let C=performance.memory.usedJSHeapSize,N=performance.memory.totalJSHeapSize;a.heap.textContent=`${o(C)} / ${o(N)}`}else a.heap.textContent="n/a";let D=p.volumeBytes??0,U=p.sliceCpuBytes??0,R=p.sliceGpuBytes??0,X=p.volumeDims,F=p.sliceDims,G=i(p.sliceMode),Y=p.sliceValue!=null?String(p.sliceValue):"\u2014",T=[];if(D||X){let C=X?` (${c(X)})`:"";T.push(`vol ${o(D)}${C}`)}if(U||R||F){let C=F?` (${c(F)})`:"";T.push(`sliceCPU ${o(U)}${C}`),T.push(`sliceGPU~ ${o(R)}`)}G!=="\u2014"&&T.push(`${G}=${Y}`),a.data.textContent=T.length?T.join(" \u2022 "):"n/a",u=0,d=0,I=M}return b}function g({yaw:p,pitch:M,roll:b,fps:A,frameMs:S,cpuPct:D,heapText:U,dataText:R}={}){a.fps||h(),p!=null&&(a.yaw.textContent=p),M!=null&&(a.pitch.textContent=M),b!=null&&(a.roll.textContent=b),A!=null&&(a.fps.textContent=String(A)),S!=null&&(a.ms.textContent=String(S)),D!=null&&(a.cpu.textContent=String(D)),U!=null&&(a.heap.textContent=U),R!=null&&(a.data.textContent=R)}window.BottomBarHUD={beginFrame:f,endFrame:x,setText:g},h()})();var On=document.getElementById("fileInput"),dt=document.getElementById("start"),Vn={IL_COUNT:651,CL_COUNT:951,TIME_COUNT:463,IL_MIN:100,IL_MAX:750,CL_MIN:300,CL_MAX:1250,T_MIN:0,T_MAX:1848,INIT_IL_SLICE_VALUE:425,INIT_CL_SLICE_VALUE:700,INIT_T_SLICE_VALUE:500};dt.onclick=async()=>{dt.disabled=!0,dt.textContent="Loading...";let t=ue(Vn);oe(t),dt.textContent="Loaded"};On.onchange=async t=>{let e=t.target.files[0];if(!e)return;dt.disabled=!0,dt.textContent="Loading...";let o=await de(e);oe(o),dt.textContent="Loaded"};})();
