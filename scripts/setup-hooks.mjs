// Liga os ganchos do Git da pasta .githooks (roda sozinho no npm install).
import { execFileSync } from 'node:child_process'

try {
  execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { stdio: 'ignore' })
} catch {
  // Fora de um repositório Git (ex.: pacote baixado): nada a fazer.
}
