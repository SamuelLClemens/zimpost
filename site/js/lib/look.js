// How the top of Today looks: the ring or the line (Settings, "How Today looks"). A choice the person made is kept as
// it is; a value this release does not know shows the line and is not overwritten.
import * as store from "./store.js";

const DEFAULT = "ring"; // what a person sees who never chose: "ring" or "line"
export const get = () => (store.get("look", DEFAULT) === "ring" ? "ring" : "line");
export const set = (look) => store.set("look", look === "ring" ? "ring" : "line");
