(function attachStages(root) {
  const WIAV = root.WIAV ||= {};
  const I = WIAV.BIOME_IMAGES;
  const make = (id, name, subtitle, seed, backdrops, palette, terrain, trail, hazard, catchments, mechanic) => Object.freeze({
    id, name, subtitle, seed, backdrops, palette, terrain: Object.freeze({ seed, ...terrain }), trail: Object.freeze(trail),
    hazard: Object.freeze(hazard), start: Object.freeze({ x: 0, z: -58 }),
    catchments: Object.freeze(catchments.map((c, i) => Object.freeze({ id: `${id}-${i + 1}`, radius: 5, ...c }))),
    mechanic: Object.freeze(mechanic),
  });
  WIAV.STAGES = Object.freeze([
    make('red-canopy','RED CANOPY','Leave a line the rain can follow.',11,[I.canopyRed,I.silkGrove,I.springArch],
      { ground:'#173d2b', far:'#526c35', water:'#7be2cf', accent:'#e45a4f', fog:'#8ab694' },
      { amplitude:6.5,roughness:1.0,ridgeStrength:2.8,scale:.037 },
      { maxAge:30,waterDelay:1.6,waterSpeed:13 }, { type:'root-pulse',strength:.8,count:4 },
      [{x:-28,z:-16},{x:31,z:18},{x:-4,z:61}], { wakeBoost:5,wetFriction:.96 }),
    make('rainhouse','RAINHOUSE','The world remembers the line.',23,[I.swampRoot,I.rainhouse,I.forestCabin],
      { ground:'#0f322d', far:'#315a48', water:'#71d9d7', accent:'#f0a95f', fog:'#6d9186' },
      { amplitude:5.2,roughness:1.2,ridgeStrength:2.1,scale:.04,basinDepth:2 },
      { maxAge:29,waterDelay:1.7,waterSpeed:13.4 }, { type:'rain-curtain',strength:1.05,count:5 },
      [{x:34,z:-15},{x:-31,z:22},{x:12,z:64}], { wakeBoost:6.5,wetFriction:.98 }),
    make('stormglen','STORMGLEN','Keep the river alive under pressure.',37,[I.stormBromeliad,I.waterfallFern,I.alpineJungle],
      { ground:'#183a35', far:'#263f49', water:'#9de7ff', accent:'#d990a7', fog:'#596f7a' },
      { amplitude:9.5,roughness:1.35,ridgeStrength:4.6,scale:.034 },
      { maxAge:25,waterDelay:1.85,waterSpeed:14 }, { type:'dry-front',strength:1.3,count:4 },
      [{x:-36,z:-10},{x:39,z:26},{x:-10,z:70}], { wakeBoost:7,wetFriction:.98 }),
    make('saltfold','SALTFOLD','Waste nothing.',51,[I.roseCanyon,I.saltTerraces],
      { ground:'#8b5d52', far:'#d4a485', water:'#b8f2dd', accent:'#602f50', fog:'#dcb49b' },
      { amplitude:7.8,roughness:.82,ridgeStrength:5.1,scale:.03,baseHeight:1 },
      { maxAge:18,waterDelay:1.55,waterSpeed:14.6 }, { type:'heat-fold',strength:1.45,count:6 },
      [{x:32,z:-12},{x:-34,z:30},{x:8,z:72}], { wakeBoost:7.5,wetFriction:1.01,shadePreserves:true }),
    make('pearl-coast','PEARL COAST','Water becomes movement.',67,[I.pearlCoast,I.mangroveSea],
      { ground:'#b8b3a7', far:'#d9cab5', water:'#66d8d2', accent:'#f0a5a6', fog:'#b7dfdc' },
      { amplitude:4.3,roughness:.72,ridgeStrength:2.6,scale:.028,basinDepth:1.5 },
      { maxAge:24,waterDelay:1.35,waterSpeed:16 }, { type:'tidal-shear',strength:1.65,count:5 },
      [{x:-38,z:-8},{x:36,z:34},{x:-7,z:76}], { wakeBoost:10,wetFriction:1.08,wetSurface:true }),
    make('glasswinter','GLASSWINTER','The path becomes architecture.',83,[I.glasswinter,I.rootCathedral,I.valleyAfterRain],
      { ground:'#b9d7dd', far:'#ecf3ef', water:'#b9ffff', accent:'#ee9f9b', fog:'#d7e9e9' },
      { amplitude:8.4,roughness:.93,ridgeStrength:4.4,scale:.031,baseHeight:.5 },
      { maxAge:40,waterDelay:1.25,waterSpeed:17 }, { type:'ice-crack',strength:1.8,count:6 },
      [{x:35,z:-7},{x:-39,z:34},{x:5,z:82}], { wakeBoost:12,wetFriction:1.14,freezeTrail:true }),
  ]);
})(globalThis);
