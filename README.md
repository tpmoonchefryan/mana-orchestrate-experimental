# Mana Orchestrate Experimental

[Einzbern Experimental](https://github.com/tpmoonchefryan/einzbern-experimental) 的配套 Skill，当前源码候选版本为 `5.11.2-experimental.10`。

**首次公开发行准备中。** 可以单独安装本仓 Skill。引擎签名包和模型权重没有随源码提交发布。已有正式用户可继续使用 [Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate)。

## 安装 Skill

在目标项目目录运行。该示例也关闭了第三方安装工具自身的统计。

```sh
DISABLE_TELEMETRY=1 npx skills add tpmoonchefryan/mana-orchestrate-experimental
```

然后对助手说

> 加载 Mana Orchestrate Experimental。检查当前引擎版本和可用的实验版发行包，先说明安装范围、数据备份和回切方式。

这一步可以核对安装状态。只有存在配套签名发行包时才可通过向导下载安装引擎。新安装默认关闭实验埋点。切换引擎可能影响同设备的多个宿主。

## 版本和维护

本仓由引擎仓生成。[来源记录](.github/engine-source.json) 指定唯一的引擎提交。CI 在该提交上重新生成并比较文件，检查安装器语法和 Skill 归档摘要。修改请提交至[引擎源目录](https://github.com/tpmoonchefryan/einzbern-experimental/tree/main/skill/mana-orchestrate-experimental)。

[使用入口](skill/mana-orchestrate-experimental/SKILL.md) · [安装](skill/mana-orchestrate-experimental/references/install.md) · [更新与回滚](skill/mana-orchestrate-experimental/references/update.md) · [Apache-2.0](LICENSE)

## English

This is the generated companion Skill for Einzbern Experimental `5.11.2-experimental.10`. The command above installs only the Skill. Use it to check the device and plan a matching installation. Signed release assets and model weights are separate. Experimental tracing is off by default. Read the [installation guide](skill/mana-orchestrate-experimental/references/install.md) before switching channels.
