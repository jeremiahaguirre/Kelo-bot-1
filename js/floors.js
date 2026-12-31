// Kelo-bot-1 — js/floors.js
// Loaded after surfaces.js. What he walks on: floors, slabs, paving, boards. A floor says what it is made of
// (floorMaterial('marble', {...})) and is laid by the graphics card in the world's own metres: every slab, tile and
// board has its real size, its joint and its own piece of the picture (js/surfaces.js), so no two neighbours are alike
// and nothing repeats that you can see; a poured floor (concrete, asphalt, gravel) runs on through its saw cuts and
// takes stains and wear wider than its picture. Joints thinner than a pixel fade into their average: no shimmer.
// The shape under it needs no layout of its own. Low has no relief and no second look at the picture.

// surface: the picture (SURFACES). color: when nobody says another. size: metres of one piece [along x, along z]; none = poured without joints.
// joint: its width in metres, jointColour, bevel (metres of rounded edge). bond: how each row is moved on (0.5 brick, 'random' boards).
// own: every piece takes its own part of the picture. tint: how much the pieces differ. contrast: how much of the picture shows.
// rough / shine: its roughness, and how much that follows the picture and the wear. wear, stains: 0..1.
// cracks: sealed with tar, metres apart (asphalt). air: how much of the sky it mirrors (rooms: less, they have a ceiling). check: a second colour, every other piece.
const FLOORS = {
  shopfloor:  { surface: 'floorconcrete', size: [4.5, 4.5], joint: 0.006, jointColour: 0x4c4b48, own: true, tint: 0.05, contrast: 1, rough: 0.46, shine: 0.3, relief: 0.35, wear: 0.55, stains: 0.6, air: 0.45 }, // sealed, power-floated, saw cuts at 4.5 m
  concrete:   { surface: 'floorconcrete', size: [3, 3], joint: 0.01, jointColour: 0x57544f, own: true, bevel: 0.006, tint: 0.07, contrast: 0.9, rough: 0.88, shine: 0.12, relief: 0.9, wear: 0.4, stains: 0.35, air: 1 },
  paving:     { surface: 'floorconcrete', size: [1.5, 1.5], joint: 0.012, jointColour: 0x4f4b45, own: true, bevel: 0.01, tint: 0.09, contrast: 0.9, rough: 0.9, shine: 0.1, relief: 1, wear: 0.4, stains: 0.35, air: 1 },
  flags:      { surface: 'floorconcrete', size: [0.6, 0.6], joint: 0.008, jointColour: 0x4f4b45, bevel: 0.006, bond: 0.5, own: true, tint: 0.14, contrast: 1, rough: 0.9, shine: 0.1, relief: 1, wear: 0.3, stains: 0.3, air: 1 },
  marble:     { surface: 'marble', size: [0.9, 0.9], joint: 0.002, jointColour: 0x7d7970, own: true, tint: 0.035, contrast: 1, rough: 0.16, shine: 0.1, relief: 0, wear: 0.1, stains: 0, air: 0.6 },
  terrazzo:   { surface: 'terrazzo', size: [1.2, 1.2], joint: 0.005, jointColour: 0x7a6a3e, tint: 0.015, contrast: 1, rough: 0.26, shine: 0.08, relief: 0, wear: 0.15, stains: 0.05, air: 0.6 }, // brass strips between the panels
  porcelain:  { surface: 'floorconcrete', size: [0.6, 0.6], joint: 0.003, jointColour: 0x8b8780, bevel: 0.0015, own: true, tint: 0.03, contrast: 0.28, rough: 0.3, shine: 0.1, relief: 0.05, wear: 0.12, stains: 0.05, air: 0.55 },
  ceramic:    { surface: 'floorconcrete', size: [0.3, 0.3], joint: 0.004, jointColour: 0x8f8a80, bevel: 0.002, own: true, tint: 0.035, contrast: 0.15, rough: 0.24, shine: 0.1, relief: 0.03, wear: 0.15, stains: 0.05, air: 0.6 },
  vinyl:      { surface: 'terrazzo', size: [0.305, 0.305], joint: 0.0006, jointColour: 0x55524c, own: true, tint: 0.04, contrast: 0.3, rough: 0.4, shine: 0.2, relief: 0, wear: 0.4, stains: 0.15, air: 0.5 }, // 12 inch vinyl tile
  oakfloor:   { color: 0xa8774a, surface: 'oak', size: [2.0, 0.14], joint: 0.0012, jointColour: 0x2a1a0e, bevel: 0.0015, bond: 'random', own: true, tint: 0.2, contrast: 3.4, rough: 0.4, shine: 0.25, relief: 0.6, wear: 0.25, stains: 0, air: 0.5 },
  wideoak:    { color: 0x9c7350, surface: 'oak', size: [2.4, 0.2], joint: 0.0015, jointColour: 0x2a1a0e, bevel: 0.002, bond: 'random', own: true, tint: 0.15, contrast: 3.4, rough: 0.42, shine: 0.2, relief: 0.6, wear: 0.2, stains: 0, air: 0.5 },
  herringbone: { color: 0x957859, surface: 'oak', size: [0.72, 0.12], herring: true, joint: 0.0012, jointColour: 0x20160d, bevel: 0.0015, own: true, tint: 0.24, contrast: 3.0, rough: 0.45, shine: 0.2, relief: 0.6, wear: 0.15, stains: 0, air: 0.5 },   // blocks of 72 x 12 cm, each laid against the side of the next
  travertine: { surface: 'travertine', size: [0.9, 0.6], joint: 0.003, jointColour: 0x9a8b73, bevel: 0.0015, own: true, tint: 0.07, contrast: 1.15, rough: 0.55, shine: 0.12, relief: 0.35, wear: 0.15, stains: 0.05, air: 0.9 },
  sedum:      { surface: 'sedum', contrast: 1, rough: 1, shine: 0, relief: 1.3, wear: 0.3, stains: 0, air: 1 },   // a planted roof
  deckboards: { color: 0x8f7a63, surface: 'oak', size: [2.4, 0.14], joint: 0.006, jointColour: 0x14100c, bevel: 0.004, bond: 'random', own: true, tint: 0.24, contrast: 4, rough: 0.86, shine: 0.1, relief: 1.6, wear: 0.4, stains: 0.2, air: 1 },
  carpet:     { surface: 'carpet', contrast: 1, rough: 1, shine: 0, relief: 1, wear: 0.2, stains: 0.05, air: 0.3 },
  carpettile: { surface: 'carpet', size: [0.5, 0.5], joint: 0.001, jointColour: 0x101010, own: true, tint: 0.06, contrast: 1, rough: 1, shine: 0, relief: 1, wear: 0.2, stains: 0.05, air: 0.3 },
  asphalt:    { color: 0x5a5a58, surface: 'asphalt', contrast: 1, rough: 0.92, shine: 0.1, relief: 0.8, wear: 0.5, stains: 0.45, cracks: 0.7, air: 1 },
  cast:       { surface: 'castconcrete', contrast: 0.85, rough: 0.9, shine: 0.08, relief: 0.7, wear: 0.45, stains: 0.12, air: 1 },   // concrete cast in a form, no joints of its own: sills, plinths, kerbs, copings
  castforms:  { color: 0xaaa599, surface: 'castconcrete', size: [2.4, 1.2], joint: 0.007, jointColour: 0x736f66, bevel: 0.006, own: true, tint: 0.06, contrast: 0.9, rough: 0.9, shine: 0.08, relief: 0.8, wear: 0.6, stains: 0.15, air: 1 },   // a wall cast behind form boards of 2.4 x 1.2 m
  membrane:   { color: 0xbab7ae, surface: 'floorconcrete', size: [6, 1.83], joint: 0.02, jointColour: 0x9c9a92, bond: 0.37, tint: 0.035, contrast: 0.22, rough: 0.74, shine: 0.12, relief: 0.12, wear: 0.75, stains: 0.6, air: 1 },   // a light roofing membrane, sheets of 1.83 m, their laps welded
  capsheet:   { color: 0x9e998e, surface: 'asphalt', size: [6, 0.92], joint: 0.02, jointColour: 0x5f5b54, bond: 0.37, own: true, tint: 0.07, contrast: 0.6, rough: 0.96, shine: 0.05, relief: 0.7, wear: 0.7, stains: 0.45, air: 1 },   // mineral-surfaced roofing in rolls of a metre
  gravel:     { surface: 'gravel', contrast: 0.9, rough: 0.96, shine: 0, relief: 1.2, wear: 0.4, stains: 0.2, air: 1 },
  soil:       { surface: 'soil', contrast: 1, rough: 0.97, shine: 0, relief: 0.45, wear: 0.5, stains: 0.35, air: 1 },   // dug earth: a road's bed, its ditches
  treadplate: { surface: 'treadplate', contrast: 0.8, rough: 0.5, shine: 0.25, relief: 0.9, wear: 0.5, stains: 0.35, air: 0.6 }, // lifts, ramps
  sand:       { surface: 'sand', contrast: 1, rough: 0.95, shine: 0, relief: 0, wear: 0.15, stains: 0, air: 1 },
  ballast:    { surface: 'gravel', scale: 3.6, contrast: 1, rough: 0.96, shine: 0, relief: 1.6, wear: 0.4, stains: 0.35, air: 1 }, // crushed stone of 30 to 60 mm
};

const FLOOR_VERT_HEAD = 'varying vec2 vFloor;\nuniform vec4 floorPlace;\nuniform vec2 floorTurn;\n';
const FLOOR_VERT = `#include <project_vertex>
	{ // (js/floors.js) metres along the floor, measured from the floor's own corner so they stay exact far from the middle of the world
		#ifdef KELO_FLOOR_LOCAL
		vec3 fP = transformed * vec3( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ), length( modelMatrix[ 2 ].xyz ) ), fN = objectNormal;
		#else
		mat3 fM = mat3( modelMatrix ); vec3 fP = transformed, fN = objectNormal;
		#ifdef USE_INSTANCING
		fP = ( instanceMatrix * vec4( fP, 1.0 ) ).xyz; fN = mat3( instanceMatrix ) * fN;
		#endif
		fP = fM * fP + ( modelMatrix[ 3 ].xyz - vec3( floorPlace.x, 0.0, floorPlace.y ) ); fN = fM * fN;
		#endif
		vec3 fA = abs( fN );
		vFloor = fA.y * 1.2 >= max( fA.x, fA.z ) ? vec2( dot( fP.xz, floorTurn ), dot( fP.xz, vec2( - floorTurn.y, floorTurn.x ) ) ) : ( fA.x > fA.z ? fP.zy : fP.xy );
		vFloor *= floorPlace.z;
	}`;
const FLOOR_FRAG_HEAD = `varying vec2 vFloor;
#ifdef KELO_FLOOR_SNOW
uniform float keloSnow; float floorDrift = 0.0;
#endif
uniform sampler2D floorMap; uniform sampler2D floorNor; uniform vec3 floorMean; uniform vec4 floorPiece; uniform vec4 floorJoint; uniform vec4 floorLook; uniform vec4 floorWear; uniform vec4 floorMore; uniform vec4 floorCheck;
float floorR; vec2 floorT;
float floorHash( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1130 ) + 0.07 ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.31 ); }
uniform sampler2D floorSpots;
`;
// In place of the material's own picture
const FLOOR_FRAG_MAP = `{
	vec2 fp = vFloor, fdx = dFdx( fp ), fdy = dFdy( fp ), fuv = fp * floorLook.x, fw = max( vec2( length( vec2( fdx.x, fdy.x ) ), length( vec2( fdx.y, fdy.y ) ) ), vec2( 1e-5 ) );
	vec2 fgx = fdx * floorLook.x, fgy = fdy * floorLook.x; float fTint = 0.0, fJoint = 0.0, fSecond = 0.0; floorT = vec2( 0.0 );
	#ifdef KELO_FLOOR_PIECES
	{
		vec2 fs = floorPiece.xy, fpp = fp; bool fTurned = false;
		#ifdef KELO_FLOOR_HERRING
		{ // which block it lies in: the blocks along x and those along z, by turns; one along z is turned to lie as the others do
			float fhn = floor( fs.x / fs.y + 0.5 ); vec2 fhp = fp / fs.y, fhi = floor( fhp ); float fhk = mod( fhi.x - fhi.y, 2.0 * fhn );
			vec2 fhs = fhk < fhn ? vec2( fhi.x - fhk, fhi.y ) : vec2( fhi.x, fhi.y - ( 2.0 * fhn - 1.0 - fhk ) ), fhl = ( fhp - fhs ) * fs.y;
			if ( fhk >= fhn ) { fhl = fhl.yx; fgx = fgx.yx; fgy = fgy.yx; fw = fw.yx; }
			fuv = fhl * floorLook.x; fTurned = fhk >= fhn; fpp = fhl + floor( vec2( floorHash( fhs + 5.0 ), floorHash( fhs.yx + 9.0 ) ) * 512.0 ) * fs;
		}
		#endif
		vec2 fq = fpp / fs; float fRow = floor( fq.y );
		fq.x += floorPiece.w < 0.0 ? floorHash( vec2( fRow, 17.0 ) ) : fRow * floorPiece.w;
		vec2 fc = floor( fq ), fd = ( fract( fq ) - 0.5 ) * fs, fe = fs * 0.5 - abs( fd );
		float fh = floorHash( fc + 3.0 ), fh2 = floorHash( fc.yx + 41.0 );
		fTint = ( fh - 0.5 ) * floorMore.x; fSecond = mod( fc.x + fc.y, 2.0 );
		if ( floorMore.y > 0.5 ) { vec2 ff = vec2( fh > 0.5 ? 1.0 : -1.0, fh2 > 0.5 ? 1.0 : -1.0 ); fuv = fuv * ff + vec2( fh, fh2 ) * 7.0; fgx *= ff; fgy *= ff; }
		vec2 fj = clamp( ( floorPiece.z * 0.5 + fw * 0.5 - fe ) / fw, vec2( 0.0 ), min( vec2( 1.0 ), floorPiece.z / fw ) );
		fj = mix( fj, floorPiece.zz / fs, smoothstep( 0.25, 0.9, fw / fs ) ); // (pieces smaller than a pixel: their average)
		fJoint = max( fj.x, fj.y );
		if ( floorMore.z > 0.0 ) { vec2 fb = clamp( 1.0 - ( fe - floorPiece.z * 0.5 ) / max( vec2( floorMore.z ), fw ), 0.0, 1.0 ); floorT = sign( fd ) * fb * min( vec2( 1.0 ), floorMore.z / fw ) * 0.55; }
		if ( fTurned ) floorT = floorT.yx;
	}
	#endif
	vec4 fSpot = texture2D( floorSpots, fp * 0.0144 ); float fWide = fSpot.r; // (metres wide, comes round after 69 m: r wear and the pour, g stains, b patches)
	vec3 fTex = vec3( 0.0 );
	#if defined( KELO_FLOOR_RICH ) && ! defined( KELO_FLOOR_OWN )
	{ // the same picture turned and shifted, by patches: no repeat to be seen from above (looked up twice only where two patches meet)
		vec2 fr = vec2( 0.8, 0.6 ) * 0.93; mat2 fR = mat2( fr.x, fr.y, - fr.y, fr.x ); float fb = smoothstep( 0.42, 0.58, fSpot.b );
		if ( fb < 1.0 ) fTex = keloTexToLinear( textureGrad( floorMap, fuv, fgx, fgy ).rgb ) * ( 1.0 - fb );
		if ( fb > 0.0 ) fTex += keloTexToLinear( textureGrad( floorMap, fR * fuv + 0.37, fR * fgx, fR * fgy ).rgb ) * fb;
	}
	#else
	fTex = keloTexToLinear( textureGrad( floorMap, fuv, fgx, fgy ).rgb );
	#endif
	vec3 fRel = max( vec3( 0.0 ), 1.0 + ( fTex / floorMean - 1.0 ) * floorLook.y );
	float fLum = dot( fRel, vec3( 0.3, 0.59, 0.11 ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, floorCheck.rgb, floorCheck.a * fSecond );
	diffuseColor.rgb *= fRel * ( 1.0 + fTint ) * ( 1.0 + ( fWide - 0.5 ) * 0.42 * floorWear.x );
	float fStain = smoothstep( 0.66, 0.86, fSpot.g ) * floorWear.y;
	diffuseColor.rgb *= 1.0 - 0.34 * fStain;
	diffuseColor.rgb = mix( diffuseColor.rgb, floorJoint.rgb, fJoint );
	float fSeal = 0.0;
	#ifdef KELO_FLOOR_RICH
	if ( floorWear.w > 0.0 ) { // a crack sealed with tar: a band some 6 cm wide, here and there
		vec2 fcp = fp * vec2( 0.17, 0.035 ) / 16.0 + 0.006 * ( texture2D( floorSpots, fp * 0.056 ).ra - 0.5 ); float fcn = texture2D( floorSpots, fcp ).a - 0.5;
		vec2 fcd = vec2( dFdx( fcn ), dFdy( fcn ) ); float fdt = fdx.x * fdy.y - fdx.y * fdy.x; vec2 fcg = vec2( fcd.x * fdy.y - fcd.y * fdx.y, fcd.y * fdx.x - fcd.x * fdy.x ) / ( abs( fdt ) < 1e-12 ? 1e-12 : fdt );
		float fcl = max( length( fcg ), 1e-4 ), fcq = max( length( fcd ) / fcl, 1e-5 ), fcm = abs( fcn ) / fcl; // (how far from its middle in metres, and a pixel across it: as wide on the slack of the noise as on its slope)
		fSeal = clamp( ( 0.03 + fcq * 0.5 - fcm ) / fcq, 0.0, min( 1.0, 0.06 / fcq ) ) * smoothstep( 0.52, 0.62, texture2D( floorSpots, fp * 0.0044 + 0.4 ).a ) * smoothstep( 0.0015, 0.004, fcl ) * floorWear.w;
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.012 ), fSeal );
	}
	#endif
	floorR = clamp( roughness + ( fWide - 0.5 ) * floorLook.w + ( 1.0 - min( fLum, 2.0 ) ) * floorLook.w * 0.6 - fStain * 0.12, 0.05, 1.0 );
	floorR = mix( mix( floorR, 0.92, fJoint ), 0.8, fSeal );   // (tar some years old is dull: shining, it was a white line toward the sun)
	#ifdef KELO_FLOOR_SNOW
	if ( keloSnow > 0.0 ) { // out of doors in winter: a dusting, and thin drifts some metres wide (BUG-562: roads and the depot's slab lay bare in the white)
		floorDrift = keloSnow * min( 0.8, 0.16 + 0.66 * smoothstep( 0.5, 0.66, fSpot.b * 0.42 + fSpot.r * 0.28 + texture2D( floorSpots, fp * vec2( 0.075, 0.11 ) ).b * 0.3 + ( min( fLum, 2.0 ) - 1.0 ) * 0.14 ) );
		#ifdef KELO_FLOOR_DRIFTED
		floorDrift = keloSnow * min( 1.0, 0.7 + floorDrift * 0.45 ); // (a ditch: the snow of the meadow lies down into it)
		#endif
		floorR = mix( floorR, 0.9, floorDrift );
	}
	#endif
	#ifdef KELO_FLOOR_RICH
	if ( floorMore.w > 0.0 ) { vec2 fn = textureGrad( floorNor, fuv, fgx, fgy ).xy * 2.0 - 1.0; floorT += fn * floorMore.w; }
	#endif
}`;
const FLOOR_FRAG_NORMAL = `#include <normal_fragment_maps>
	#ifdef KELO_FLOOR_RICH
	{ // the relief, on the floor's own axes
		vec3 fp1 = dFdx( - vViewPosition ), fp2 = dFdy( - vViewPosition ); vec2 fu1 = dFdx( vFloor ), fu2 = dFdy( vFloor );
		vec3 fq1 = cross( fp2, normal ), fq0 = cross( normal, fp1 ), fT = fq1 * fu1.x + fq0 * fu2.x, fB = fq1 * fu1.y + fq0 * fu2.y;
		float fdet = max( dot( fT, fT ), dot( fB, fB ) );
		if ( fdet > 0.0 ) normal = normalize( normal + ( fT * floorT.x + fB * floorT.y ) * inversesqrt( fdet ) );
	}
	#endif`;
function floorShader(sh) {
      Object.assign(sh.uniforms, (floorInner.get(this) || {}).uniforms);
      sh.vertexShader = FLOOR_VERT_HEAD + sh.vertexShader.replace('#include <project_vertex>', FLOOR_VERT);
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', FLOOR_FRAG_MAP)
        .replace('#include <color_fragment>', '#include <color_fragment>\n\t#ifdef KELO_FLOOR_SNOW\n\tdiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.8, 0.85, 0.91 ), floorDrift );\n\t#endif') // (over the road's own colours)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = floorR;')
        .replace('#include <normal_fragment_maps>', FLOOR_FRAG_NORMAL).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n\tradiance *= floorWear.z;\n\tif ( floorWear.z < 1.0 ) radiance *= min( 1.0, 1.2 * floorWear.z * dot( iblIrradiance, vec3( 0.3, 0.59, 0.11 ) ) * RECIPROCAL_PI / max( dot( radiance, vec3( 0.3, 0.59, 0.11 ) ), 1e-4 ) );   // (under a ceiling: never the sun in the picture of the sky, BUG-754)\n\tiblIrradiance = mix( vec3( dot( iblIrradiance, vec3( 0.3, 0.59, 0.11 ) ) ), iblIrradiance, floorWear.z );')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.directSpecular *= floorWear.z < 1.0 ? 0.3 * floorWear.z * floorWear.z : 1.0;') // (a room's one lamp stands for a whole ceiling of panels: no burnt spot under it)
        .replace('#include <common>', '#include <common>\n' + FLOOR_FRAG_HEAD);
    }

// The wide spots every floor shares: smooth noise that tiles, worked out once (128 px, 16 cells across; made here, not in the shader)
let floorSpotsTex = null;
function floorSpots() {
      if (floorSpotsTex) return floorSpotsTex;
      const N = 128, d = new Uint8Array(N * N * 4); let seed = 4711; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const layer = cells => { const g = Array.from({ length: cells * cells }, r), k = cells / N; return (x, y) => { x *= k; y *= k; const i = x | 0, j = y | 0, f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), G = (a, b) => g[(b % cells) * cells + a % cells]; return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v; }; };
      const L = [[16, 0.6, 48, 0.4], [32, 0.65, 64, 0.35], [32, 0.8, 64, 0.2], [16, 1, 16, 0]].map(([a, p, b, q]) => { const A = layer(a), B = layer(b); return (x, y) => A(x, y) * p + B(x, y) * q; });
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < 4; c++) d[(y * N + x) * 4 + c] = L[c](x, y) * 255;
      const t = floorSpotsTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
      return t;
    }

// Laid in the world's own metres, so shapes of one floor may be joined (js/chunks.js, js/picturebatch.js): the same picture
function floorJoins(m) { return m.onBeforeCompile === floorShader && !('KELO_FLOOR_LOCAL' in m.defines); }

// The floor `key` as a material. color: its own colour. at: [x, z] world units of a corner (or the middle) the pieces are
// laid from. turn: degrees the pieces are turned. size, joint, check: other than the table's. still: false for a floor that
// moves (a lift, a railway car): laid on the thing itself. own: a material nobody shares (its opacity changes).
// fit: [w, d] world units of the room: big slabs get the size that divides it evenly. extra: other material settings.
// floorInner: a floor's own numbers and its switch for the graphics level. Kept beside the material, not in its userData: the
// follow camera's see-through copies get a new userData (js/followcam.js), and a level change then stopped on an error.
const floorShared = new Map(), floorAll = new Set(), floorInner = new WeakMap();
function floorMaterial(key, opts = {}) {
      const F = { ...FLOORS[key], ...opts }, id = key + JSON.stringify(opts);
      if (!FLOORS[key]) throw new Error('no such floor: ' + key);
      if (!opts.own && floorShared.has(id)) return floorShared.get(id);
      const S = SURFACES[F.surface], rich = typeof graphics !== 'function' || graphics().normalDetail !== false, lin = c => new THREE.Color(c).convertSRGBToLinear();
      const mat = new THREE.MeshStandardMaterial({ color: F.color !== undefined ? F.color : S.colour || 0xffffff, roughness: F.rough, metalness: 0, ...F.extra });
      const D = surfaceDrawn(F.surface === 'oak' ? 'boards' : S.drawn), at = F.at || [0, 0], a = (F.turn || 0) * Math.PI / 180, size = F.size && F.fit ? F.size.map((s, i) => F.fit[i] / 1.6 / Math.max(1, Math.round(F.fit[i] / 1.6 / s))) : F.size || [1, 1], jc = lin(F.jointColour || 0), ck = F.check !== undefined ? lin(F.check) : new THREE.Color(0);
      const bond = F.bond === 'random' ? -1 : F.bond || 0, V = (x, y, z, w) => ({ value: new THREE.Vector4(x, y, z, w) });
      const U = {
        floorMap: { value: D.map }, floorSpots: { value: floorSpots() }, floorNor: { value: D.map }, floorMean: { value: new THREE.Vector3(D.mean, D.mean, D.mean) },
        floorPlace: V(at[0], at[1], 1 / 1.6, 0), floorTurn: { value: new THREE.Vector2(Math.cos(a), Math.sin(a)) },
        floorPiece: V(size[0], size[1], F.joint || 0, bond), floorJoint: V(jc.r, jc.g, jc.b, 1), floorLook: V(1 / (S.tile * (F.scale || 1)), F.contrast, F.rough, F.shine || 0),
        floorWear: V(F.wear || 0, F.stains || 0, F.air === undefined ? 1 : F.air, F.cracks || 0), floorMore: V(F.tint || 0, F.own ? 1 : 0, F.bevel || 0, F.relief || 0), floorCheck: V(ck.r, ck.g, ck.b, F.check !== undefined ? 1 : 0)
      };
      mat.defines = { ...mat.defines };
      const photo = P => { if (!('KELO_FLOOR_RICH' in mat.defines)) return; U.floorMap.value = P.map; if (P.normal) U.floorNor.value = P.normal; const m = S.mean ? S.mean.map(surfaceLin) : null, k = SURFACE_MEAN * (S.gain || 1); U.floorMean.value.set(...(m || [k, k, k])); /* (sent to the graphics card already: js/shaderwarm.js) */ };
      if (F.snow && typeof SEASON_SNOW !== 'undefined') { mat.defines.KELO_FLOOR_SNOW = ''; U.keloSnow = SEASON_SNOW; if (F.drifted) mat.defines.KELO_FLOOR_DRIFTED = ''; }   // (snow: true for a floor out of doors at home; drifted: it lies there as in the meadow)
      if (F.size) mat.defines.KELO_FLOOR_PIECES = ''; if (F.own && F.size) mat.defines.KELO_FLOOR_OWN = ''; if (F.herring) mat.defines.KELO_FLOOR_HERRING = '';  if (F.still === false) mat.defines.KELO_FLOOR_LOCAL = '';
      // (no other look on top: wall finishes, grime and scuffs keep off what is marked here)
      Object.assign(mat.userData, { floor: key, finish: 'floor', lookWear: true, lookWeather: 'none (a floor)', keepLook: true, laTile: 3 });
      const level = now => { // the graphics level now: relief and photo, or the drawn picture
        if (now === 'KELO_FLOOR_RICH' in mat.defines && now) return;
        mat.needsUpdate = true;
        if (!now) { delete mat.defines.KELO_FLOOR_RICH; U.floorMap.value = D.map; U.floorMean.value.setScalar(D.mean); U.floorLook.value.y = Math.min(1, F.contrast); return; } // (the drawn pictures are strong already)
        U.floorLook.value.y = F.contrast; mat.defines.KELO_FLOOR_RICH = ''; if (typeof surfNormalFor === 'function') U.floorNor.value = surfNormalFor(D.map);
        const P = surfacePhoto(F.surface, photo); if (P) photo(P);
      };
      floorInner.set(mat, { uniforms: U, level });
      level(rich); floorAll.add(mat); mat.addEventListener('dispose', () => { if (opts.own) floorAll.delete(mat); }); // (a shared one is handed out again after LA is taken down: it goes on following the graphics level)
      mat.onBeforeCompile = floorShader; mat.customProgramCacheKey = () => 'keloFloor';
      mat.clone = () => { const m = floorMaterial(key, { ...opts, own: true }); ['transparent', 'opacity', 'depthWrite', 'side', 'roughness', 'visible'].forEach(k => { m[k] = mat[k]; }); m.color.copy(mat.color); return m; };
      if (!opts.own) floorShared.set(id, mat);
      return mat;
    }
if (typeof lookApplyLevelExtras === 'function') {
  const floorBaseLevelExtras = lookApplyLevelExtras;
  lookApplyLevelExtras = function () { floorBaseLevelExtras.apply(this, arguments); const rich = graphics().normalDetail !== false; floorAll.forEach(m => floorInner.get(m).level(rich)); };
}
