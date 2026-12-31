window.pose=(N,T,inn,roll)=>{const H=[-.5,0],A=[-1.74,.7182],arm=Math.hypot(1.24,.7182),a0=Math.atan2(.7182,1.24),e=inn,a=a0*(1-e)+(1*Math.PI/180)*e,d=20*Math.PI/180*e;
N.roll.rotation.set(roll,0,0);N.arm_in.rotation.set(0,-(a-a0)*-1*-1,0);N.beam.rotation.set(0,0,0);window.PA={a,a0,d};
// arm points to (-cos a, +sin a): turned by (a-a0) about y
N.arm_in.rotation.y=(a-a0);N.beam.rotation.y=-(a-a0)+d;const w=.586;N.arm_wheel.rotation.set(0,0,w*Math.cos(roll));};
