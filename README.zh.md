# dsh-paperclip-upload

DeepSeek Harness (DSH) Web UI 的回形针上传按钮插件。点击回形针，从桌面选择一个文件，即可上传到当前会话工作区的 `uploads/` 目录；输入框会显示「📄 文件名」，发送后 agent 就能找到并读取该文件。

## 功能

- 回形针按钮位于输入框工具行、「full access」权限选择器右侧（紧挨着）。
- 支持任意文件（文本/二进制），上限 25MB，上传到工作区 `uploads/` 目录。
- 上传成功后输入框草稿显示「📄 文件名」——发送即可让 agent 读取上传的文件。
- 永久插件：安装进 `web` profile，重启 `dsh web` 后自动加载、不会丢失。

## 安装

```sh
dsh plugin --profile web add https://github.com/paul-xing/dsh-paperclip-upload/archive/refs/tags/v1.0.0.tar.gz
```

安装完成后重启 `dsh web`，回形针按钮即出现在输入框权限选择器旁边。

## 使用

1. 点击回形针按钮。
2. 选择电脑上的文件。
3. 文件写入 `<工作区>/uploads/<文件名>`，输入框显示「📄 文件名」。
4. 发送消息，agent 即可定位并读取该文件。

## 原理

- **Client 半部**（`lib/client.js`）：注册到 `conversation.input.left` 区域（权限选择器右侧），读取文件为 base64，POST 到 Host 端点。
- **Host 半部**（`lib/index.js`）：通过 `webServer` 服务（`inject: ['webServer']`）注册 HTTP 端点 `POST /api/pcup-upload`，用 `shell` 服务经 python3 解码 base64，写入会话工作区。

## 配置

无需配置。上传大小上限 25MB（Client 与 Host 双侧校验）。

## 开发

`lib/` 下的构建产物直接提交，安装无需构建步骤。本地开发与 DSH harness 环境一致；插件目录的 `node_modules` 链接到 harness 的依赖包。

## License

MIT
