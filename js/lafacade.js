// Kelo-bot-1 — js/lafacade.js
// The towers' curtain walls as glass (BUG-732; they were flat blue blocks with a painted grid): every pane mirrors the sky a
// hair out of true, as float glass does, and lets one look in: an office behind each four bays, its ceiling with rows of
// lights, its floor, back wall and desks, blinds let down here and there. The rooms are worked out in the shader from where
// one looks (no shape, no picture, one draw a tower as before): by day dim and lit through the glass, at night some of them on.
// Sizes as LA_FACADE (js/ladowntown.js) has them, in metres.

// What the sky gives the rooms behind the glass, one value for all of them (set with W.ticks)
const LA_FACADE_SKY = { value: new THREE.Color(0.5, 0.55, 0.6) };
function laFacadeSkyNow() {
      const S = typeof SKY_STATE !== 'undefined' ? SKY_STATE : null, n = S ? S.night || 0 : 0, d = S ? (S.dusk || 0) * (1 - n) : 0, o = S ? S.overcast || 0 : 0;
      const k = (1 - n) * (1 - 0.55 * d) * (1 - 0.35 * o) + 0.02;
      LA_FACADE_SKY.value.setRGB(k * (0.62 + 0.24 * d), k * (0.68 + 0.02 * d), k * (0.74 - 0.16 * d));
    }
const LA_FACADE_GLSL = `
uniform vec3 facSky; uniform vec4 facGlass; uniform vec4 facPanel; uniform vec4 facRoom;   // (facRoom: a storey's height, the sill, the floor, the ceiling; facGlass.w: which tower, under 0 a lobby, lit all night; facPanel.w: how much light the glass lets through)
varying vec2 vFacUv; varying vec3 vFacN; varying vec3 vFacV;
float facHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float facLine( float d, float half_, float px ) { return clamp( ( half_ - d ) / max( px, 1e-5 ) + 0.5, 0.0, 1.0 ); }
vec3 facGlow; vec3 facTilt;
`;
// cell: bays across, storeys up. Sets diffuseColor, roughnessFactor, metalnessFactor, facGlow (what comes through the glass) and facTilt (its waviness)
const LA_FACADE_MAIN = `
	facGlow = vec3( 0.0 ); facTilt = vec3( 0.0 );
	{
		const float BAY = 1.5; float ST = facRoom.x, SILL = facRoom.y;
		vec2 cell = vFacUv * vec2( 16.0, 8.0 ), id = floor( cell ), f = fract( cell ), m = f * vec2( BAY, ST ), px = max( fwidth( cell ), vec2( 1e-5 ) ) * vec2( BAY, ST );
		float seed = facGlass.w * 17.0, side = floor( vFacN.x * 1.5 + vFacN.z * 3.0 + 6.5 );
		float bar = max( facLine( min( m.x, BAY - m.x ), 0.032, px.x ), max( facLine( abs( m.y - SILL ), 0.03, px.y ), facLine( ST - m.y, 0.03, px.y ) ) );
		float pane = clamp( ( m.y - SILL ) / px.y + 0.5, 0.0, 1.0 );
		if ( abs( vFacN.y ) > 0.5 ) { pane = 0.0; bar = 0.0; }
		// the spandrel: glass with a coloured back, each panel a shade of its own
		vec3 base = facPanel.rgb * ( 0.92 + 0.16 * facHash( id + seed + 3.0 ) ); float ro = 0.24, me = 0.4;
		if ( pane > 0.0 ) {
			vec3 T = normalize( vec3( vFacN.z, 0.0, - vFacN.x ) ), V = normalize( vFacV );
			vec3 d = vec3( dot( V, T ), V.y, max( - dot( V, vFacN ), 0.02 ) );
			// four bays are one office: 6 m wide, 7 m deep, floor 0.3 m over the storey's line, ceiling at 3.25
			vec2 room = vec2( floor( cell.x / 4.0 ), id.y ); float R = facHash( room + seed + side * 31.0 ), R2 = facHash( room.yx + seed + side * 13.0 + 7.0 );
			vec3 p = vec3( ( cell.x - room.x * 4.0 ) * BAY, m.y, 0.0 ), inv = 1.0 / ( abs( d ) + 1e-4 );
			vec3 LO = vec3( 0.0, facRoom.z, 0.0 ), HI = vec3( 6.0, facRoom.w, 7.0 );
			vec3 t3 = vec3( d.x > 0.0 ? HI.x - p.x : p.x, d.y > 0.0 ? max( HI.y - p.y, 0.0 ) : p.y - LO.y, HI.z ) * inv; float t = min( t3.x, min( t3.y, t3.z ) );
			vec3 q = p + d * t; float far = smoothstep( 0.5, 2.2, px.x );   // (from afar: the room's mean, no crawling dots)
			vec3 wall = mix( vec3( 0.62, 0.59, 0.54 ), R2 < 0.3 ? vec3( 0.4, 0.45, 0.48 ) : R2 < 0.45 ? vec3( 0.5, 0.36, 0.26 ) : vec3( 0.66, 0.65, 0.62 ), 0.8 ), c; float lamp = 0.0;
			if ( t == t3.y ) {
				if ( d.y > 0.0 ) { c = vec3( 0.6 ); vec2 l = abs( fract( vec2( q.x / 3.0, q.z / 2.4 ) ) - 0.5 ); lamp = mix( step( l.x, 0.2 ) * step( l.y, 0.07 ), 0.056, far ); }
				else c = R < 0.5 ? vec3( 0.2, 0.21, 0.23 ) : vec3( 0.29, 0.24, 0.19 );
			} else c = wall * ( t == t3.x ? 0.82 : 1.0 );
			// desks with their screens, a plant or a cupboard, on a line 1.7 m in
			{
				float td = 1.7 / d.z; vec3 k = p + d * td;
				if ( td < t ) { float w = fract( k.x / 2.0 ), u = facHash( vec2( floor( k.x / 2.0 ), room.y ) + room.x * 5.0 + seed ), h = k.y - facRoom.z, on = 0.0; vec3 o = vec3( 0.3, 0.25, 0.2 );
					if ( h > 0.68 && h < 0.74 && w > 0.1 && w < 0.9 ) on = 1.0; else if ( h < 0.68 && ( abs( w - 0.14 ) < 0.025 || abs( w - 0.86 ) < 0.025 ) ) on = 1.0;
					else if ( u < 0.7 && h > 0.84 && h < 1.2 && abs( w - 0.5 ) < 0.15 ) { on = 1.0; o = vec3( 0.05 ); }
					else if ( u > 0.8 && h < 1.7 && abs( w - 0.5 ) < 0.2 - 0.05 * abs( sin( h * 17.0 ) ) * step( 0.5, h ) ) { on = 1.0; o = h > 0.5 ? vec3( 0.12, 0.2, 0.08 ) : vec3( 0.45 ); }
					on *= 1.0 - far; c = mix( c, o, on ); t = mix( t, td, on ); q = mix( q, k, on ); lamp *= 1.0 - on; } }
			// daylight falls off into the room; a lit one has its ceiling's light too
			vec3 light = facSky * ( 0.75 * exp( - q.z * 0.42 ) + 0.07 ); float litR = facHash( room * 1.7 + seed + side * 5.0 + 11.0 ), night = emissive.r;
			float lit = facGlass.w < 0.0 ? 0.62 : litR < 0.44 ? 0.55 + 0.45 * facHash( room + 41.0 ) : 0.0; vec3 tone = facHash( room + 23.0 + seed ) < 0.45 ? vec3( 1.0, 0.8, 0.56 ) : vec3( 0.88, 0.95, 1.0 );
			vec3 seen = c * light + ( c * 0.5 + lamp * 1.6 ) * tone * lit * ( 0.16 + 0.84 * night );
			// a roller blind or slats, bay by bay but alike along an office
			float b0 = facHash( id + seed + side * 3.0 ), down = facHash( room + seed + 61.0 ) < 0.5 ? step( 0.72, b0 ) * ( 0.2 + 0.6 * facHash( id.yx + 9.0 ) )   : 0.16 + 0.12 * b0; if ( facGlass.w < 0.0 ) down = 0.0; float by = ST - ( ST - SILL ) * down;
			float bl = clamp( ( m.y - by ) / px.y + 0.5, 0.0, 1.0 );
			vec3 slat = vec3( 0.7, 0.68, 0.63 ) * mix( 0.8 + 0.2 * step( 0.25, fract( m.y * 14.0 ) ), 0.95, smoothstep( 0.01, 0.04, px.y ) );
			seen = mix( seen, slat * ( facSky * 0.5 + tone * lit * night * 0.3 ), bl );
			// the glass: a neutral coating that mirrors a fifth of what it sees, more at a slant
			float cosV = clamp( d.z, 0.0, 1.0 ), fres = pow( 1.0 - cosV, 5.0 );
			facGlow = seen * facPanel.w * ( 1.0 - fres ) * pane * ( 1.0 - bar );
			vec2 w = vec2( facHash( id + seed + side ), facHash( id.yx + seed + 19.0 ) ) - 0.5; vec2 bow = ( f - vec2( 0.5, 0.64 ) );   // (every pane hangs and bows a little its own way)
			facTilt = ( T * ( w.x * 0.014 + bow.x * 0.010 ) + vec3( 0.0, w.y * 0.010 + bow.y * 0.012, 0.0 ) ) * pane * ( 1.0 - bar );
			base = mix( base, facGlass.rgb, pane ); ro = mix( ro, 0.045, pane ); me = mix( me, 1.0, pane );
		}
		diffuseColor.rgb = mix( base, vec3( 0.52, 0.54, 0.55 ), bar ); roughnessFactor = mix( ro, 0.42, bar ); metalnessFactor = mix( me, 0.6, bar );
	}
`;
// The curtain wall's material: glass: what its coating mirrors (sRGB, a fifth to a third), panel: the spandrels, through: how clear it is
function laFacadeMaterial(W, { glass = 0x8c979c, panel = 0x4d5960, through = 0.62, room = [4, LA_FACADE.spandrel, 0.3, 3.25], lobby = false } = {}) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1 }), n = (W.facades = (W.facades || 0) + 1), G = new THREE.Color(glass).multiplyScalar(0.5), P = new THREE.Color(panel);
      const U = { facGlass: { value: new THREE.Vector4(G.r, G.g, G.b, lobby ? -n : n) }, facPanel: { value: new THREE.Vector4(P.r, P.g, P.b, through) }, facRoom: { value: new THREE.Vector4(...room) }, facSky: LA_FACADE_SKY };
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFacUv; varying vec3 vFacN; varying vec3 vFacV;')
          .replace('#include <project_vertex>', '#include <project_vertex>\n\tvFacUv = uv; vFacN = normalize( mat3( modelMatrix ) * normal ); vFacV = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz - cameraPosition;');
        if (typeof paneNoLamps === 'function') paneNoLamps(sh);   // (a street lamp stood in the panes as a round glare)
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LA_FACADE_GLSL)
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + LA_FACADE_MAIN)
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tnormal = normalize( normal + mat3( viewMatrix ) * facTilt );')
          // (the moon is a pale spot in a pane, no lamp)
          .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( mix( 5.0, 0.0, min( 1.0, emissive.r * 1.1 ) ) ) );')
          // (the sky's picture has its sun where the picture was taken, not where LA's stands: mirrored, it burnt a white spot into Tower A's panes, seen from the penthouse's pool at noon; brighter than the sky now is, it counts for little)
          .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n\t{ float facTop = 0.9 * max( facSky.r, max( facSky.g, facSky.b ) ), facIs = max( radiance.r, max( radiance.g, radiance.b ) ); if ( facIs > facTop ) radiance *= ( facTop + ( facIs - facTop ) * 0.03 ) / facIs; }')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance = facGlow;');
      };
      mat.customProgramCacheKey = () => 'la-facade';
      Object.assign(mat.userData, { finish: 'curtain wall', lookWear: true, lookWeather: 'none (glass)' });
      (W.nightMats = W.nightMats || []).push({ mat, on: 0.95, prop: 'emissiveIntensity' });
      if (n === 1 && W.ticks) W.ticks.push(laFacadeSkyNow);
      laFacadeSkyNow();
      return mat;
    }

// A bridge between two towers: a deck and a roof, a steel truss up either side with a post every 3 m or so, and glass between them.
// a, b: its ends along the way, c: its middle across, y: the deck's underside, along 'x' or 'z'
function laSkyBridge(g, M, along, a, b, c, y, w = 4.2, h = 4.0) {
      const len = b - a, mid = (a + b) / 2, put = (l, hh, d, mat, at, yy, off, o = {}) => laBox(g, along === 'x' ? l : d, hh, along === 'x' ? d : l, mat, along === 'x' ? at : c + off, yy, along === 'x' ? c + off : at, { shadow: false, ...o });
      put(len, 0.4, w + 0.2, M.steel, mid, y + 0.2, 0, { shadow: true }); put(len, 0.06, w - 0.2, M.concrete, mid, y + 0.43, 0);
      put(len, 0.34, w + 0.2, M.concrete, mid, y + 0.4 + h, 0, { shadow: true });
      const n = Math.max(2, Math.round(len / laM(3))), s = len / n, tall = h - 0.3, top = y + 0.4 + h - 0.2;
      [-1, 1].forEach(e => {
        const off = e * (w / 2 - 0.05);
        put(len, tall, 0.05, M.glass, mid, y + 0.4 + tall / 2, off);
        [y + 0.5, y + 0.4 + laM(1.05), top].forEach(yy => put(len, 0.12, 0.14, M.steel, mid, yy, off));
        for (let i = 0; i <= n; i++) put(0.14, tall, 0.18, M.steel, a + i * s, y + 0.4 + tall / 2, off);
        // the truss's slanting rods, leaning in toward the middle
        for (let i = 0; i < n; i++) { const up = i < n / 2 ? 1 : -1, l = Math.hypot(s, tall), t = Math.atan2(tall, s) * up; put(l, 0.09, 0.09, M.steel, a + (i + 0.5) * s, y + 0.4 + tall / 2, off - e * 0.12, along === 'x' ? { rz: t } : { rx: -t }); }
      });
    }
