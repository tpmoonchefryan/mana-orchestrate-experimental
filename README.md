# Mana Orchestrate Experimental

[Einzbern Experimental](https://github.com/tpmoonchefryan/einzbern-experimental) 的配套 Skill，当前公开预发行版本为 `6.0.0-experimental.1`。

[下载配套预发行版](https://github.com/tpmoonchefryan/mana-orchestrate-experimental/releases/tag/v6.0.0-experimental.1)。可以单独安装本仓 Skill。安装引擎时从引擎仓获取签名发行包和模型。已有正式用户可继续使用 [Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate)。

## 安装 Skill

在目标项目目录运行。该示例也关闭了第三方安装工具自身的统计。

```sh
DISABLE_TELEMETRY=1 npx skills add tpmoonchefryan/mana-orchestrate-experimental
```

然后对助手说

> 加载 Mana Orchestrate Experimental。检查当前引擎版本和可用的实验版发行包，先说明安装范围、数据备份和回切方式。

这一步可以核对安装状态。只有存在配套签名发行包时才可通过向导下载安装引擎。新安装默认关闭实验埋点。切换引擎可能影响同设备的多个宿主。

## 安装模型

使用 Node.js 24.16.0 从已安装的 Skill 目录运行 `node scripts/install.mjs --version 6.0.0-experimental.1`。默认从引擎仓下载并校验 1.0.0 模型，约 371 MiB，解压后约 814 MiB。需要 uv 和 Python 3.11。安装器复用已核实的缓存，支持断点续传。只用规则时加 `--no-models`。离线安装参见[安装指南](skill/mana-orchestrate-experimental/references/install.md)。

安装 Skill 本身不下载权重。常驻服务与登录自启需单独启用。模型文件、原始训练数据和用户索引均不进入本仓。模型许可与来源见[引擎仓模型卡](https://github.com/tpmoonchefryan/einzbern-experimental/blob/main/distribution/models/MODEL-CARD.md)。

## 版本和维护

本仓由引擎仓生成。[来源记录](.github/engine-source.json) 指定唯一的引擎提交。CI 在该提交上重新生成并比较文件，检查安装器语法和 Skill 归档摘要。修改请提交至[引擎源目录](https://github.com/tpmoonchefryan/einzbern-experimental/tree/main/skill/mana-orchestrate-experimental)。

[使用入口](skill/mana-orchestrate-experimental/SKILL.md) · [安装](skill/mana-orchestrate-experimental/references/install.md) · [更新与回滚](skill/mana-orchestrate-experimental/references/update.md) · [Apache-2.0](LICENSE)

## English

This is the generated companion Skill for Einzbern Experimental `6.0.0-experimental.1`. The command above installs only the Skill. Use it to check the device and plan a matching installation. Signed release assets and model weights are separate. Experimental tracing is off by default. Read the [installation guide](skill/mana-orchestrate-experimental/references/install.md) before switching channels.
