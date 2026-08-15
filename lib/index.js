/**
 * 回形针上传按钮 — Host 半部
 * 注册 HTTP 上传端点 POST /api/pcup-upload：
 * 接收 { cwd, fileName, base64, size }，通过 shell（python3 解码）写入工作区 uploads/ 目录。
 * 用 HTTP 而非 typert Remote，避免 client 端 remote 注册表同步问题。
 */
const MAX_BYTES = 25 * 1024 * 1024
const UPLOAD_DIR = 'uploads'

function sanitizeName(name) {
  const raw = String(name ?? '').replace(/\\/g, '/').split('/').pop() ?? ''
  const cleaned = raw.replace(/[^\p{L}\p{N}._\- ]/gu, '_').replace(/^\.+/, '').trim()
  return cleaned === '' ? 'upload.bin' : cleaned
}

function readBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > limitBytes) {
        req.destroy()
        reject(new Error('请求体过大'))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')))
    req.on('error', reject)
  })
}

const inject = ['webServer']

function apply(ctx) {
  const webServer = ctx.get('webServer')
  if (webServer === undefined) {
    console.error('[dsh-paperclip-upload] webServer service unavailable')
    return
  }
  const disposer = webServer.register({
    kind: 'exact',
    path: '/api/pcup-upload',
    handler: async (req, res) => {
      const send = (code, obj) => {
        res.writeHead(code, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify(obj))
      }
      try {
        if (req.method !== 'POST') return send(405, { ok: false, error: 'method not allowed' })
        const raw = await readBody(req, 50 * 1024 * 1024)
        let args
        try {
          args = JSON.parse(raw)
        } catch {
          return send(400, { ok: false, error: 'invalid json' })
        }
        const o = (args && typeof args === 'object') ? args : {}
        const { cwd, fileName, base64, size } = o
        if (typeof cwd !== 'string' || !cwd.startsWith('/')) return send(400, { ok: false, error: '工作区路径无效' })
        if (typeof base64 !== 'string' || base64.length === 0) return send(400, { ok: false, error: '文件内容为空' })
        if (typeof size === 'number' && size > MAX_BYTES) return send(400, { ok: false, error: '文件超过 25MB 上限' })
        if (base64.length > Math.ceil(MAX_BYTES / 3) * 4 + 64) return send(400, { ok: false, error: '文件超过 25MB 上限' })

        const shell = ctx.get('shell')
        if (shell === undefined) return send(500, { ok: false, error: 'shell 服务不可用' })

        const name = sanitizeName(fileName)
        const target = `${UPLOAD_DIR}/${name}`
        const quote = (s) => `'${s.replace(/'/g, `'\\''`)}'`
        const command = `mkdir -p ${quote(UPLOAD_DIR)} && python3 -c 'import base64,sys;open(sys.argv[1],"wb").write(base64.b64decode(sys.stdin.read()))' ${quote(target)}`

        const spec = shell.resolve({ command, workdir: cwd, stdin: base64, timeoutMs: 30000 })
        const result = await shell.run(spec)
        if (result.exitCode !== 0) return send(500, { ok: false, error: `写入失败 (exit ${result.exitCode})` })
        return send(200, { ok: true, relPath: target })
      } catch (error) {
        return send(500, { ok: false, error: String((error && error.message) || error) })
      }
    }
  })
  if (typeof disposer === 'function') ctx.effect(() => disposer)
}

export default { inject, apply }
