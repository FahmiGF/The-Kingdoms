const T=window.THREE;

// A small procedural sky gives metal a cool upper hemisphere and a warm horizon reflection.
export function valleyEnvironment(renderer){
 const width=128,height=64,data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const elevation=y/(height-1),horizon=Math.exp(-Math.pow((elevation-.49)*8,2));
  const sunlight=Math.exp(-Math.pow((x/width-.74)*12,2)-Math.pow((elevation-.57)*18,2));
  const offset=4*(x+y*width);
  data[offset]=35+65*elevation+78*horizon+64*sunlight;
  data[offset+1]=45+85*elevation+63*horizon+42*sunlight;
  data[offset+2]=38+116*elevation+45*horizon+25*sunlight;
  data[offset+3]=255;
 }
 const sky=new T.DataTexture(data,width,height,T.RGBAFormat);
 sky.mapping=T.EquirectangularReflectionMapping;sky.encoding=T.sRGBEncoding;sky.needsUpdate=true;
 const pmrem=new T.PMREMGenerator(renderer),target=pmrem.fromEquirectangular(sky);
 pmrem.dispose();sky.dispose();return target;
}

export function animateEstate(rig,time){
 if(!rig)return;
 if(rig.crystal)rig.crystal.rotation.y=time*.7;
 if(rig.banner)rig.banner.rotation.z=.08*Math.sin(time*2.3);
 for(let i=0;i<4;i++){
  const animal=rig['grazer'+i];
  if(!animal)break;
  animal.userData.restX??=animal.position.x;
  animal.position.x=animal.userData.restX+.042*Math.sin(time*.42+i*2);
  animal.rotation.y=.38*Math.sin(time*.34+i);
  animal.rotation.x=.09*Math.sin(time*1.8+i);
 }
}
