import { SETTINGS_STORAGE_KEY } from "@/stores/settings.store";
import { SIDEBAR_STORAGE_KEY } from "@/stores/sidebar.store";
import { THEME_STORAGE_KEY } from "@/stores/theme.store";

/**
 * Runs in <head> before first paint so the saved theme and sidebar width never
 * flash. Must stay in step with the effects in preferences-sync.
 */
export const preferencesScript = `(function(){
var r=document.documentElement;
function read(k){try{return (JSON.parse(localStorage.getItem(k))||{}).state||{}}catch(e){return {}}}
var t=read(${JSON.stringify(THEME_STORAGE_KEY)}).theme;
var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
r.dataset.theme=d?"dark":"light";
r.dataset.sidebar=read(${JSON.stringify(SIDEBAR_STORAGE_KEY)}).collapsed?"collapsed":"expanded";
var s=read(${JSON.stringify(SETTINGS_STORAGE_KEY)});
r.dataset.accent=s.accent||"green";
r.dataset.density=s.density||"comfortable";
})()`;
