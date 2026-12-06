"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signOut, useSession } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Plus,
  LogOut,
  Briefcase,
  TrendingUp,
  Users,
  Eye,
  FileText,
  Pencil,
  Trash2,
  Newspaper,
  ShieldCheck,
  Save,
  CheckCircle2,
} from "lucide-react";
import { Icon } from "@/components/icon";
import { SectionHead } from "@/components/admin/lead-analytics";
import { LeadAnalytics } from "@/components/admin/lead-analytics";
import type { Job } from "@/lib/jobs/types";

interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  status: "published" | "draft";
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  
  const [jobs, setJobs] = useState<Job[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);

  const [jobStats, setJobStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    inactiveJobs: 0,
  });

  const [postStats, setPostStats] = useState({
    totalPosts: 0,
    publishedPosts: 0,
    draftPosts: 0,
  });



  // Redirect to signin if not authenticated
  useEffect(() => {
    if (!isPending && !session) {
      router.push("/portal/admin/signin");
    }
  }, [session, isPending, router]);

  // Fetch jobs & posts data for dashboard overview
  const fetchData = async () => {
    try {
      // Fetch Jobs
      const jobsRes = await fetch("/api/jobs", { credentials: "include" });
      if (jobsRes.ok) {
        const jobsData = await jobsRes.json();
        const jobList: Job[] = Array.isArray(jobsData) ? jobsData : jobsData.jobs || [];
        setJobs(jobList);
        setJobStats({
          totalJobs: jobList.length,
          activeJobs: jobList.filter((j) => j.status === "active").length,
          inactiveJobs: jobList.filter((j) => j.status === "inactive" || j.status === "draft").length,
        });
      }

      // Fetch Posts
      const postsRes = await fetch("/api/posts", { credentials: "include" });
      if (postsRes.ok) {
        const postList: Post[] = await postsRes.json();
        if (Array.isArray(postList)) {
          setPosts(postList);
          setPostStats({
            totalPosts: postList.length,
            publishedPosts: postList.filter((p) => p.status === "published").length,
            draftPosts: postList.filter((p) => p.status === "draft").length,
          });
        }
      }
    } catch (err) {
      console.error("Error loading dashboard data:", err);
    }
  };

  useEffect(() => {
    if (session) {
      fetchData();
    }
  }, [session]);

  const handleSignOut = async () => {
    setIsLoading(true);
    try {
      await signOut({
        fetchOptions: {
          onSuccess: () => {
            // Full page load: the signed-in state just changed (see the sign-in page).
            window.location.assign("/portal/admin/signin");
          },
        },
      });
    } catch (err) {
      console.error("Sign out error:", err);
      window.location.assign("/portal/admin/signin");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteJob = async (id: string) => {
    if (!confirm("Are you sure you want to delete this job posting?")) return;
    try {
      const res = await fetch(`/api/jobs/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete job");
      await fetchData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete job");
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!confirm("Are you sure you want to delete this news post?")) return;
    try {
      const res = await fetch(`/api/posts/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete post");
      await fetchData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete post");
    }
  };



  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <div className="text-center">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent mx-auto" />
          <p className="mt-3 text-sm text-muted-foreground font-display uppercase tracking-wider">
            Loading Dashboard…
          </p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-muted/30 pb-16">
      {/* Admin bar. This page renders inside the public site layout, whose header is already pinned
          at the top (68px + 1px border) and carries the logo. Pinning this bar to top-0 as well put
          the two on top of each other as soon as the page scrolled, so it sticks just below the
          public header instead, and leaves the logo to it rather than showing a second one. */}
      <header className="border-b border-border bg-background sticky top-[69px] z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold uppercase tracking-wider text-foreground">
                  FPSC Control Panel
                </span>
                <span className="inline-flex items-center gap-1 bg-primary/10 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-primary border border-primary/20">
                  <Icon icon={ShieldCheck} size={10} />
                  Admin
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Signed in as: <span className="font-medium text-foreground">{session.user.email}</span>
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            disabled={isLoading}
            className="gap-2 text-xs uppercase tracking-wider"
          >
            <Icon icon={LogOut} size={14} />
            <span>Sign Out</span>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-foreground pb-5">
          <div>
            <p className="font-display text-[0.7rem] uppercase tracking-[0.2em] text-primary">Control panel</p>
            <h1 className="mt-1 font-display text-4xl font-bold uppercase leading-none tracking-[0.03em] text-foreground">Overview</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric" })}
            {session.user.name ? <> · Welcome back, <span className="font-medium text-foreground">{session.user.name.split(" ")[0]}</span></> : null}
          </p>
        </div>

        <LeadAnalytics />

        {/* Overview Stats Cards */}
        <SectionHead n="02" title="Website content" />
        <div className="mb-10 grid gap-4 sm:grid-cols-3">
          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-display uppercase tracking-wider text-muted-foreground">
                Total Job Postings
              </CardTitle>
              <Icon icon={Briefcase} size={16} className="text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-display text-foreground">{jobStats.totalJobs}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {jobStats.activeJobs} active · {jobStats.inactiveJobs} inactive
              </p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-display uppercase tracking-wider text-muted-foreground">
                Active Openings
              </CardTitle>
              <Icon icon={TrendingUp} size={16} className="text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-display text-foreground">{jobStats.activeJobs}</div>
              <p className="text-xs text-muted-foreground mt-1">Accepting applications on careers page</p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-display uppercase tracking-wider text-muted-foreground">
                News & Articles
              </CardTitle>
              <Icon icon={Newspaper} size={16} className="text-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-display text-foreground">{postStats.totalPosts}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {postStats.publishedPosts} published · {postStats.draftPosts} drafts
              </p>
            </CardContent>
          </Card>
        </div>



        <SectionHead n="03" title="Work areas" />
        <div className="mb-10 grid gap-4 md:grid-cols-2">
          <Link href="/portal/admin/leads" className="group flex items-center justify-between gap-4 border border-primary bg-background p-5 transition-colors hover:bg-primary/5">
            <div>
              <p className="font-display text-[0.7rem] uppercase tracking-[0.16em] text-primary">Customer leads</p>
              <p className="mt-1 font-display text-2xl uppercase tracking-[0.04em] text-foreground">Leads and chats</p>
              <p className="mt-1 text-sm text-muted-foreground">Every request, quote, reminder and chat from the website.</p>
            </div>
            <span aria-hidden className="font-display text-2xl text-primary transition-transform group-hover:translate-x-1">→</span>
          </Link>
          <Link href="/portal/admin/team" className="group flex items-center justify-between gap-4 border border-border bg-background p-5 transition-colors hover:border-foreground/40">
            <div>
              <p className="font-display text-[0.7rem] uppercase tracking-[0.16em] text-muted-foreground">Team</p>
              <p className="mt-1 font-display text-2xl uppercase tracking-[0.04em] text-foreground">Staff accounts</p>
              <p className="mt-1 text-sm text-muted-foreground">Add coordinators, set their company and who is on call.</p>
            </div>
            <span aria-hidden className="font-display text-2xl text-muted-foreground transition-transform group-hover:translate-x-1">→</span>
          </Link>
        </div>

        <Link href="/portal/admin/settings" className="group mb-10 -mt-6 flex items-center justify-between gap-4 border border-border bg-background p-5 transition-colors hover:border-foreground/40">
          <div>
            <p className="font-display text-[0.7rem] uppercase tracking-[0.16em] text-muted-foreground">Website</p>
            <p className="mt-1 font-display text-2xl uppercase tracking-[0.04em] text-foreground">Site settings</p>
            <p className="mt-1 text-sm text-muted-foreground">Phones, hours, office addresses and service descriptions. Changes go live without a redeploy.</p>
          </div>
          <span aria-hidden className="font-display text-2xl text-muted-foreground transition-transform group-hover:translate-x-1">→</span>
        </Link>

        <SectionHead n="04" title="Publish and manage" />
        {/* Management Control Link Cards */}
        <div className="grid gap-6 mb-10 md:grid-cols-2">
          {/* Job Postings Control Card */}
          <Card className="flex flex-col border-border transition-all hover:-translate-y-1 hover:border-primary hover:shadow-lg">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary font-display text-xs uppercase tracking-wider">
                <Icon icon={Briefcase} size={16} />
                Careers Management
              </div>
              <CardTitle className="font-display text-2xl uppercase tracking-[0.04em]">
                Job Postings
              </CardTitle>
              <CardDescription>
                Manage all job openings for technical & operations roles.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-end space-y-4">
              <div className="flex gap-2">
                <Button asChild className="flex-1 font-display uppercase tracking-wider">
                  <Link href="/portal/admin/jobs">Manage All Jobs ({jobs.length})</Link>
                </Button>
                <Button asChild variant="outline" className="font-display uppercase tracking-wider">
                  <Link href="/portal/admin/jobs/new" className="gap-1.5">
                    <Icon icon={Plus} size={16} />
                    New Job Page
                  </Link>
                </Button>
              </div>
              <Button asChild variant="ghost" size="sm" className="w-full text-xs text-muted-foreground justify-between">
                <Link href="/careers" target="_blank">
                  <span>View Public Careers Page (/careers)</span>
                  <Icon icon={Eye} size={12} />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* News & Articles Control Card */}
          <Card className="flex flex-col border-border transition-all hover:-translate-y-1 hover:border-accent hover:shadow-lg">
            <CardHeader>
              <div className="flex items-center gap-2 text-accent font-display text-xs uppercase tracking-wider">
                <Icon icon={Newspaper} size={16} />
                Company News & Insights
              </div>
              <CardTitle className="font-display text-2xl uppercase tracking-[0.04em]">
                News Articles
              </CardTitle>
              <CardDescription>
                Publish compliance guidelines and Western Canada fire safety insights.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-end space-y-4">
              <div className="flex gap-2">
                <Button asChild className="flex-1 font-display uppercase tracking-wider">
                  <Link href="/portal/admin/posts">Manage All News ({posts.length})</Link>
                </Button>
                <Button asChild variant="outline" className="font-display uppercase tracking-wider">
                  <Link href="/portal/admin/posts/new" className="gap-1.5">
                    <Icon icon={Plus} size={16} />
                    New Post Page
                  </Link>
                </Button>
              </div>
              <Button asChild variant="ghost" size="sm" className="w-full text-xs text-muted-foreground justify-between">
                <Link href="/news" target="_blank">
                  <span>View Public News Page (/news)</span>
                  <Icon icon={Eye} size={12} />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent Job Postings Table */}
        <div className="mb-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold uppercase tracking-[0.04em] text-foreground">
              Recent Job Postings ({jobs.length})
            </h2>
            <Button asChild variant="outline" size="sm">
              <Link href="/portal/admin/jobs">View Full List</Link>
            </Button>
          </div>

          {jobs.length === 0 ? (
            <div className="border border-dashed border-border bg-card p-8 text-center">
              <Icon icon={Briefcase} size={28} className="mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">No job postings created yet.</p>
              <p className="text-xs text-muted-foreground mt-1">Use the form above to publish your first job position.</p>
            </div>
          ) : (
            <div className="overflow-hidden border border-border bg-card">
              <table className="w-full text-left text-sm">
                <thead className="bg-secondary text-secondary-foreground font-display text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-medium">Job Title</th>
                    <th className="hidden px-4 py-3 font-medium sm:table-cell">Location</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {jobs.slice(0, 5).map((job) => (
                    <tr key={job.id} className="hover:bg-muted/50">
                      <td className="px-4 py-3.5">
                        <p className="font-display font-semibold uppercase tracking-wider text-foreground">
                          {job.title}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{job.summary}</p>
                      </td>
                      <td className="hidden px-4 py-3.5 text-muted-foreground sm:table-cell">
                        {job.location}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-[0.65rem] font-display uppercase tracking-wider border ${
                            job.status === "active"
                              ? "border-green-500/30 bg-green-500/10 text-green-700"
                              : "border-border bg-muted text-muted-foreground"
                          }`}
                        >
                          {job.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button asChild size="sm" variant="ghost">
                            <Link href={`/portal/admin/jobs/${job.id}`}>
                              <Icon icon={Pencil} size={14} />
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteJob(job.id)}
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Icon icon={Trash2} size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent News Articles Table */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold uppercase tracking-[0.04em] text-foreground">
              Recent News Articles ({posts.length})
            </h2>
            <Button asChild variant="outline" size="sm">
              <Link href="/portal/admin/posts">View Full List</Link>
            </Button>
          </div>

          {posts.length === 0 ? (
            <div className="border border-dashed border-border bg-card p-8 text-center">
              <Icon icon={FileText} size={28} className="mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">No news articles published yet.</p>
              <p className="text-xs text-muted-foreground mt-1">Use the form above to publish your first article.</p>
            </div>
          ) : (
            <div className="overflow-hidden border border-border bg-card">
              <table className="w-full text-left text-sm">
                <thead className="bg-secondary text-secondary-foreground font-display text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-medium">Article Title</th>
                    <th className="hidden px-4 py-3 font-medium sm:table-cell">Slug</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {posts.slice(0, 5).map((post) => (
                    <tr key={post.id} className="hover:bg-muted/50">
                      <td className="px-4 py-3.5">
                        <p className="font-display font-semibold uppercase tracking-wider text-foreground">
                          {post.title}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{post.excerpt}</p>
                      </td>
                      <td className="hidden px-4 py-3.5 text-xs text-muted-foreground font-mono sm:table-cell">
                        /{post.slug}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-[0.65rem] font-display uppercase tracking-wider border ${
                            post.status === "published"
                              ? "border-primary/30 bg-primary/10 text-primary"
                              : "border-accent/30 bg-accent/10 text-accent"
                          }`}
                        >
                          {post.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button asChild size="sm" variant="ghost">
                            <Link href={`/portal/admin/posts/${post.id}`}>
                              <Icon icon={Pencil} size={14} />
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeletePost(post.id)}
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Icon icon={Trash2} size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
