// The downloadable edition supplies these same bytes as data URLs. The hosted
// edition resolves them beside the application without a remote asset service.
export function assetURL(path){
 const embedded=globalThis.__VELVET_ASSETS__;
 return embedded?.[path]||new URL(path,import.meta.url).href;
}
