import {CanvasTexture, RepeatWrapping, SRGBColorSpace, Texture} from "three";

// Coordinates use the same top-left origin as the baked atlas.
export const ATLAS = [
 ["Sunmeatia",.45,.32,0], ["ASP.NET Core",.558,.399,0], ["Blazor",.621,.586,0],
 [".NET MAUI",.432,.662,0], ["WPF",.238,.613,0], ["WinForms",.14,.355,0],
 ["Aspire",.87,.322,0], ["NativeAOT",.896,.684,0], ["F#",.021,.592,0],
 ["Orleans",.676,.293,0], ["ML.NET",.287,.233,0], ["Semantic Kernel",.757,.714,0],
 ["EF Core Valley",.445,.372,1], ["LINQ Highlands",.515,.368,1],
 ["Roslyn Mountains",.445,.277,1], ["Kestrel City",.577,.437,1],
 ["SignalR Peninsula",.492,.414,1], ["Minimal APIs Coast",.566,.358,1],
 ["gRPC Archipelago",.694,.353,1], ["OpenTelemetry Ridge",.87,.274,1],
 ["Razor Bay",.619,.539,1], ["YARP Passage",.79,.331,1],
 ["SIMD Peaks",.917,.638,1], ["Span Valley",.906,.721,1],
 ["Generic Math Plateau",.852,.686,1], ["Source Generator City",.91,.669,1],
 ["Native Interop Harbor",.858,.731,1], ["Dependency Injection District",.56,.473,1],
 ["Avalonia Island",.269,.65,1], ["Uno Peninsula",.454,.699,1],
 ["Dapper Province",.411,.614,1], ["Polly Coast",.182,.392,1],
 ["FluentValidation Valley",.13,.319,1], ["BenchmarkDotNet Observatory",.288,.194,1],
 ["Microsoft.Extensions.AI Territory",.76,.674,1], ["MCP Harbor",.753,.758,1],
 ["CLR Ocean",.337,.53,2], ["NuGet Sea",.522,.56,2], ["Roslyn Ocean",.36,.80,2],
 ["Runtime Ocean",.08,.21,2], ["Kestrel Gulf",.597,.47,2], ["BCL Sea",.201,.471,2],
 ["CoreCLR Ocean",.741,.48,2], ["GC Trench",.97,.48,2], ["JIT Sea",.854,.515,2],
 ["Async Passage",.696,.675,2], ["ThreadPool Strait",.23,.30,2],
 ["Reflection Bay",.286,.564,2], ["WebAssembly Sea",.551,.706,2],
 ["Assembly Ocean",.11,.745,2], ["Task Parallel Current",.633,.187,2],
];

const imageCache = new Map();
function imageFor(url) {
 if (!imageCache.has(url)) {
  const pending = new Promise((resolve,reject) => {
   const image = new Image();
   image.onload = () => resolve(image);
   image.onerror = () => reject(new Error("Could not load " + url));
   image.src = url;
  });
  imageCache.set(url,pending);
  pending.catch(() => imageCache.delete(url));
 }
 return imageCache.get(url);
}

function createLabels() {
 const canvas = document.createElement("canvas");
 canvas.width = 4096; canvas.height = 2048;
 const ctx = canvas.getContext("2d");
 ctx.textBaseline = "middle";
 ctx.textAlign = "center";
 const styles = [
  ["600 44px Georgia, serif","#f3ecd2","#172126",8],
  ["500 26px system-ui, sans-serif","#e9dfbf","#182825",6],
  ["italic 35px Georgia, serif","#a4d8e4","#0a263e",7],
 ];
 for (const tier of [2,1,0]) {
  for (const [name,u,v,kind] of ATLAS) {
   if (tier !== kind) continue;
   const [font,color,outline,stroke] = styles[tier];
   ctx.font = font;
   ctx.fillStyle = color;
   ctx.strokeStyle = outline;
   ctx.lineWidth = stroke;
   ctx.lineJoin = "round";
   const x = u*canvas.width, y = v*canvas.height;
   const width = canvas.width*(tier===0?.085:tier===1?.083:.092);
   for (const shift of [-canvas.width,0,canvas.width]) {
    ctx.strokeText(name,x+shift,y,width);
    ctx.fillText(name,x+shift,y,width);
   }
  }
 }
 return canvas;
}

export async function loadAtlas(renderer, mobile) {
 const size = mobile || renderer.capabilities.maxTextureSize < 4096 ? "2k" : "4k";
 const urls = ["surface","relief","clouds"].map(name => "/dotnet-universe/"+name+"-"+size+".webp");
 const images = await Promise.all([...urls,"/dotnet-universe/nebula.webp"].map(imageFor));
 const labels = createLabels();
 if (size === "2k") {
  const small = document.createElement("canvas");
  small.width = 2048; small.height = 1024;
  small.getContext("2d").drawImage(labels,0,0,small.width,small.height);
  labels.width = 0;
  return atlasTextures(renderer,images,small);
 }
 return atlasTextures(renderer,images,labels);
}

function atlasTextures(renderer,images,labels) {
 const textures = [...images.map(image => new Texture(image)),new CanvasTexture(labels)];
 textures.forEach(texture => {
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = Math.min(texture===textures[3]?4:12,renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
 });
 textures[0].colorSpace = SRGBColorSpace;
 textures[4].colorSpace = SRGBColorSpace;
 return textures;
}

export async function promoteSurfaceAtlas(renderer,surface,relief,isActive) {
 // Keep startup and cloud bandwidth unchanged. Only improve the maps used in close-up.
 if(surface.image.width>=4096||renderer.capabilities.maxTextureSize<4096)return false;
 if((navigator.deviceMemory??4)<4)return false;
 const maps=await Promise.all(["surface","relief"].map(name=>imageFor("/dotnet-universe/"+name+"-4k.webp")));
 if(!isActive())return false;
 [surface,relief].forEach((texture,index)=>{
  // Reuse the sampler and release its prior GPU allocation before uploading.
  texture.dispose();
  texture.image=maps[index];
  texture.needsUpdate=true;
 });
 return true;
}
