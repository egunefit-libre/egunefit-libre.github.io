// Service worker de Libre (app y editor): su prefijo de caché, su lista de archivos y la lógica común. Está en esta
// carpeta porque su ámbito es la carpeta en la que está, y tiene que cubrir app/ y editor/.
const CACHE = "libre-";
importScripts("archivos.js?v=0.5.0", "sw-base.js?v=0.5.0");
