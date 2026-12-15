# 寿险精算互动课堂

[打开互动课堂](https://ferryhe.github.io/actuarial-classroom/) · [从生存函数开始](https://ferryhe.github.io/actuarial-classroom/#study/survival) · [学习路线](https://ferryhe.github.io/actuarial-classroom/#path/survival) · [随堂测验](https://ferryhe.github.io/actuarial-classroom/#quiz/udd)

第一章围绕单生命生存模型展开。14 个知识点分为四组，每张知识卡都有直觉解释、公式、推导、例题和可以自己回答的问题。

## 先做一个小实验

100 人刚过生日，预计一年后还有 64 人活着。半年时，你预计还有多少人？

进入[分数年龄实验](https://ferryhe.github.io/actuarial-classroom/#study/udd)，将年度死亡概率调到 36%，时间调到 0.5 年。比较三种模型的半年生存概率，再切换到死亡力。试着解释为何三条生存曲线有相同的起点和终点，年中却不同。

## 怎样使用

- **学习路线**会标出当前概念的先修知识，并根据独立答题情况推荐下一步。可以随时跳到其他主题。
- **互动导学**按中英文关键词和精算符号查找自编知识卡。选择「换我来讲」后可对照参考思路自评。公开版不调用生成式模型。
- **生成讲义**可选学生版或教师版。勾选相同主题、使用相同试卷号，即可导出配套 Markdown 讲义，或通过浏览器打印。
- **随堂测验**提供单题、分组、自适应五题和全章练习。选项由本地程序判分。答错和使用过提示的题会优先进入复习。
- **学习记录**保存在当前浏览器中。可导出 JSON，切换设备或清除站点数据不会自动恢复。请勿在自由回答中填写个人信息。

所有题目和参数均为教学示例。页面不收集学生回答，没有账号系统或跨设备同步。

## 维护与发布

本仓库仅包含公开教学内容。网站直接使用 `docs/`，不需要构建服务或 API 密钥。脚本、样式和数学字体均使用相对路径。GitHub Pages 使用 `main` 分支的 `/docs` 目录。发布前运行以下检查。

~~~sh
node tests/check.cjs
python -m http.server 8080 --bind 127.0.0.1 --directory docs
~~~

打开 [本地预览](http://127.0.0.1:8080/)。知识卡与先修关系在 [cards.js](docs/cards.js)，题型在 [questions.js](docs/questions.js)，路线分组在 [path.js](docs/path.js)。添加主题时同步修改简短标题和测试。请检查暂存的文件，避免提交未获准公开的课件、学生记录或本机配置。

数学排版使用 [KaTeX](https://github.com/KaTeX/KaTeX) 0.16.44，附[许可文本](docs/vendor/LICENSE)。
