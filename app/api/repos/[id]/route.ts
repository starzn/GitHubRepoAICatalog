import { NextResponse } from "next/server";
import { z } from "zod";

import prisma from "@/src/lib/prisma";
import {
  REPO_CATEGORY_GROUPS,
  getCategoryGroup,
  type RepoCategoryGroup,
} from "@/src/lib/repo-categories";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const repo = await prisma.githubRepo.findUnique({
    where: { id },
  });

  if (!repo) {
    return NextResponse.json(
      {
        error: "仓库不存在",
      },
      {
        status: 404,
      }
    );
  }

  return NextResponse.json(repo);
}

const updateRepoSchema = z.object({
  categoryGroup: z.enum(
    Object.keys(REPO_CATEGORY_GROUPS) as [RepoCategoryGroup, ...RepoCategoryGroup[]],
    { message: "无效的分类组" },
  ),
  category: z.string().min(1, "分类不能为空"),
  tags: z.array(z.string()).min(0),
});

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;

  const existing = await prisma.githubRepo.findUnique({ where: { id } });

  if (!existing) {
    return NextResponse.json({ error: "仓库不存在" }, { status: 404 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "请求体格式无效" }, { status: 400 });
  }

  const parsed = updateRepoSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "参数校验失败" },
      { status: 400 },
    );
  }

  const { categoryGroup, category, tags } = parsed.data;
  const expectedGroup = getCategoryGroup(category);

  if (categoryGroup !== expectedGroup) {
    return NextResponse.json(
      { error: `分类「${category}」不属于「${categoryGroup}」组` },
      { status: 400 },
    );
  }

  const updated = await prisma.githubRepo.update({
    where: { id },
    data: { categoryGroup, category, tags },
  });

  return NextResponse.json(updated);
}
