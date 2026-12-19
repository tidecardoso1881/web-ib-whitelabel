const { getDefaultConfig } = require('expo/metro-config')
const config = getDefaultConfig(__dirname)
// O Router e o renderer precisam da mesma cópia do React do SDK no monorepo.
config.resolver.resolveRequest = (context, name, platform) => {
  if (/^react(-dom)?(\/|$)/.test(name)) {
    return context.resolveRequest({ ...context, originModulePath: __filename }, name, platform)
  }
  return context.resolveRequest(context, name, platform)
}
module.exports = config
