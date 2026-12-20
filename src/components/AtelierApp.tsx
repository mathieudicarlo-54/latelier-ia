"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Compass,
  Info,
  LogIn,
  LogOut,
  Moon,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  getTotalCriteriaVotes,
  slugify,
  type AppUser,
  type CategoryId,
  type CommentItem,
  type Project,
  type ProjectStatus,
  type ReportItem,
  type SortMode,
  type VoteType,
} from "@/lib/types";
import {
  ADMIN_EMAIL,
  getSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase";
import { SEED_COMMENTS, SEED_PROJECTS, SEED_REPORTS } from "@/lib/seedData";
import {
  getOrCreateVoterId,
  loadVotedKeys,
  makeVoteKey,
  saveVotedKeys,
  voteTypeToField,
} from "@/lib/votes";
import AuroraCanvas from "./AuroraCanvas";
import ProjectCard from "./ProjectCard";
import ProjectModal from "./ProjectModal";
import AuthModal from "./AuthModal";
import SubmitForm, { type NewProjectPayload } from "./SubmitForm";
import AdminPanel from "./AdminPanel";

type ActiveTab = "explore" | "submit" | "admin";

const THEME_STORAGE_KEY = "atelier-ia-theme";

export default function AtelierApp() {
  const demoMode = !isSupabaseConfigured();

  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [activeTab, setActiveTab] = useState<ActiveTab>("explore");
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | "all">("all");
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDemoBanner, setShowDemoBanner] = useState(true);

  const [projects, setProjects] = useState<Project[]>(SEED_PROJECTS);
  const [comments, setComments] = useState<CommentItem[]>(SEED_COMMENTS);
  const [reports, setReports] = useState<ReportItem[]>(SEED_REPORTS);
  const [votedKeys, setVotedKeys] = useState<string[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [user, setUser] = useState<AppUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(!demoMode);

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    const initial: "dark" | "light" = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
    setVotedKeys(loadVotedKeys());
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
  };

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const mapUser = (
      u: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null
    ): AppUser | null => {
      if (!u || !u.email) return null;
      const email = u.email.toLowerCase();
      const metaName =
        typeof u.user_metadata?.display_name === "string"
          ? u.user_metadata.display_name
          : email.split("@")[0];
      return {
        id: u.id,
        email,
        name: metaName,
        isAdmin: Boolean(ADMIN_EMAIL && email === ADMIN_EMAIL),
      };
    };

    const fetchAll = async (isAdminUser: boolean) => {
      setLoadingData(true);
      try {
        const [{ data: projData }, { data: commData }] = await Promise.all([
          supabase
            .from("projects")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("comments")
            .select("*")
            .order("created_at", { ascending: false }),
        ]);

        if (projData && projData.length > 0) {
          setProjects(projData as Project[]);
        }
        if (commData) {
          setComments(commData as CommentItem[]);
        }
        if (isAdminUser) {
          const { data: repData } = await supabase
            .from("reports")
            .select("*")
            .order("created_at", { ascending: false });
          if (repData) setReports(repData as ReportItem[]);
        }
      } finally {
        setLoadingData(false);
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      const mapped = mapUser(data.user);
      setUser(mapped);
      fetchAll(Boolean(mapped?.isAdmin));
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const mapped = mapUser(session?.user ?? null);
      setUser(mapped);
      fetchAll(Boolean(mapped?.isAdmin));
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const commentsByProject = useMemo(() => {
    const map: Record<string, CommentItem[]> = {};
    for (const c of comments) {
      if (!map[c.project_id]) map[c.project_id] = [];
      map[c.project_id].push(c);
    }
    return map;
  }, [comments]);

  const approvedProjects = useMemo(
    () => projects.filter((p) => p.status === "approved"),
    [projects]
  );

  const weeklySelection = useMemo(
    () => approvedProjects.filter((p) => p.featured),
    [approvedProjects]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of CATEGORIES) counts[c.id] = 0;
    for (const p of approvedProjects) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [approvedProjects]);

  const visibleProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return approvedProjects
      .filter((p) =>
        selectedCategory === "all" ? true : p.category === selectedCategory
      )
      .filter((p) => {
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.pitch.toLowerCase().includes(q) ||
          p.creator_name.toLowerCase().includes(q) ||
          p.ai_tools.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortMode === "want_more") {
          return (b.want_more_count || 0) - (a.want_more_count || 0);
        }
        if (sortMode === "favorite") {
          return (b.votes_favorite || 0) - (a.votes_favorite || 0);
        }
        if (sortMode === "top_rated") {
          return getTotalCriteriaVotes(b) - getTotalCriteriaVotes(a);
        }
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
  }, [approvedProjects, selectedCategory, searchQuery, sortMode]);

  const pendingCount = useMemo(
    () => projects.filter((p) => p.status === "pending").length,
    [projects]
  );

  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === "open").length,
    [reports]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  // Multi-criteria + "Je veux voir la suite" vote handler
  const handleCastVote = async (projectId: string, voteType: VoteType) => {
    const key = makeVoteKey(projectId, voteType);
    const already = votedKeys.includes(key);
    const delta = already ? -1 : 1;
    const field = voteTypeToField(voteType);

    const nextKeys = already
      ? votedKeys.filter((k) => k !== key)
      : [...votedKeys, key];
    setVotedKeys(nextKeys);
    saveVotedKeys(nextKeys);

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, [field]: Math.max(0, (p[field] || 0) + delta) }
          : p
      )
    );

    const supabase = getSupabaseClient();
    if (supabase) {
      const voterId = getOrCreateVoterId();
      const { data } = await supabase.rpc("cast_project_vote", {
        p_project_id: projectId,
        p_voter_id: voterId,
        p_vote_type: voteType,
      });
      if (data && typeof data === "object") {
        const counts = data as Partial<Project>;
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? { ...p, ...counts } : p))
        );
      }
    }
  };

  // Guest comment handler
  const handleAddComment = async (
    projectId: string,
    authorName: string,
    content: string
  ) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("comments")
        .insert({
          project_id: projectId,
          author_name: authorName,
          content,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      if (data) {
        setComments((prev) => [data as CommentItem, ...prev]);
      }
      return;
    }

    const localComment: CommentItem = {
      id: `local-${Date.now()}`,
      project_id: projectId,
      author_name: authorName,
      content,
      created_at: new Date().toISOString(),
    };
    setComments((prev) => [localComment, ...prev]);
  };

  // Report handler
  const handleSubmitReport = async (
    projectId: string,
    reason: string,
    details: string
  ) => {
    const target = projects.find((p) => p.id === projectId);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("reports").insert({
        project_id: projectId,
        reason,
        details,
      });
      if (error) throw new Error(error.message);
      return;
    }

    const localReport: ReportItem = {
      id: `rep-${Date.now()}`,
      project_id: projectId,
      project_title: target?.title,
      reason,
      details,
      status: "open",
      created_at: new Date().toISOString(),
    };
    setReports((prev) => [localReport, ...prev]);
  };

  const handleResolveReport = async (reportId: string) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase
        .from("reports")
        .update({ status: "resolved" })
        .eq("id", reportId);
    }
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: "resolved" } : r))
    );
  };

  // Creator submission handler
  const handleSubmitProject = async (payload: NewProjectPayload) => {
    const supabase = getSupabaseClient();
    let coverUrl: string | null = null;
    let audioUrl: string | null = null;
    const baseSlug = slugify(payload.title);
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const creatorSlug = slugify(payload.creator_name);

    if (supabase && user) {
      const uploadToBucket = async (file: File, folder: string) => {
        const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
        const path = `${folder}/${user.id}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage
          .from("media")
          .upload(path, file, { upsert: false });
        if (error) throw new Error(`Erreur upload fichier : ${error.message}`);
        const { data } = supabase.storage.from("media").getPublicUrl(path);
        return data.publicUrl;
      };

      if (payload.coverFile) {
        coverUrl = await uploadToBucket(payload.coverFile, "covers");
      }
      if (payload.audioFile) {
        audioUrl = await uploadToBucket(payload.audioFile, "audio");
      }

      const { data, error } = await supabase
        .from("projects")
        .insert({
          slug: uniqueSlug,
          title: payload.title,
          category: payload.category,
          pitch: payload.pitch,
          description: payload.description,
          ai_tools: payload.ai_tools,
          creator_name: payload.creator_name,
          creator_slug: creatorSlug,
          creator_id: user.id,
          identity: payload.identity,
          cover_url: coverUrl,
          audio_url: audioUrl,
          project_url: payload.project_url || null,
          featured: false,
          status: "pending",
        })
        .select()
        .single();

      if (error) throw new Error(error.message);
      if (data) {
        setProjects((prev) => [data as Project, ...prev]);
      }
      return;
    }

    if (payload.coverFile) coverUrl = URL.createObjectURL(payload.coverFile);
    if (payload.audioFile) audioUrl = URL.createObjectURL(payload.audioFile);

    const newProject: Project = {
      id: `demo-${Date.now()}`,
      slug: uniqueSlug,
      title: payload.title,
      category: payload.category,
      pitch: payload.pitch,
      description: payload.description,
      ai_tools: payload.ai_tools,
      creator_name: payload.creator_name,
      creator_slug: creatorSlug,
      creator_id: user?.id || "demo-user",
      identity: payload.identity,
      cover_url: coverUrl,
      cover_variant: null,
      audio_url: audioUrl,
      project_url: payload.project_url || null,
      featured: false,
      status: "pending",
      votes_originality: 0,
      votes_execution: 0,
      votes_favorite: 0,
      votes_potential: 0,
      votes_technical: 0,
      want_more_count: 0,
      created_at: new Date().toISOString(),
    };
    setProjects((prev) => [newProject, ...prev]);
  };

  // Admin moderation handler
  const handleModerate = async (
    projectId: string,
    updates: { status?: ProjectStatus; featured?: boolean }
  ) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from("projects")
        .update(updates)
        .eq("id", projectId);
      if (error) throw new Error(error.message);
    }

    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, ...updates } : p))
    );
  };

  const handleSupabaseSignIn = async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw new Error(error.message);
  };

  const handleSupabaseSignUp = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<string | null> => {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (error) throw new Error(error.message);
    if (!data.session) {
      return "Compte créé ! Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.";
    }
    return null;
  };

  const handleDemoLogin = (asAdmin: boolean, name?: string) => {
    setUser({
      id: asAdmin ? "demo-admin" : "demo-creator",
      email: asAdmin ? "admin@latelieria.app" : "createur@latelieria.app",
      name: name || (asAdmin ? "STRALYKO (Admin)" : "STRALYKO"),
      isAdmin: asAdmin,
    });
    if (asAdmin) setActiveTab("admin");
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    if (activeTab === "admin") setActiveTab("explore");
  };

  const adminBadgeCount = pendingCount + openReportsCount;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-[#070914] dark:text-slate-100">
      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#070914]/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab("explore")}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-400 text-white shadow-md">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <span className="block font-display text-base font-bold leading-none tracking-tight text-slate-900 dark:text-white sm:text-lg">
                L&apos;Atelier IA
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
                latelieria.app
              </span>
            </div>
          </button>

          <nav className="flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setActiveTab("explore")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                activeTab === "explore"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-white/15 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>Explorer</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("submit")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                activeTab === "submit"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-white/15 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              <span>Proposer</span>
            </button>

            {user?.isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab("admin")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  activeTab === "admin"
                    ? "bg-violet-600 text-white shadow-sm"
                    : "text-violet-600 hover:bg-violet-500/10 dark:text-violet-300"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin</span>
                {adminBadgeCount > 0 && (
                  <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold leading-none text-slate-950">
                    {adminBadgeCount}
                  </span>
                )}
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Changer de thème clair ou sombre"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden max-w-[120px] truncate text-xs font-semibold text-slate-700 dark:text-slate-200 md:inline">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Se déconnecter"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sortir</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Compte</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Subtle Demo Mode Banner */}
      {demoMode && showDemoBanner && (
        <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-200">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <p className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0" />
              <span>
                <strong>Mode démo locale actif</strong> — Les évaluations,
                commentaires, signalements et la modération Admin fonctionnent
                en local. Connecte Supabase (voir{" "}
                <code>GUIDE-MISE-EN-LIGNE.md</code>) pour enregistrer en ligne.
              </span>
            </p>
            <button
              type="button"
              onClick={() => setShowDemoBanner(false)}
              aria-label="Fermer l'information"
              className="rounded-full p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Hero Banner */}
      {activeTab === "explore" && (
        <section className="relative overflow-hidden border-b border-slate-200/70 dark:border-white/10">
          <AuroraCanvas theme={theme} />

          <div className="relative mx-auto max-w-7xl px-4 py-14 text-center sm:px-6 sm:py-20">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-300/70 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Transparence 100 % IA assumée · 8 catégories créatives
            </div>

            <h1 className="mx-auto mt-5 max-w-4xl font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              L&apos;idée est humaine.{" "}
              <span className="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 bg-clip-text text-transparent">
                L&apos;IA lui donne vie.
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Découvre des jeux vidéo, livres, images, musiques, applications,
              vidéos, créations 3D et jeux de société conçus avec l&apos;IA — en
              toute transparence — et donne de vrais retours humains aux
              créateurs.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("submit")}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition duration-200 hover:scale-[1.02] hover:brightness-110 active:scale-[0.98]"
              >
                <PlusCircle className="h-4 w-4" />
                Proposer ma création
              </button>
              <a
                href="#galerie"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300/80 bg-white/80 px-6 py-3 text-sm font-semibold text-slate-800 backdrop-blur-md transition hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
              >
                Explorer la galerie ({approvedProjects.length})
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Main Content */}
      <main id="galerie" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        {activeTab === "explore" && (
          <>
            {/* Sélection de la semaine */}
            {selectedCategory === "all" &&
              !searchQuery.trim() &&
              weeklySelection.length > 0 && (
                <section className="mb-12">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/20 text-amber-500">
                        <Star className="h-4 w-4 fill-current" />
                      </span>
                      <div>
                        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                          Sélection de la semaine
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Les créations mises en avant pour inspirer la
                          communauté
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {weeklySelection.map((project) => (
                      <ProjectCard
                        key={`featured-${project.id}`}
                        project={project}
                        commentCount={(commentsByProject[project.id] || []).length}
                        votedKeys={votedKeys}
                        onCastVote={handleCastVote}
                        onSelect={(p) => setSelectedProjectId(p.id)}
                      />
                    ))}
                  </div>
                </section>
              )}

            {/* Filter & Search Bar */}
            <div className="mb-8 space-y-4">
              {/* 8 Category Pills with Counts */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                    selectedCategory === "all"
                      ? "bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-950"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                  }`}
                >
                  <span>Toutes</span>
                  <span className="opacity-70">{approvedProjects.length}</span>
                </button>
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  const count = categoryCounts[cat.id] || 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      style={
                        active
                          ? {
                              backgroundColor: cat.color,
                              borderColor: cat.color,
                            }
                          : undefined
                      }
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                        active
                          ? "text-white shadow-md"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                      }`}
                    >
                      {!active && (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                      )}
                      <span>{cat.label}</span>
                      <span className="text-[11px] opacity-70">{count}</span>
                    </button>
                  );
                })}
              </div>

              {/* Search + Sort */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher une création, un créateur, un outil..."
                    className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none dark:border-white/10 dark:bg-white/5 dark:text-white"
                  />
                </div>

                <div className="inline-flex flex-wrap rounded-full border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/5">
                  {(
                    [
                      { id: "recent", label: "Nouveautés" },
                      { id: "want_more", label: "Plus attendus" },
                      { id: "favorite", label: "Coups de cœur" },
                      { id: "top_rated", label: "Mieux notés" },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSortMode(s.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        sortMode === s.id
                          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                          : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Project Grid */}
            {loadingData ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-slate-200/60 dark:border-white/10 dark:bg-white/5"
                  />
                ))}
              </div>
            ) : visibleProjects.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 p-12 text-center dark:border-white/15">
                <p className="font-display text-lg font-bold text-slate-800 dark:text-white">
                  Aucune création dans cette catégorie pour le moment
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Sois le premier créateur à inaugurer cet espace !
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("submit")}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-500"
                >
                  <PlusCircle className="h-4 w-4" />
                  Proposer une création
                </button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visibleProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    commentCount={(commentsByProject[project.id] || []).length}
                    votedKeys={votedKeys}
                    onCastVote={handleCastVote}
                    onSelect={(p) => setSelectedProjectId(p.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === "submit" && (
          <SubmitForm
            user={user}
            onRequireAuth={() => setAuthModalOpen(true)}
            onSubmitProject={handleSubmitProject}
          />
        )}

        {activeTab === "admin" && user?.isAdmin && (
          <AdminPanel
            projects={projects}
            reports={reports}
            onModerate={handleModerate}
            onResolveReport={handleResolveReport}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200/70 py-8 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
        <div className="mx-auto max-w-7xl px-4">
          <p className="font-display text-sm font-semibold text-slate-700 dark:text-slate-200">
            L&apos;Atelier IA — L&apos;idée est humaine. L&apos;IA lui donne vie.
          </p>
          <p className="mt-1">
            latelieria.app · Vitrine 100 % transparente dédiée aux créateurs et
            aux vrais retours humains.
          </p>
        </div>
      </footer>

      {/* Project Detail Modal */}
      {selectedProject && (
        <ProjectModal
          project={selectedProject}
          comments={commentsByProject[selectedProject.id] || []}
          votedKeys={votedKeys}
          defaultAuthorName={user?.name || ""}
          onClose={() => setSelectedProjectId(null)}
          onCastVote={handleCastVote}
          onAddComment={handleAddComment}
          onSubmitReport={handleSubmitReport}
        />
      )}

      {/* Auth Modal */}
      {authModalOpen && (
        <AuthModal
          demoMode={demoMode}
          onClose={() => setAuthModalOpen(false)}
          onSupabaseSignIn={handleSupabaseSignIn}
          onSupabaseSignUp={handleSupabaseSignUp}
          onDemoLogin={handleDemoLogin}
        />
      )}
    </div>
  );
}
