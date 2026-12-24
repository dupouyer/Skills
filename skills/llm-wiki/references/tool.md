# 在独立目录维护索引

工具使用 Python 3.11 及以上版本的标准库。示例从技能目录运行。把示例路径换成获准使用的独立知识库目录，放在技能安装目录之外。已有项目适配器时按项目入口执行。

## 新建

```sh
python -B -X utf8 scripts/wiki.py init /path/to/domain
```

`init` 只创建新目录。按 [领域模板](../templates/domain.md) 填写生成的 `AGENTS.md`。为每个问题建立 Markdown 页，用 `# 标题` 和一句话摘要开头。原始材料另存，页面只保留授权的提炼和引用。

## 同步和检查

```sh
python -B -X utf8 scripts/wiki.py sync /path/to/domain --note "补充首次打开的对照，缩小结论范围"
python -B -X utf8 scripts/wiki.py check /path/to/domain
```

[wiki.py](../scripts/wiki.py) 读取领域内的 Markdown 页。根目录的 `AGENTS.md` 规定边界，`index.md` 和 `log.md` 留给生成器。同步前先检查现有文件。正文版本变化时追加一条维护记录。重复同步不会重复记账。只读检查发现索引、日志过期或页面有问题时返回非零状态。

使用简单的行内相对链接。工具检查本地文件是否存在且留在领域内，跳过网址和锚点，不检查标题锚点、网页可用性、复杂 Markdown 语法或事实。它不会访问会话服务。工具不接受重定向目录。缺少 Python 时可以手动回查原页，标明未运行的检查。

## 供项目适配器调用

公开函数 `maintain(root, note=None, *, validate=None, tz=None)` 接受领域路径。省略 `note` 时只读。传非空说明才同步。项目可传入 `validate(pages)`，按相对路径与正文的字典核对原始引用，返回可序列化的问题列表。问题会阻止写入。`tz` 控制日志时区，默认使用本地时间。返回值包含 `revision`、`pages` 和 `issues`。只从可信安装目录加载函数，不从知识页加载代码。
