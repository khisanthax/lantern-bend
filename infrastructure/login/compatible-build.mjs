import {resolve} from "node:path"
import {build} from "esbuild"

// Recovery keeps the current account directory/consent code while restoring the
// previously verified room implementation and client assets. Limit redirects
// to the three specific gameplay imports of the current entry point.
export async function bundleLoginWorker(root,previousRoomRoot){
 const entry=resolve(root,"infrastructure/login/worker.mjs")
 const plugin={
  name:"previous-room-recovery",
  setup(api){
   api.onResolve({filter:/^(\.\/room\.mjs|\.\/room-store\.mjs|\.\.\/\.\.\/game\/src\/room\.ts)$/},args=>{
    if(resolve(args.importer)!==entry)return
    return {path:resolve(previousRoomRoot,"infrastructure/login",args.path)}
   })
  }
 }
 return (await build({
  absWorkingDir:root,entryPoints:[entry],bundle:true,format:"esm",target:"es2022",write:false,
  define:{__LB_HOUSES_ENABLED__:"true"},plugins:previousRoomRoot?[plugin]:[]
 })).outputFiles[0].text
}
