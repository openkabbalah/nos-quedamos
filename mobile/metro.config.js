// La app reutiliza la lógica del sistema web (../lib): reservas, precios, clientes y ajustes.
const path = require("path")
const { getDefaultConfig } = require("expo/metro-config")

const config = getDefaultConfig(__dirname)
config.watchFolders = [
  path.resolve(__dirname, "../lib"),
  path.resolve(__dirname, "../supabase/functions/_shared"),
]
// Las librerías salen siempre de la app, nunca de la web.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")]
module.exports = config
