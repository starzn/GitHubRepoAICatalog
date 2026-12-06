import { mock } from "node:test";
import { expect, test } from "@playwright/test";

import prisma from "@/src/lib/prisma";
import { PATCH } from "./route";

const storedRepo = {
  id: "sample-repo",
  categoryGroup: "其他",
  category: "游戏",
  tags: ["旧标签"],
};

const update = mock.fn(({ data }: { data: Omit<typeof storedRepo, "id"> }) => ({
  ...storedRepo,
  ...data,
}));
const originalDelegate = prisma.githubRepo;

test.beforeAll(() => {
  Object.assign(prisma, {
    githubRepo: {
      findUnique: ({ where }: { where: { id: string } }) =>
        where.id === storedRepo.id ? storedRepo : null,
      update,
    },
  });
});
test.beforeEach(() => update.mock.resetCalls());
test.afterAll(() => {
  Object.assign(prisma, { githubRepo: originalDelegate });
});

function patch(body: string, id = storedRepo.id) {
  const request = new Request(`http://localhost/api/repos/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body,
  });
  return PATCH(request, { params: Promise.resolve({ id }) });
}

for (const fields of [
  { categoryGroup: "技术开发", category: "开发工具", tags: ["工具", "中文"] },
  { categoryGroup: "其他", category: "其他", tags: [] },
]) {
  test(`saves ${fields.category} and replaces the tag list`, async () => {
    const response = await patch(JSON.stringify(fields));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ...storedRepo, ...fields });
    expect(update.mock.calls.map((call) => call.arguments)).toEqual([
      [{ where: { id: storedRepo.id }, data: fields }],
    ]);
  });
}

for (const [categoryGroup, category] of [
  ["其他", "未知分类"],
  ["技术开发", "游戏"],
  ["未知分组", "游戏"],
]) {
  test(`rejects ${categoryGroup}/${category} before writing`, async () => {
    const response = await patch(JSON.stringify({ categoryGroup, category, tags: [] }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: expect.any(String) });
    expect(update.mock.callCount()).toBe(0);
  });
}

test("returns 400 for malformed JSON", async () => {
  const response = await patch("{");
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "请求体格式无效" });
  expect(update.mock.callCount()).toBe(0);
});

test("returns 404 for a missing repo", async () => {
  const response = await patch(JSON.stringify(storedRepo), "missing-repo");
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "仓库不存在" });
  expect(update.mock.callCount()).toBe(0);
});
