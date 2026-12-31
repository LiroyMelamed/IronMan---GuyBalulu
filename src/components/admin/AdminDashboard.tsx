"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ImageField } from "@/components/admin/ImageField";
import { mergeContentItems, type SiteContentItem } from "@/lib/content-values";
import {
  updateAllContent,
  updateSeoMetadata,
  upsertMaterial,
  deleteMaterial,
  upsertProject,
  deleteProject,
} from "@/actions/content-actions";

interface MaterialItem {
  id: string;
  title: string;
  description: string;
  keyword: string;
  slug: string;
  longDescription: string;
  priceRange?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  icon: string;
  imageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}

interface ProjectItem {
  id: string;
  title: string;
  description: string;
  category: string;
  imageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}

interface SeoData {
  pageTitle: string;
  metaDescription: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
  canonicalUrl: string;
  businessName: string;
  businessPhone: string;
  businessEmail: string;
  businessAddress: string;
  businessCity: string;
  businessRegion: string;
  businessPostal: string;
}

interface AdminDashboardProps {
  contentItems: SiteContentItem[];
  materials: MaterialItem[];
  projects: ProjectItem[];
  seo: SeoData;
}

const GROUP_LABELS: Record<string, string> = {
  hero: "Hero",
  media: "מדיה",
  materials: "מתכות",
  services: "שירותים",
  projects: "פרויקטים",
  contact: "יצירת קשר",
  contacts: "טלפונים ומנהלים",
  footer: "פוטר",
  nav: "ניווט",
};

const MEDIA_KEYS = new Set(["hero_image", "logo_image"]);

export function AdminDashboard({
  contentItems,
  materials: initialMaterials,
  projects: initialProjects,
  seo: initialSeo,
}: AdminDashboardProps) {
  const [content, setContent] = useState(() => mergeContentItems(contentItems));
  const [materials, setMaterials] = useState(initialMaterials);
  const [projects, setProjects] = useState(initialProjects);
  const [seo, setSeo] = useState(initialSeo);
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);
  const [isSaving, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [uploads, setUploads] = useState(0);
  const isPending = isSaving || uploads > 0;
  const trackUpload = (started: boolean) => setUploads(count => count + (started ? 1 : -1));

  const showMessage = (text: string, failed = false) => {
    const notice = { text, failed };
    setMessage(notice);
    setTimeout(() => setMessage(current => current === notice ? null : current), failed ? 6500 : 3000);
  };

  const save = async (
    action: () => Promise<{ success: boolean }>,
    success: string,
    invalid: string,
    onSuccess?: () => void,
  ) => {
    setMessage(null);
    try {
      const result = await action();
      if (result.success !== true) {
        showMessage(invalid, true);
        return;
      }
      onSuccess?.();
      showMessage(success);
    } catch {
      showMessage("לא התקבל אישור שמירה. בדקו את החיבור וטענו את הנתונים מחדש לפני ניסיון נוסף.", true);
    }
  };

  const updateContentKey = (key: string, value: string) => {
    setContent((prev) => prev.map((c) => (c.key === key ? { ...c, value } : c)));
  };

  const handleSaveContent = (media: boolean) => {
    const fields = content.filter(item => MEDIA_KEYS.has(item.key) === media);
    const missing = fields.find(item => !item.value.trim());
    if (missing) {
      showMessage(`יש למלא את השדה ״${missing.label}״ לפני השמירה.`, true);
      return;
    }
    startTransition(async () => {
      await save(
        () => updateAllContent(fields.map((c) => ({ key: c.key, value: c.value }))),
        media ? "המדיה נשמרה בהצלחה" : "התוכן נשמר בהצלחה",
        "התוכן לא נשמר. בדקו את השדות ונסו שוב.",
      );
    });
  };

  const handleSaveSeo = () => {
    startTransition(async () => {
      await save(
        () => updateSeoMetadata(seo),
        "נתוני SEO נשמרו בהצלחה",
        "נתוני SEO לא נשמרו. בדקו את שדות החובה, כתובת האתר וכתובת הדוא״ל.",
      );
    });
  };

  const groupedContent = content
    .filter((item) => !MEDIA_KEYS.has(item.key))
    .reduce<Record<string, SiteContentItem[]>>((acc, item) => {
      if (!acc[item.group]) acc[item.group] = [];
      acc[item.group].push(item);
      return acc;
    }, {});

  const mediaItems = content.filter((item) => MEDIA_KEYS.has(item.key));

  return (
    <fieldset disabled={isSaving} className="min-w-0 space-y-6">
      {message && (
        <div
          className={message.failed
            ? "fixed top-4 left-1/2 -translate-x-1/2 z-50 w-max max-w-[94vw] rounded-md bg-red-50 text-red-900 text-sm border border-red-300 px-4 py-3"
            : "fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-md bg-green-900 text-white text-sm"}
          role={message.failed ? "alert" : "status"}
        >
          {message.text}
        </div>
      )}

      <Tabs defaultValue="content" dir="rtl" onValueChange={() => { setMessage(null); setDeleting(null); }}>
        <TabsList className="grid h-auto w-full grid-cols-2 md:grid-cols-5 [&>button]:px-2 [&>button]:min-h-11">
          <TabsTrigger value="content">תוכן</TabsTrigger>
          <TabsTrigger value="media">מדיה</TabsTrigger>
          <TabsTrigger value="materials">מתכות</TabsTrigger>
          <TabsTrigger value="projects">פרויקטים</TabsTrigger>
          <TabsTrigger value="seo" className="col-span-2 md:col-span-1">SEO</TabsTrigger>
        </TabsList>

        <TabsContent value="content">
          <Card>
            <CardHeader>
              <CardTitle>עריכת תוכן האתר</CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
              {Object.entries(groupedContent).map(([group, items]) => (
                <div key={group} className="space-y-4">
                  <h3 className="text-lg font-semibold text-terex-charcoal border-b border-terex-gray pb-2">
                    {GROUP_LABELS[group] ?? group}
                  </h3>
                  {items.map((item) => (
                    <div key={item.key} className="space-y-2">
                      <Label htmlFor={item.key}>{item.label}</Label>
                      {/_(subtitle|description|text)$/.test(item.key) ? (
                        <Textarea
                          id={item.key}
                          value={item.value}
                          onChange={(e) => updateContentKey(item.key, e.target.value)}
                          rows={3}
                        />
                      ) : (
                        <Input
                          id={item.key}
                          value={item.value}
                          onChange={(e) => updateContentKey(item.key, e.target.value)}
                          dir={
                            item.key.includes("phone") || item.key.includes("whatsapp")
                              ? "ltr"
                              : undefined
                          }
                          className={
                            item.key.includes("phone") || item.key.includes("whatsapp")
                              ? "text-left"
                              : undefined
                          }
                        />
                      )}
                    </div>
                  ))}
                </div>
              ))}
              <Button onClick={() => handleSaveContent(false)} variant="solid" disabled={isPending}>
                {uploads ? "מעלה תמונה…" : isSaving ? "שומר..." : "שמור תוכן"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="media">
          <Card>
            <CardHeader>
              <CardTitle>תמונות ולוגו</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {mediaItems.map((item) => (
                <ImageField
                  onUploadChange={trackUpload}
                  disabled={isSaving}
                  key={item.key}
                  id={item.key}
                  label={item.label}
                  value={item.value}
                  onChange={(url) => updateContentKey(item.key, url)}
                />
              ))}
              <Button onClick={() => handleSaveContent(true)} variant="solid" disabled={isPending}>
                {uploads ? "מעלה תמונה…" : isSaving ? "שומר..." : "שמור מדיה"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="materials">
          <Card>
            <CardHeader>
              <CardTitle>ניהול מתכות</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {!materials.length && <p>אין מתכות ברשימה.</p>}
              {materials.map((material, index) => (
                <div key={material.id} className="p-4 border border-terex-gray space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor={`material-${material.id}-title`}>כותרת</Label>
                      <Input
                        id={`material-${material.id}-title`}
                        value={material.title}
                        onChange={(e) =>
                          setMaterials((prev) =>
                            prev.map((m, i) => (i === index ? { ...m, title: e.target.value } : m))
                          )
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`material-${material.id}-keyword`}>מילת מפתח</Label>
                      <Input
                        id={`material-${material.id}-keyword`}
                        value={material.keyword}
                        onChange={(e) =>
                          setMaterials((prev) =>
                            prev.map((m, i) =>
                              i === index ? { ...m, keyword: e.target.value } : m
                            )
                          )
                        }
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor={`material-${material.id}-slug`}>מזהה כתובת (Slug)</Label>
                      <Input
                        id={`material-${material.id}-slug`}
                        dir="ltr"
                        value={material.slug}
                        onChange={(e) =>
                          setMaterials((prev) =>
                            prev.map((m, i) =>
                              i === index ? { ...m, slug: e.target.value.toLowerCase() } : m
                            )
                          )
                        }
                        placeholder="copper"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`material-${material.id}-priceRange`}>טווח מחיר</Label>
                      <Input
                        id={`material-${material.id}-priceRange`}
                        value={material.priceRange ?? ""}
                        onChange={(e) =>
                          setMaterials((prev) =>
                            prev.map((m, i) =>
                              i === index ? { ...m, priceRange: e.target.value } : m
                            )
                          )
                        }
                        placeholder="25–32 ₪ לק״ג"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`material-${material.id}-description`}>תיאור קצר (כרטיס)</Label>
                    <Textarea
                      id={`material-${material.id}-description`}
                      value={material.description}
                      onChange={(e) =>
                        setMaterials((prev) =>
                          prev.map((m, i) =>
                            i === index ? { ...m, description: e.target.value } : m
                          )
                        )
                      }
                      rows={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`material-${material.id}-longDescription`}>תוכן SEO (דף ייעודי)</Label>
                    <Textarea
                      id={`material-${material.id}-longDescription`}
                      value={material.longDescription}
                      onChange={(e) =>
                        setMaterials((prev) =>
                          prev.map((m, i) =>
                            i === index ? { ...m, longDescription: e.target.value } : m
                          )
                        )
                      }
                      rows={8}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor={`material-${material.id}-seoTitle`}>כותרת SEO</Label>
                      <Input
                        id={`material-${material.id}-seoTitle`}
                        value={material.seoTitle ?? ""}
                        onChange={(e) =>
                          setMaterials((prev) =>
                            prev.map((m, i) =>
                              i === index ? { ...m, seoTitle: e.target.value } : m
                            )
                          )
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`material-${material.id}-seoDescription`}>תיאור SEO</Label>
                      <Textarea
                        id={`material-${material.id}-seoDescription`}
                        value={material.seoDescription ?? ""}
                        onChange={(e) =>
                          setMaterials((prev) =>
                            prev.map((m, i) =>
                              i === index ? { ...m, seoDescription: e.target.value } : m
                            )
                          )
                        }
                        rows={2}
                      />
                    </div>
                  </div>
                  <ImageField
                    onUploadChange={trackUpload}
                    disabled={isSaving}
                    id={`material-${material.id}`}
                    label="תמונה"
                    value={material.imageUrl ?? ""}
                    onChange={(url) =>
                      setMaterials((prev) =>
                        prev.map((m, i) => (i === index ? { ...m, imageUrl: url } : m))
                      )
                    }
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="solid"
                      disabled={isPending || deleting === `material:${material.id}`}
                      onClick={() =>
                        startTransition(async () => {
                          await save(
                            () => upsertMaterial(material),
                            "המתכת נשמרה",
                            "המתכת לא נשמרה. בדקו את הכותרת, התיאור, מילת המפתח ומזהה הכתובת.",
                          );
                        })
                      }
                    >
                      שמור
                    </Button>
                    {deleting === `material:${material.id}` ? (
                      <div role="group" aria-label="אישור מחיקה" className="basis-full space-y-2 break-words">
                        <p role="alert">למחוק את המתכת ״{material.title}״? לא ניתן לבטל את המחיקה.</p>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" disabled={isPending} onClick={() => setDeleting(null)}>
                            ביטול
                          </Button>
                          <Button
                            size="sm"
                            disabled={isPending}
                            className="bg-red-800 border-red-800 hover:bg-red-900"
                            onClick={() => {
                              setDeleting(null);
                              startTransition(async () => {
                                await save(
                                  () => deleteMaterial(material.id),
                                  "המתכת נמחקה",
                                  "המחיקה לא אושרה. טענו את הנתונים מחדש.",
                                  () => setMaterials(prev => prev.filter(item => item.id !== material.id)),
                                );
                              });
                            }}
                          >
                            אישור מחיקה
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => { setMessage(null); setDeleting(`material:${material.id}`); }}
                      >
                        מחק
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="projects">
          <Card>
            <CardHeader>
              <CardTitle>ניהול פרויקטים</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {!projects.length && <p>אין פרויקטים ברשימה.</p>}
              {projects.map((project, index) => (
                <div key={project.id} className="p-4 border border-terex-gray space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor={`project-${project.id}-title`}>כותרת</Label>
                      <Input
                        id={`project-${project.id}-title`}
                        value={project.title}
                        onChange={(e) =>
                          setProjects((prev) =>
                            prev.map((p, i) => (i === index ? { ...p, title: e.target.value } : p))
                          )
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`project-${project.id}-category`}>קטגוריה</Label>
                      <Input
                        id={`project-${project.id}-category`}
                        value={project.category}
                        onChange={(e) =>
                          setProjects((prev) =>
                            prev.map((p, i) =>
                              i === index ? { ...p, category: e.target.value } : p
                            )
                          )
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`project-${project.id}-description`}>תיאור</Label>
                    <Textarea
                      id={`project-${project.id}-description`}
                      value={project.description}
                      onChange={(e) =>
                        setProjects((prev) =>
                          prev.map((p, i) =>
                            i === index ? { ...p, description: e.target.value } : p
                          )
                        )
                      }
                      rows={2}
                    />
                  </div>
                  <ImageField
                    onUploadChange={trackUpload}
                    disabled={isSaving}
                    id={`project-${project.id}`}
                    label="תמונה"
                    value={project.imageUrl ?? ""}
                    onChange={(url) =>
                      setProjects((prev) =>
                        prev.map((p, i) => (i === index ? { ...p, imageUrl: url } : p))
                      )
                    }
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="solid"
                      disabled={isPending || deleting === `project:${project.id}`}
                      onClick={() =>
                        startTransition(async () => {
                          await save(
                            () => upsertProject(project),
                            "הפרויקט נשמר",
                            "הפרויקט לא נשמר. בדקו את הכותרת, הקטגוריה והתיאור.",
                          );
                        })
                      }
                    >
                      שמור
                    </Button>
                    {deleting === `project:${project.id}` ? (
                      <div role="group" aria-label="אישור מחיקה" className="basis-full space-y-2 break-words">
                        <p role="alert">למחוק את הפרויקט ״{project.title}״? לא ניתן לבטל את המחיקה.</p>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" disabled={isPending} onClick={() => setDeleting(null)}>
                            ביטול
                          </Button>
                          <Button
                            size="sm"
                            disabled={isPending}
                            className="bg-red-800 border-red-800 hover:bg-red-900"
                            onClick={() => {
                              setDeleting(null);
                              startTransition(async () => {
                                await save(
                                  () => deleteProject(project.id),
                                  "הפרויקט נמחק",
                                  "המחיקה לא אושרה. טענו את הנתונים מחדש.",
                                  () => setProjects(prev => prev.filter(item => item.id !== project.id)),
                                );
                              });
                            }}
                          >
                            אישור מחיקה
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => { setMessage(null); setDeleting(`project:${project.id}`); }}
                      >
                        מחק
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="seo">
          <Card>
            <CardHeader>
              <CardTitle>ניהול SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(
                [
                  ["pageTitle", "כותרת דף"],
                  ["metaDescription", "תיאור מטא"],
                  ["keywords", "מילות מפתח"],
                  ["ogTitle", "כותרת OG"],
                  ["ogDescription", "תיאור OG"],
                  ["canonicalUrl", "URL קנוני"],
                  ["businessName", "שם העסק"],
                  ["businessPhone", "טלפון"],
                  ["businessEmail", "אימייל"],
                  ["businessAddress", "כתובת"],
                  ["businessCity", "עיר"],
                  ["businessRegion", "אזור"],
                  ["businessPostal", "מיקוד"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={`seo-${key}`}>{label}</Label>
                  {key === "metaDescription" || key === "ogDescription" || key === "keywords" ? (
                    <Textarea
                      id={`seo-${key}`}
                      value={seo[key]}
                      onChange={(e) => setSeo((prev) => ({ ...prev, [key]: e.target.value }))}
                      rows={2}
                    />
                  ) : (
                    <Input
                      id={`seo-${key}`}
                      value={seo[key]}
                      onChange={(e) => setSeo((prev) => ({ ...prev, [key]: e.target.value }))}
                      dir={
                        key.includes("Url") || key.includes("Phone") || key.includes("Email")
                          ? "ltr"
                          : undefined
                      }
                      className={
                        key.includes("Url") || key.includes("Phone") || key.includes("Email")
                          ? "text-left"
                          : undefined
                      }
                    />
                  )}
                </div>
              ))}
              <Button onClick={handleSaveSeo} variant="solid" disabled={isPending}>
                {uploads ? "מעלה תמונה…" : isSaving ? "שומר..." : "שמור SEO"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </fieldset>
  );
}
