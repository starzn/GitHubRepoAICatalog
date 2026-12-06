import { expect, test } from "@playwright/test";

import type { RepoDetail } from "@/types/repo";

const repo: RepoDetail = {
  id: "editor-fixture",
  owner: "example",
  name: "catalog",
  fullName: "example/catalog",
  htmlUrl: "https://github.com/example/catalog",
  description: null,
  summary: "测试仓库",
  categoryGroup: "技术开发",
  category: "开发工具",
  tags: ["原标签"],
  language: "TypeScript",
  stars: 12,
  forks: 2,
  openIssues: 1,
  license: null,
  topics: [],
  readmeText: null,
  analysisReason: "开发工具",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  analyzedAt: "2026-01-01T00:00:00Z",
};

const endpoint = `**/api/repos/${repo.id}`;

test.beforeEach(async ({ page }) => {
  await page.route(endpoint, (route) => route.fulfill({ json: repo }));
  await page.goto(`/repos/${repo.id}`);
  await page.getByRole("button", { name: "编辑分类和标签" }).click();
});

test("确认输入法候选词时保留输入，普通回车才添加标签", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "新标签" });
  await input.fill("工具");
  for (const ime of [{ isComposing: true }, { keyCode: 229 }]) {
    await input.dispatchEvent("keydown", { key: "Enter", ...ime });
    await expect(input).toHaveValue("工具");
    await expect(page.getByText("#工具", { exact: true })).toHaveCount(0);
  }

  await input.press("Enter");
  await expect(input).toHaveValue("");
  await expect(page.getByText("#工具", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "删除标签 工具" }).click();
  await expect(page.getByText("#工具", { exact: true })).toHaveCount(0);
});

test("保存时锁定编辑，失败后保留修改并可重试", async ({ page }) => {
  let releaseResponse!: () => void;
  const pendingResponse = new Promise<void>((resolve) => {
    releaseResponse = resolve;
  });
  const changes = { categoryGroup: "其他", category: "教育学习", tags: ["课程"] };
  const attempts: unknown[] = [];
  await page.route(endpoint, async (route) => {
    if (route.request().method() !== "PATCH") return route.fallback();
    attempts.push(route.request().postDataJSON());
    if (attempts.length === 1) {
      await pendingResponse;
      return route.fulfill({ status: 503, json: { error: "请重试" } });
    }
    return route.fulfill({ json: { ...repo, ...changes } });
  });

  const group = page.getByRole("group", { name: "仓库分类" });
  const tags = page.getByRole("group", { name: "分析标签" });
  await group.getByRole("button", { name: "技术开发" }).click();
  await group.getByRole("button", { name: "其他", exact: true }).click();
  await group.getByRole("button", { name: "游戏" }).click();
  await group.getByRole("button", { name: "教育学习" }).click();
  await tags.getByRole("button", { name: "删除标签 原标签" }).click();
  await tags.getByRole("textbox").fill("课程");
  await tags.getByRole("button", { name: "添加标签" }).click();

  const save = page.getByRole("button", { name: "保存", exact: true });
  await save.click();
  try {
    await expect(page.getByRole("button", { name: "保存中..." })).toBeDisabled();
    await expect(page.getByRole("button", { name: "取消" })).toBeDisabled();
    await expect(group.getByRole("button", { name: "其他", exact: true })).toBeDisabled();
    await expect(group.getByRole("button", { name: "教育学习" })).toBeDisabled();
    await expect(tags.getByRole("textbox")).toBeDisabled();
    await expect(tags.getByRole("button", { name: "删除标签 课程" })).toBeDisabled();
    await expect(tags.getByRole("button", { name: "添加标签" })).toBeDisabled();
  } finally {
    releaseResponse();
  }

  await expect(page.getByText("请重试", { exact: true })).toBeVisible();
  await expect(tags.getByRole("textbox")).toBeEnabled();
  await save.click();
  await expect(page.getByRole("button", { name: "编辑分类和标签" })).toBeVisible();
  await expect(page.getByText("其他 / 教育学习", { exact: true })).toBeVisible();
  await expect(page.getByText("#课程", { exact: true })).toBeVisible();
  expect(attempts).toEqual([changes, changes]);
});
