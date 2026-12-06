"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  StarIcon,
  GitForkIcon,
  CircleIcon,
  CalendarIcon,
  ClockIcon,
  CodeIcon,
  ScalesIcon,
  PencilSimpleIcon,
  CheckIcon,
  XIcon,
  PlusIcon,
  CaretDownIcon,
} from "@phosphor-icons/react";

import type { ApiErrorResponse, RepoDetail } from "@/types/repo";
import {
  CATEGORY_GROUPS_LIST,
  getCategoriesByGroup,
  type RepoCategoryGroup,
} from "@/src/lib/repo-categories";

import { CategoryBadge } from "./CategoryBadge";
import { TagList } from "./TagList";

type RepoDetailViewProps = {
  repoId: string;
};

function getErrorMessage(payload: ApiErrorResponse | null) {
  return payload?.error?.message ?? "仓库详情加载失败，请稍后重试。";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function EditDropdown({
  value,
  options,
  placeholder,
  onChange,
}: {
  value: string;
  options: string[];
  placeholder: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={[
          "flex items-center gap-2 rounded-xl border py-2.5 pl-3.5 pr-3 text-sm outline-none transition",
          open
            ? "border-accent/40 ring-1 ring-accent/20 bg-surface text-white"
            : "border-border bg-surface text-text-secondary hover:border-white/15 hover:text-white",
        ].join(" ")}
      >
        <span className="whitespace-nowrap">{value || placeholder}</span>
        <CaretDownIcon
          size={14}
          className={[
            "shrink-0 transition-transform duration-200",
            open && "rotate-180",
          ].join(" ")}
        />
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-1.5 w-44 origin-top animate-fade-in rounded-xl border border-border bg-zinc-900 py-1 shadow-xl shadow-black/30">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 px-3.5 py-2 text-sm transition-colors hover:bg-white/5"
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {value === opt && (
                  <CheckIcon size={14} weight="bold" className="text-accent" />
                )}
              </span>
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function RepoDetailView({ repoId }: RepoDetailViewProps) {
  const [repo, setRepo] = useState<RepoDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // Edit state
  const [editing, setEditing] = useState(false);
  const [editGroup, setEditGroup] = useState<RepoCategoryGroup>("其他");
  const [editCategory, setEditCategory] = useState("");
  const [editTags, setEditTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function startEditing() {
    if (!repo) return;
    setEditGroup(repo.categoryGroup as RepoCategoryGroup);
    setEditCategory(repo.category);
    setEditTags([...repo.tags]);
    setNewTag("");
    setSaveError(null);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setSaveError(null);
  }

  function addTag() {
    const tag = newTag.trim();
    if (tag && !editTags.includes(tag)) {
      setEditTags([...editTags, tag]);
    }
    setNewTag("");
  }

  function removeTag(tag: string) {
    setEditTags(editTags.filter((t) => t !== tag));
  }

  async function saveChanges() {
    if (!repo) return;
    setSaving(true);
    setSaveError(null);

    try {
      const response = await fetch(`/api/repos/${repoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryGroup: editGroup,
          category: editCategory,
          tags: editTags,
        }),
      });

      const payload = (await response.json()) as RepoDetail & { error?: string };

      if (!response.ok) {
        setSaveError(payload.error ?? "保存失败，请重试");
        return;
      }

      setRepo(payload);
      setEditing(false);
    } catch {
      setSaveError("网络异常，请重试");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadRepo() {
      setLoading(true);
      setError(null);
      setNotFound(false);

      try {
        const response = await fetch(`/api/repos/${repoId}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const payload = (await response.json()) as RepoDetail | ApiErrorResponse;

        if (response.status === 404) {
          setRepo(null);
          setNotFound(true);
          return;
        }

        if (!response.ok || !("id" in payload)) {
          setRepo(null);
          setError(getErrorMessage(payload as ApiErrorResponse));
          return;
        }

        setRepo(payload);
      } catch (fetchError) {
        if (fetchError instanceof DOMException && fetchError.name === "AbortError") {
          return;
        }

        setRepo(null);
        setError("网络异常，暂时无法获取仓库详情。");
      } finally {
        setLoading(false);
      }
    }

    void loadRepo();

    return () => controller.abort();
  }, [repoId]);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-10 w-56 animate-shimmer rounded-xl" />
        <div className="h-44 animate-shimmer rounded-2xl" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-shimmer rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="py-20 text-center">
        <p className="text-xl font-semibold text-white">仓库不存在</p>
        <p className="mt-2 text-sm text-text-secondary">
          当前 ID 没有对应的已分析仓库。
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/repos"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:opacity-90"
          >
            返回列表
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary transition hover:border-white/15 hover:text-white"
          >
            回到首页
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/20 bg-rose-500/8 p-5 text-sm text-rose-200">
        {error}
      </div>
    );
  }

  if (!repo) {
    return (
      <div className="space-y-5">
        <div className="h-10 w-56 animate-shimmer rounded-xl" />
        <div className="h-44 animate-shimmer rounded-2xl" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-shimmer rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const metrics = [
    { label: "主要语言", value: repo.language, icon: CodeIcon },
    {
      label: "Stars",
      value: repo.stars.toLocaleString("zh-CN"),
      icon: StarIcon,
    },
    {
      label: "Forks",
      value: repo.forks.toLocaleString("zh-CN"),
      icon: GitForkIcon,
    },
    {
      label: "Open Issues",
      value: repo.openIssues.toLocaleString("zh-CN"),
      icon: CircleIcon,
    },
    { label: "License", value: repo.license || "无", icon: ScalesIcon },
    {
      label: "最近分析",
      value: formatDate(repo.analyzedAt),
      icon: ClockIcon,
    },
    {
      label: "创建时间",
      value: formatDate(repo.createdAt),
      icon: CalendarIcon,
    },
    {
      label: "最近更新",
      value: formatDate(repo.updatedAt),
      icon: CalendarIcon,
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          {editing ? (
            <fieldset
              aria-label="仓库分类"
              disabled={saving}
              className="flex flex-wrap items-center gap-2 disabled:opacity-50"
            >
              <EditDropdown
                value={editGroup}
                options={CATEGORY_GROUPS_LIST}
                placeholder="选择分组"
                onChange={(v) => {
                  const g = v as RepoCategoryGroup;
                  setEditGroup(g);
                  const cats = getCategoriesByGroup(g);
                  if (!cats.includes(editCategory)) {
                    setEditCategory(cats[0] ?? "");
                  }
                }}
              />
              <EditDropdown
                value={editCategory}
                options={[...getCategoriesByGroup(editGroup)]}
                placeholder="选择分类"
                onChange={setEditCategory}
              />
            </fieldset>
          ) : (
            <div className="flex items-center gap-2">
              <CategoryBadge category={repo.category} categoryGroup={repo.categoryGroup} />
              <button
                onClick={startEditing}
                className="rounded-md p-1 text-text-tertiary transition hover:bg-surface hover:text-white"
                title="编辑分类和标签"
              >
                <PencilSimpleIcon size={16} />
              </button>
            </div>
          )}
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {repo.fullName}
          </h1>
          <p className="max-w-3xl text-base leading-7 text-text-secondary">
            {repo.description || "该仓库暂未提供描述。"}
          </p>
        </div>

        <div className="flex gap-2">
          <a
            href={repo.htmlUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:opacity-90"
          >
            打开 GitHub
            <ArrowUpRightIcon size={14} weight="bold" />
          </a>
          <Link
            href="/repos"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary transition hover:border-white/15 hover:text-white"
          >
            <ArrowLeftIcon size={14} />
            返回列表
          </Link>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <p className="text-sm font-medium text-text-tertiary">AI 总结</p>
        <p className="mt-3 text-base leading-8 text-white">{repo.summary}</p>

        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:gap-8">
          <div>
            <p className="text-sm font-medium text-text-tertiary">分析标签</p>
            <div className="mt-2">
              {editing ? (
                <fieldset
                  aria-label="分析标签"
                  disabled={saving}
                  className="space-y-2 disabled:opacity-50"
                >
                  <div className="flex flex-wrap gap-1.5">
                    {editTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-sm text-text-secondary"
                      >
                        #{tag}
                        <button
                          onClick={() => removeTag(tag)}
                          aria-label={`删除标签 ${tag}`}
                          className="ml-0.5 text-text-tertiary hover:text-rose-400"
                        >
                          <XIcon size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newTag}
                      aria-label="新标签"
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => {
                        // Safari may signal the final IME keystroke only with keyCode 229.
                        if (
                          e.key === "Enter" &&
                          !e.nativeEvent.isComposing &&
                          e.nativeEvent.keyCode !== 229
                        ) {
                          e.preventDefault();
                          addTag();
                        }
                      }}
                      placeholder="输入标签后回车"
                      className="w-40 rounded-lg border border-border bg-surface px-2.5 py-1 text-sm text-white placeholder:text-text-tertiary outline-none focus:border-accent"
                    />
                    <button
                      onClick={addTag}
                      aria-label="添加标签"
                      className="rounded-lg border border-border px-2 py-1 text-text-tertiary transition hover:border-accent hover:text-accent"
                    >
                      <PlusIcon size={14} />
                    </button>
                  </div>
                </fieldset>
              ) : (
                <TagList tags={repo.tags} />
              )}
            </div>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-text-tertiary">判断依据</p>
            <p className="mt-2 text-sm leading-7 text-text-secondary">
              {repo.analysisReason}
            </p>
          </div>
        </div>

        {editing && (
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={saveChanges}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:opacity-90 disabled:opacity-50"
            >
              <CheckIcon size={14} weight="bold" />
              {saving ? "保存中..." : "保存"}
            </button>
            <button
              onClick={cancelEditing}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary transition hover:border-white/15 hover:text-white disabled:opacity-50"
            >
              <XIcon size={14} />
              取消
            </button>
            {saveError && (
              <span className="text-sm text-rose-400">{saveError}</span>
            )}
          </div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-xl border border-border bg-surface p-4 transition hover:border-accent/15 hover:bg-surface-elevated"
          >
            <div className="flex items-center gap-2">
              <Icon size={16} weight="duotone" className="text-accent" />
              <p className="text-xs text-text-tertiary">{label}</p>
            </div>
            <p className="mt-2 text-lg font-semibold text-white">{value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm font-medium text-text-tertiary">Topics</p>
          <div className="mt-3">
            <TagList tags={repo.topics} emptyLabel="该仓库暂无 Topics。" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm font-medium text-text-tertiary">README 摘要</p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-text-secondary line-clamp-[12]">
            {repo.readmeText
              ? `${repo.readmeText.slice(0, 900)}${repo.readmeText.length > 900 ? "..." : ""}`
              : "该仓库未获取到 README 内容。"}
          </p>
        </div>
      </section>
    </div>
  );
}
