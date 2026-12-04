const T=window.THREE;
// A single full-screen pass applies the selected edge filter, contact shading and highlight glow.
export class SeaDisplay{
 r;
 scene;
 camera;
 material;
 target;
 cinematicTarget;
 samples;
 enabled;

 constructor(renderer){
  this.r=renderer;this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{
   frame:{value:null},pixel:{value:new T.Vector2()},fxaa:{value:false},bloom:{value:true},ao:{value:true},
   depth:{value:null},focus:{value:0},depthRange:{value:1},blur:{value:0}},
   vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 uv0;uniform sampler2D frame,depth;uniform vec2 pixel;uniform bool fxaa,bloom,ao;
    uniform float focus,depthRange,blur;
    float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
    void main(){
     vec3 c=texture2D(frame,uv0).rgb;
     vec3 a=texture2D(frame,uv0+pixel*vec2(-1.,-1.)).rgb,b=texture2D(frame,uv0+pixel*vec2(1.,-1.)).rgb;
     vec3 d=texture2D(frame,uv0+pixel*vec2(-1.,1.)).rgb,e=texture2D(frame,uv0+pixel).rgb;
     vec3 avg=(a+b+d+e)*.25;float y=luma(c),lo=min(min(luma(a),luma(b)),min(luma(d),luma(e))),hi=max(max(luma(a),luma(b)),max(luma(d),luma(e)));
     if(fxaa&&hi-lo>max(.04,hi*.12)){
      vec2 dir=vec2(-luma(a+b-d-e),luma(a+d-b-e));
      dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.025),-6.,6.)*pixel;
      vec3 filtered=.5*(texture2D(frame,uv0-dir/6.).rgb+texture2D(frame,uv0+dir/6.).rgb);
      if(luma(filtered)>=lo&&luma(filtered)<=hi)c=filtered;
     }
     if(ao)c*=1.-.20*clamp(luma(avg)-y,0.,1.);
     if(bloom)c+=.10*max(vec3(0.),texture2D(frame,uv0+pixel*3.).rgb-.68);
     if(blur>0.){
      float distanceFromFocus=abs(texture2D(depth,uv0).r-focus)*depthRange;
      float amount=smoothstep(.7,11.,distanceFromFocus)*blur;
      vec2 radius=pixel*(1.+3.*amount);
      vec3 soft=texture2D(frame,uv0+vec2(radius.x,0.)).rgb+texture2D(frame,uv0-vec2(radius.x,0.)).rgb
       +texture2D(frame,uv0+vec2(0.,radius.y)).rgb+texture2D(frame,uv0-vec2(0.,radius.y)).rgb;
      c=mix(c,soft*.25,.72*amount);
     }
     gl_FragColor=vec4(c,1.);
    }`});
  this.scene.add(new T.Mesh(new T.PlaneGeometry(2,2),this.material));
 }
 configure(p){
  const r=this.r,u=this.material.uniforms;u.fxaa.value=p.aa==='FXAA';u.bloom.value=p.bloom;u.ao.value=p.ao;
  const msaa=r.capabilities.isWebGL2&&p.aa.startsWith('MSAA')?Math.min(parseInt(p.aa.slice(5)),r.capabilities.maxSamples):0;
  if(!this.target||msaa!==this.samples){
   this.target?.dispose();this.samples=msaa;
   this.target=msaa?new T.WebGLMultisampleRenderTarget(1,1):new T.WebGLRenderTarget(1,1);
   if(msaa)this.target.samples=msaa;
   this.target.texture.encoding=T.sRGBEncoding;u.frame.value=this.target.texture;
  }
  this.enabled=msaa||u.fxaa.value||p.ao||p.bloom;
 }
 render(scene,camera){
  const r=this.r,u=this.material.uniforms;
  const cinematic=camera.userData.cinematicBlur>0&&(r.capabilities.isWebGL2||r.extensions.has('WEBGL_depth_texture'));
  if(!this.enabled&&!cinematic){r.render(scene,camera);return;}
  if(cinematic&&!this.cinematicTarget){
   this.cinematicTarget=new T.WebGLRenderTarget(1,1);
   this.cinematicTarget.texture.encoding=T.sRGBEncoding;
   this.cinematicTarget.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  }
  const target=cinematic?this.cinematicTarget:this.target;
  u.frame.value=target.texture;
  u.blur.value=cinematic?camera.userData.cinematicBlur:0;
  if(cinematic){u.depth.value=target.depthTexture;u.focus.value=camera.userData.cinematicFocus;u.depthRange.value=camera.far-camera.near;}
  const w=r.domElement.width,h=r.domElement.height;
  if(target.width!==w||target.height!==h)target.setSize(w,h);
  u.pixel.value.set(1/w,1/h);
  r.setRenderTarget(target);r.render(scene,camera);r.setRenderTarget(null);r.render(this.scene,this.camera);
 }
}
