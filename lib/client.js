/**
 * 回形针上传按钮 — Client 半部
 * 在输入框工具行（conversation.input.left，位于「full access」权限按钮右侧）
 * 注册回形针按钮：点击选桌面文件 → base64 传给 Host（ctx.remote.paperclipUpload.upload）
 * → 成功后输入框显示「📄 文件名」。
 */
window.__ModuleLoader__.load({
  id: 'dsh-paperclip-upload',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    let react = require('react')

    function readFileAsBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          const dataUrl = String(reader.result || '')
          const comma = dataUrl.indexOf(',')
          resolve(comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl)
        }
        reader.onerror = () => reject(reader.error || new Error('读取文件失败'))
        reader.readAsDataURL(file)
      })
    }

    const inject = [
      "slots"
    ]

    function apply(ctx) {
      const slots = ctx.get('slots')
      if (slots === undefined) return
      slots.inject('conversation.input.left', () => {
          return slots.register(
        { name: 'conversation.input.left', id: 'paperclip-upload' },
        (props) => {
              const { sessionId, useSessions, useInput, inputActions } = props
          const cwd = useSessions((s) => (sessionId === undefined ? undefined : s.byId[sessionId]?.cwd))
          const draft = useInput((s) => s.draft)
          const [busy, setBusy] = react.useState(false)
          const [hover, setHover] = react.useState(false)
          const [notice, setNotice] = react.useState(null)
          const [noticeKind, setNoticeKind] = react.useState('ok')
          const inputRef = react.useRef(null)

          const showNotice = (text, kind) => {
            setNotice(text)
            setNoticeKind(kind || 'ok')
          }

          const upload = async (file) => {
            if (!file) return
            if (file.size > 25 * 1024 * 1024) { showNotice('文件超过 25MB 上限', 'error'); return }
            setNotice(null)
            setBusy(true)
            try {
              const base64 = await readFileAsBase64(file)
              const response = await fetch('/api/pcup-upload', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  cwd,
                  fileName: file.name,
                  base64,
                  size: file.size,
                  mime: file.type,
                }),
              })
              let result = null
              try { result = await response.json() } catch (e) {}
              if (result && result.ok) {
                inputActions.setDraft(draft + '\n📄 ' + file.name)
              } else {
                showNotice((result && result.error) || '上传失败', 'error')
              }
            } catch (error) {
              showNotice('上传失败：' + String((error && error.message) || error), 'error')
            } finally {
              setBusy(false)
              if (inputRef.current !== null) inputRef.current.value = ''
            }
          }

          const btnStyle = {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '28px',
            height: '28px',
            padding: '0',
            border: '1px solid transparent',
            borderRadius: '8px',
            background: hover ? 'var(--dsw-alias-interactive-bg-hover)' : 'transparent',
            color: hover ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-label-secondary)',
            cursor: busy || cwd === undefined ? 'default' : 'pointer',
            opacity: busy || cwd === undefined ? 0.45 : 1,
            flex: 'none',
            transition: 'background .15s ease, color .15s ease',
          }

          return react.createElement('div', { style: { display: 'inline-flex', alignItems: 'center', position: 'relative', height: '28px', marginLeft: '-12px' } },
            react.createElement('button', {
              type: 'button',
              style: btnStyle,
              'aria-label': '上传文件',
              title: '上传文件到工作区',
              disabled: busy || cwd === undefined,
              onClick: () => { if (inputRef.current !== null) inputRef.current.click() },
              onMouseEnter: () => setHover(true),
              onMouseLeave: () => setHover(false),
            },
              react.createElement('svg', { viewBox: '0 0 16 16', width: '14', height: '14', fill: 'none', 'aria-hidden': true },
                react.createElement('path', { d: 'M5.5498 9.75V5H6.9502V9.75C6.9502 10.3299 7.4201 10.7998 8 10.7998C8.5799 10.7998 9.0498 10.3299 9.0498 9.75V4.5C9.0498 2.9536 7.7964 1.7002 6.25 1.7002C4.7036 1.7002 3.4502 2.9536 3.4502 4.5V9.75C3.4502 12.2629 5.4871 14.2998 8 14.2998C10.5129 14.2998 12.5498 12.2629 12.5498 9.75V4H13.9502V9.75C13.9502 13.0361 11.2861 15.7002 8 15.7002C4.71391 15.7002 2.0498 13.0361 2.0498 9.75V4.5C2.04981 2.1804 3.9304 0.299806 6.25 0.299805C8.5696 0.299805 10.4502 2.1804 10.4502 4.5V9.75C10.4502 11.1031 9.3531 12.2002 8 12.2002C6.6469 12.2002 5.5498 11.1031 5.5498 9.75Z', fill: 'currentColor' })
              )
            ),
            react.createElement('input', {
              ref: inputRef,
              type: 'file',
              style: { display: 'none' },
              onChange: (event) => {
                const files = event.target.files
                if (files && files.length > 0) upload(files[0])
              },
            }),
            notice !== null && react.createElement('div', {
              style: {
                position: 'absolute',
                bottom: 'calc(100% + 8px)',
                left: '50%',
                transform: 'translateX(-50%)',
                whiteSpace: 'nowrap',
                padding: '5px 10px',
                borderRadius: '8px',
                fontSize: '12px',
                background: 'var(--dsw-alias-bg-overlay)',
                border: '1px solid var(--dsw-alias-border-l1)',
                color: noticeKind === 'error' ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-primary)',
                boxShadow: '0 4px 16px rgba(0,0,0,.18)',
                zIndex: 20,
              },
            }, notice)
          )
        }
      )
      })
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  }
})
