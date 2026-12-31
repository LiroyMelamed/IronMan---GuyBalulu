"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_CONTENT_ITEMS } from "@/lib/content";
import { z } from "zod";

async function requireAuth() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
  return session;
}

const contentSchema = z.object({
  key: z.string().refine(key => DEFAULT_CONTENT_ITEMS.some(item => item.key === key)),
  value: z.string().trim().min(1),
});

export async function updateSiteContent(formData: FormData) {
  await requireAuth();

  const key = formData.get("key") as string;
  const value = formData.get("value") as string;

  const parsed = contentSchema.safeParse({ key, value });
  if (!parsed.success) {
    return { success: false, error: "Invalid input" };
  }

  await prisma.siteContent.update({
    where: { key: parsed.data.key },
    data: { value: parsed.data.value },
  });

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}

export async function updateAllContent(items: { key: string; value: string }[]) {
  await requireAuth();

  const parsed = z.array(contentSchema).min(1).max(DEFAULT_CONTENT_ITEMS.length).safeParse(items);
  if (!parsed.success || new Set(parsed.data.map(item => item.key)).size !== items.length) {
    return { success: false, error: "Invalid input" };
  }

  // Validate the whole selection before writing. A failed field must not leave a partial edit.
  await prisma.$transaction(parsed.data.map(({ key, value }) => {
    const { group, label } = DEFAULT_CONTENT_ITEMS.find(item => item.key === key)!;
    return prisma.siteContent.upsert({
      where: { key },
      update: { value },
      create: { key, value, group, label },
    });
  }));

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}

const materialSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  keyword: z.string().trim().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  longDescription: z.string().default(""),
  priceRange: z.string().optional().nullable(),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  icon: z.string().default("metal"),
  imageUrl: z.string().optional().nullable(),
  sortOrder: z.number().default(0),
  isActive: z.boolean().default(true),
});

export async function upsertMaterial(data: z.infer<typeof materialSchema>) {
  await requireAuth();

  const parsed = materialSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: "Invalid input" };
  }

  const { id, ...rest } = parsed.data;

  if (id) {
    const previous = await prisma.material.findUnique({ where: { id }, select: { slug: true } });
    await prisma.material.update({ where: { id }, data: rest });
    if (previous && previous.slug !== rest.slug) revalidatePath(`/materials/${previous.slug}`);
  } else {
    await prisma.material.create({ data: rest });
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/materials/${rest.slug}`);
  return { success: true };
}

export async function deleteMaterial(id: string) {
  await requireAuth();
  const existing = await prisma.material.findUnique({ where: { id }, select: { slug: true } });
  await prisma.material.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/admin");
  if (existing?.slug) revalidatePath(`/materials/${existing.slug}`);
  return { success: true };
}

const projectSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  category: z.string().trim().min(1),
  imageUrl: z.string().optional().nullable(),
  sortOrder: z.number().default(0),
  isActive: z.boolean().default(true),
});

export async function upsertProject(data: z.infer<typeof projectSchema>) {
  await requireAuth();

  const parsed = projectSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: "Invalid input" };
  }

  const { id, ...rest } = parsed.data;

  if (id) {
    await prisma.project.update({ where: { id }, data: rest });
  } else {
    await prisma.project.create({ data: rest });
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}

export async function deleteProject(id: string) {
  await requireAuth();
  await prisma.project.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}

const seoSchema = z.object({
  pageTitle: z.string().trim().min(1),
  metaDescription: z.string().trim().min(1),
  keywords: z.string().trim().min(1),
  ogTitle: z.string().trim().min(1),
  ogDescription: z.string().trim().min(1),
  canonicalUrl: z.string().trim().url().regex(/^https?:\/\//i),
  businessName: z.string().trim().min(1),
  businessPhone: z.string().trim().min(1),
  businessEmail: z.string().trim().email(),
  businessAddress: z.string().trim().min(1),
  businessCity: z.string().trim().min(1),
  businessRegion: z.string().trim().min(1),
  businessPostal: z.string().trim().min(1),
});

export async function updateSeoMetadata(data: z.infer<typeof seoSchema>) {
  await requireAuth();

  const parsed = seoSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: "Invalid input" };
  }

  const existing = await prisma.seoMetadata.findFirst();
  if (existing) {
    await prisma.seoMetadata.update({
      where: { id: existing.id },
      data: parsed.data,
    });
  } else {
    await prisma.seoMetadata.create({ data: parsed.data });
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}
