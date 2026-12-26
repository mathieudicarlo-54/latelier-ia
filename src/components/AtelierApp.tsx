"use client";

import Link from "next/link";

import { useEffect, useMemo, useState, useRef } from "react";
import {
  Compass,
  Info,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trophy,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  getTotalCriteriaVotes,
  getTotalScore,
  compareRanking,
  slugify,
  type AppUser,
  type AdminProfile,
  type CategoryId,
  type CommentItem,
  type Project,
  type ProjectStatus,
  type PrivacyRequestItem,
  type StorageCleanupItem,
  type ReportItem,
  type SortMode,
  type VoteType,
} from "@/lib/types";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { SEED_COMMENTS, SEED_PROJECTS, SEED_REPORTS } from "@/lib/seedData";
import { isVoteConfirmed,
  applyVoteResult,
  toggleKey,
  type VoteToggleResult, loadVotedKeys, makeVoteKey, saveVotedKeys, VOTE_ERROR_MESSAGE } from "@/lib/votes";
import AuroraCanvas from "./AuroraCanvas";
import ProjectCard from "./ProjectCard";
import ProjectModal from "./ProjectModal";
import EditProjectModal from "./EditProjectModal";
import AuthModal from "./AuthModal";
import { Photo, usePhoto } from "./ProfilePhoto";
import AccountModal from "./AccountModal";
import SubmitForm, { type NewProjectPayload } from "./SubmitForm";
import AdminPanel from "./AdminPanel";

type ActiveTab = "explore" | "submit" | "admin";

const THEME_STORAGE_KEY = "atelier-ia-theme";

const BANNED_MESSAGE = "Ton compte a été bloqué par la modération.";
const GALLERY_PAGE_SIZE = 12;
const COMMENTS_PAGE_SIZE = 10;

function sanitizeOrFilter(raw: string): string {
  return raw.replace(/[,()*%\\]/g, " ").trim().replace(/\s+/g, " ");
}

function isMissingTotalVotesColumn(err: { message?: string; code?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === "42703" ||
    (err.message || "").toLowerCase().includes("total_votes")
  );
}

export default function AtelierApp() {
  const demoMode = !isSupabaseConfigured();

  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [activeTab, setActiveTab] = useState<ActiveTab>("explore");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | "all">("all");
  const [sortMode, setSortMode] = useState<SortMode>("ranking");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDemoBanner, setShowDemoBanner] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Jamais de retour automatique sur SEED_PROJECTS quand Supabase est configuré !
  const [projects, setProjects] = useState<Project[]>(
    demoMode ? SEED_PROJECTS : []
  );
  const [comments, setComments] = useState<CommentItem[]>(
    demoMode ? SEED_COMMENTS : []
  );
  const [reports, setReports] = useState<ReportItem[]>(
    demoMode ? SEED_REPORTS : []
  );
  const [votedKeys, setVotedKeys] = useState<string[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  const [user, setUser] = useState<AppUser | null>(null);
  const [adminProfiles, setAdminProfiles] = useState<AdminProfile[]>([]);
  const [showConfirmedBanner, setShowConfirmedBanner] = useState(false);
  const photo = usePhoto(user?.id);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [showDeletedBanner, setShowDeletedBanner] = useState(false);
  const [deletedBannerNote, setDeletedBannerNote] = useState<string | null>(null);
  const [privacyRequests, setPrivacyRequests] = useState<PrivacyRequestItem[]>([]);
  const [storageCleanupQueue, setStorageCleanupQueue] = useState<StorageCleanupItem[]>([]);

  const [recoveryUserId, setRecoveryUserId] = useState<string | null>(null);
  const [linkError, setLinkError] = useState(false);
  useEffect(() => {
    if (!showConfirmedBanner) return;
    const timer = window.setTimeout(() => setShowConfirmedBanner(false), 8000);
    return () => window.clearTimeout(timer);
  }, [showConfirmedBanner]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(!demoMode);
  const [loadingMoreGallery, setLoadingMoreGallery] = useState(false);
  const [galleryProjects, setGalleryProjects] = useState<Project[]>([]);
  const [galleryTotal, setGalleryTotal] = useState<number>(0);
  const [founders, setFounders] = useState<string[]>([]);
  const [debutIds, setDebutIds] = useState<string[]>([]);
  const [launchLeft, setLaunchLeft] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("songevia:outline") && !location.hash.includes("recovery")) setActiveTab("submit");
    } catch {}
  }, []);
  const [weeklyProjects, setWeeklyProjects] = useState<Project[]>([]);
  const [adminProjects, setAdminProjects] = useState<Project[]>([]);
  const [serverCategoryCounts, setServerCategoryCounts] = useState<Record<string, number>>({});
  const [topRankMap, setTopRankMap] = useState<Record<string, number>>({});
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [commentsHasMore, setCommentsHasMore] = useState<Record<string, boolean>>({});
  const [galleryLimit, setGalleryLimit] = useState(GALLERY_PAGE_SIZE);
  const totalVotesAvailableRef = useRef(true);
  const galleryRequestIdRef = useRef(0);

  const patchProjectInLists = (projectId: string, updater: (p: Project) => Project) => {
    setProjects((prev) => prev.map((p) => (p.id === projectId ? updater(p) : p)));
    setGalleryProjects((prev) => prev.map((p) => (p.id === projectId ? updater(p) : p)));
    setWeeklyProjects((prev) => prev.map((p) => (p.id === projectId ? updater(p) : p)));
    setAdminProjects((prev) => prev.map((p) => (p.id === projectId ? updater(p) : p)));
  };

  const removeProjectFromLists = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (!demoMode) {
      void fetchGalleryMetadata();
      void fetchTopRankedIds();
    }
    setGalleryProjects((prev) => prev.filter((p) => p.id !== projectId));
    setWeeklyProjects((prev) => prev.filter((p) => p.id !== projectId));
    setAdminProjects((prev) => prev.filter((p) => p.id !== projectId));
  };

  const fetchCommentCountsForIds = async (projectIds: string[]) => {
    const supabase = getSupabaseClient();
    if (!supabase || projectIds.length === 0) return;
    const { data: countRows } = await supabase
      .from("comments")
      .select("project_id")
      .in("project_id", projectIds)
      .limit(5000);
    const next: Record<string, number> = {};
    for (const id of projectIds) next[id] = 0;
    for (const row of (countRows as { project_id: string }[]) || []) {
      next[row.project_id] = (next[row.project_id] || 0) + 1;
    }
    setCommentCounts((prev) => ({ ...prev, ...next }));
  };

  const fetchTopRankedIds = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const run = async (useTotalVotes: boolean) =>
      supabase
        .from("projects")
        .select(
          "id, votes_originality, votes_execution, votes_favorite, votes_potential, votes_technical, want_more_count"
        )
        .eq("status", "approved")
        .order(useTotalVotes ? "total_votes" : "want_more_count", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(3);

    let res = await run(totalVotesAvailableRef.current);
    if (res.error && totalVotesAvailableRef.current && isMissingTotalVotesColumn(res.error)) {
      totalVotesAvailableRef.current = false;
      res = await run(false);
    }
    const rows = (res.data as Project[]) || [];
    const next: Record<string, number> = {};
    rows.forEach((row, idx) => {
      if (getTotalScore(row) > 0) next[row.id] = idx + 1;
    });
    setTopRankMap(next);
  };

  useEffect(() => {
    if (demoMode || activeTab !== "explore") return;
    const refresh = () => {
      if (!document.hidden) void fetchGalleryMetadata();
    };
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 120000);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(timer);
    };
  }, [demoMode, activeTab]);

  const fetchGalleryMetadata = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const [highlights, weeklyRes, ...catCountResults] = await Promise.all([
      supabase.rpc("creator_highlights"),
      supabase
        .from("projects")
        .select("*")
        .eq("status", "approved")
        .eq("featured", true)
        .order("created_at", { ascending: false })
        .limit(6),
      ...CATEGORIES.map((c) =>
        supabase
          .from("projects")
          .select("id", { count: "exact", head: true })
          .eq("status", "approved")
          .eq("category", c.id)
      ),
    ]);
    const launch: string[] = highlights.data?.launch_ids ?? [];
    const ids = Array.from(new Set<string>([...launch, ...(highlights.data?.debut_ids ?? [])]));
    setLaunchLeft(highlights.data?.launch_left ?? null);
    setFounders(highlights.data?.founders ?? []);
    setRemaining(highlights.data?.remaining ?? 0);
    setDebutIds(ids);
    const picks = (weeklyRes.data as Project[]) || [];
    const missing = ids.filter(id => !picks.some(p => p.id === id));
    const extra = missing.length ? await supabase.from("projects").select("*")
      .eq("status","approved").in("id", missing) : null;
    const pool = [...picks, ...(extra?.data || [])] as Project[];
    const first = ids.map(id => pool.find(p => p.id === id)).filter((p): p is Project => !!p);
    const weekly = [...first,...picks.filter(p => !ids.includes(p.id))].slice(0, Math.max(6, first.length));
    setWeeklyProjects(weekly);
    if (weekly.length > 0) {
      void fetchCommentCountsForIds(weekly.map((p) => p.id));
    }
    const counts: Record<string, number> = {};
    CATEGORIES.forEach((c, idx) => {
      counts[c.id] = catCountResults[idx]?.count ?? 0;
    });
    setServerCategoryCounts(counts);
  };

  const fetchGalleryPage = async (
    offset: number,
    opts?: { category?: CategoryId | "all"; search?: string; sort?: SortMode }
  ) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const reqId = ++galleryRequestIdRef.current;
    const cat = opts?.category ?? selectedCategory;
    const q = sanitizeOrFilter(opts?.search ?? searchQuery);
    const sort = opts?.sort ?? sortMode;

    if (offset === 0) setLoadingData(true);
    else setLoadingMoreGallery(true);

    const runQuery = async (useTotalVotes: boolean) => {
      let query = supabase
        .from("projects")
        .select("*", { count: "exact" })
        .eq("status", "approved");

      if (cat !== "all") {
        query = query.eq("category", cat);
      }
      if (q) {
        query = query.or(
          `title.ilike.%${q}%,pitch.ilike.%${q}%,creator_name.ilike.%${q}%`
        );
      }

      if (sort === "ranking" || sort === "top_rated") {
        query = query
          .order(useTotalVotes ? "total_votes" : "want_more_count", {
            ascending: false,
          })
          .order("created_at", { ascending: false });
      } else if (sort === "want_more") {
        query = query
          .order("want_more_count", { ascending: false })
          .order("created_at", { ascending: false });
      } else if (sort === "favorite") {
        query = query
          .order("votes_favorite", { ascending: false })
          .order("created_at", { ascending: false });
      } else {
        query = query.order("created_at", { ascending: false });
      }

      return query.range(offset, offset + GALLERY_PAGE_SIZE - 1);
    };

    try {
      let res = await runQuery(totalVotesAvailableRef.current);
      if (
        res.error &&
        totalVotesAvailableRef.current &&
        isMissingTotalVotesColumn(res.error)
      ) {
        totalVotesAvailableRef.current = false;
        res = await runQuery(false);
      }
      if (reqId !== galleryRequestIdRef.current) return;

      const rows = (res.data as Project[]) || [];
      if (offset === 0) {
        setGalleryProjects(rows);
      } else {
        setGalleryProjects((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...rows.filter((p) => !seen.has(p.id))];
        });
      }
      if (typeof res.count === "number") {
        setGalleryTotal(res.count);
      }
      if (rows.length > 0) {
        void fetchCommentCountsForIds(rows.map((p) => p.id));
      }
    } finally {
      if (reqId === galleryRequestIdRef.current) {
        if (offset === 0) setLoadingData(false);
        else setLoadingMoreGallery(false);
      }
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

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

  // Chargement réel depuis Supabase + rôle admin via table public.profiles
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const resolveUserWithProfile = async (
      u: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null
    ): Promise<AppUser | null> => {
      if (!u) return null;
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, display_name, banned")
        .eq("id", u.id)
        .maybeSingle();

      const fallbackName =
        typeof u.user_metadata?.display_name === "string"
          ? u.user_metadata.display_name
          : u.email?.split("@")[0] || "Créateur";

      return {
        id: u.id,
        email: u.email || "",
        name: profile?.display_name || fallbackName,
        isAdmin: profile?.role === "admin",
        isBanned: profile?.banned === true,
      };
    };

    const fetchAll = async (isAdminUser: boolean) => {
      await Promise.all([fetchGalleryMetadata(), fetchTopRankedIds()]);

      if (isAdminUser) {
        const [{ data: admProj }, { data: commData }, { data: repData }, { data: profData }] =
          await Promise.all([
            supabase
              .from("projects")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(200),
            supabase
              .from("comments")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(200),
            supabase
              .from("reports")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(200),
            supabase
              .from("profiles")
              .select("id, display_name, role, banned, created_at")
              .order("created_at", { ascending: false })
              .limit(500),
          ]);
        setAdminProjects((admProj as Project[]) || []);
        setComments((commData as CommentItem[]) || []);
        setReports((repData as ReportItem[]) || []);
        setAdminProfiles((profData as AdminProfile[]) || []);
        const { data: privData } = await supabase
          .from("privacy_requests")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100);
        setPrivacyRequests((privData as PrivacyRequestItem[]) || []);
        const { data: cleanupData } = await supabase
          .from("storage_cleanup_queue")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100);
        setStorageCleanupQueue((cleanupData as StorageCleanupItem[]) || []);
      } else {
        setAdminProjects([]);
        setReports([]);
        setAdminProfiles([]);
        setPrivacyRequests([]);
        setStorageCleanupQueue([]);
      }
    };

    const url = new URL(window.location.href);
    const fragment = new URLSearchParams(url.hash.slice(1));
    const signup = fragment.get("type") === "signup";
    const recovery = fragment.get("type") === "recovery";
    const failed = fragment.has("error") || url.searchParams.has("error");
    let active = true;
    let revision = 0;
    // Supabase must finish processing the callback before its URL is cleaned.
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (failed || ((signup || recovery) && (error || !data.user))) {
        setLinkError(true);
      } else if (signup && data.user?.email_confirmed_at && fragment.has("access_token")) {
        setShowConfirmedBanner(true);
      }
      if (signup || recovery || failed || url.searchParams.has("confirmed")) {
        for (const key of ["confirmed", "error", "error_code", "error_description"]) {
          url.searchParams.delete(key);
        }
        window.history.replaceState(window.history.state, "", url.pathname + url.search);
      }
    });

    // Keep database calls outside the Supabase auth callback.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        setLinkError(false);
        setRecoveryUserId(session.user.id);
        setAuthModalOpen(true);
      }
      if (event === "SIGNED_OUT") {
        setRecoveryUserId(null);
        setAuthModalOpen(false);
      }
      const current = ++revision;
      window.setTimeout(async () => {
        if (!active || current !== revision) return;
        const mapped = await resolveUserWithProfile(session?.user ?? null);
        if (!active || current !== revision) return;
        setUser(mapped);
        await fetchAll(Boolean(mapped?.isAdmin));
      }, 0);
    });

    return () => {
      active = false;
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

  const commentCountFor = (projectId: string) =>
    Math.max(commentCounts[projectId] || 0, (commentsByProject[projectId] || []).length);

  // Chargement des commentaires à la demande (page de COMMENTS_PAGE_SIZE)
  const loadProjectComments = async (projectId: string, offset: number) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data, count } = await supabase
      .from("comments")
      .select("*", { count: "exact" })
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .range(offset, offset + COMMENTS_PAGE_SIZE - 1);
    const rows = (data as CommentItem[]) || [];
    setComments((prev) => {
      const seen = new Set(prev.map((c) => c.id));
      return [...prev, ...rows.filter((c) => !seen.has(c.id))];
    });
    if (typeof count === "number") {
      setCommentCounts((prev) => ({ ...prev, [projectId]: count }));
      setCommentsHasMore((prev) => ({ ...prev, [projectId]: offset + rows.length < count }));
    }
  };

  useEffect(() => {
    if (!selectedProjectId || demoMode) return;
    void loadProjectComments(selectedProjectId, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProjectId]);

  useEffect(() => {
    setGalleryLimit(GALLERY_PAGE_SIZE);
    if (demoMode) return;
    const delay = searchQuery.trim() ? 220 : 0;
    const timer = window.setTimeout(() => {
      void fetchGalleryPage(0, {
        category: selectedCategory,
        search: searchQuery,
        sort: sortMode,
      });
    }, delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, searchQuery, sortMode, demoMode]);

  const approvedProjects = useMemo(
    () =>
      demoMode
        ? projects.filter((p) => p.status === "approved")
        : galleryProjects,
    [demoMode, projects, galleryProjects]
  );

  const totalApprovedCount = useMemo(() => {
    if (demoMode) return approvedProjects.length;
    const sum = Object.values(serverCategoryCounts).reduce((acc, n) => acc + n, 0);
    return Math.max(sum, galleryTotal, galleryProjects.length);
  }, [demoMode, approvedProjects.length, serverCategoryCounts, galleryTotal, galleryProjects.length]);

  const weeklySelection = useMemo(
    () =>
      demoMode
        ? approvedProjects.filter((p) => p.featured)
        : weeklyProjects,
    [demoMode, approvedProjects, weeklyProjects]
  );

  const categoryCounts = useMemo(() => {
    if (!demoMode) return serverCategoryCounts;
    const counts: Record<string, number> = {};
    for (const c of CATEGORIES) counts[c.id] = 0;
    for (const p of approvedProjects) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [demoMode, approvedProjects, serverCategoryCounts]);

  const visibleProjects = useMemo(() => {
    if (!demoMode) return galleryProjects;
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
        if (sortMode === "ranking") return compareRanking(a, b);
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
  }, [demoMode, galleryProjects, approvedProjects, selectedCategory, searchQuery, sortMode]);

  const rankMap = useMemo(() => {
    if (!demoMode) return topRankMap;
    const m: Record<string, number> = {};
    [...approvedProjects].sort(compareRanking).forEach((p, i) => {
      m[p.id] = i + 1;
    });
    return m;
  }, [demoMode, topRankMap, approvedProjects]);

  const rankFor = (p: Project, indexInGallery?: number) => {
    if (getTotalScore(p) === 0) return undefined;
    const topRank = rankMap[p.id];
    if (topRank && topRank <= 3 && getTotalScore(p) > 0) return topRank;
    if (
      sortMode === "ranking" &&
      selectedCategory === "all" &&
      !searchQuery.trim() &&
      typeof indexInGallery === "number"
    ) {
      return indexInGallery + 1;
    }
    return topRank && sortMode === "ranking" ? topRank : undefined;
  };

  const pendingCount = useMemo(
    () =>
      (demoMode ? projects : adminProjects).filter((p) => p.status === "pending")
        .length,
    [demoMode, projects, adminProjects]
  );

  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === "open").length,
    [reports]
  );

  const openPrivacyCount = useMemo(
    () => privacyRequests.filter((r) => r.status === "open").length,
    [privacyRequests]
  );

  const openStorageCleanupCount = useMemo(
    () => storageCleanupQueue.filter((i) => i.status === "open").length,
    [storageCleanupQueue]
  );

  const allKnownProjects = useMemo(
    () => [...galleryProjects, ...weeklyProjects, ...adminProjects, ...projects],
    [galleryProjects, weeklyProjects, adminProjects, projects]
  );

  const selectedProject = useMemo(
    () => allKnownProjects.find((p) => p.id === selectedProjectId) || null,
    [allKnownProjects, selectedProjectId]
  );

  // Vote protégé côté serveur via POST /api/vote (cookie HttpOnly + hash IP/UA ou Bearer token)
  const voteInFlight = useRef<Set<string>>(new Set());

  const handleCastVote = async (projectId: string, voteType: VoteType) => {
    const key = makeVoteKey(projectId, voteType);
    if (voteInFlight.current.has(key)) return;
    voteInFlight.current.add(key);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          headers.Authorization = "Bearer " + data.session.access_token;
        }
      }

      const res = await fetch("/api/vote", {
        method: "POST",
        headers,
        body: JSON.stringify({ projectId, voteType }),
      });

      if (!isVoteConfirmed(res.status)) {
        showToast(VOTE_ERROR_MESSAGE);
        return;
      }
      const payload = (await res.json()) as VoteToggleResult;
      const voted = payload.voted === true;

      patchProjectInLists(projectId, (p) => applyVoteResult(p, voteType, payload));
      if (!demoMode) void fetchTopRankedIds();
      setVotedKeys((prev) => {
        const next = toggleKey(prev, key, voted);
        saveVotedKeys(next);
        return next;
      });
      showToast(payload.voted ? "Vote enregistré, merci pour ton retour !" : "Vote retiré.");
    } catch {
      showToast(VOTE_ERROR_MESSAGE);
    } finally {
      voteInFlight.current.delete(key);
    }
  };

  // Guest comment handler
  const handleAddComment = async (
    projectId: string,
    authorName: string,
    content: string
  ) => {
    if (user?.isBanned) throw new Error(BANNED_MESSAGE);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("comments")
        .insert({
          project_id: projectId,
          author_name: authorName,
          content,
          ...(user ? { user_id: user.id } : {}),
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      if (data) {
        setComments((prev) => [data as CommentItem, ...prev]);
        setCommentCounts((prev) => ({ ...prev, [projectId]: (prev[projectId] || 0) + 1 }));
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

  // Suppression d'un commentaire (admin ou createur de la fiche)
  const handleDeleteComment = async (commentId: string) => {
    const supabase = getSupabaseClient();
    if (supabase && !commentId.startsWith("local-")) {
      const { data, error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentId)
        .select("id");
      if (error) throw new Error(error.message);
      if (!data || data.length === 0) {
        throw new Error("Suppression refusée (droits insuffisants).");
      }
    }
    const removed = comments.find((c) => c.id === commentId);
    if (removed) {
      setCommentCounts((prev) => ({
        ...prev,
        [removed.project_id]: Math.max(0, (prev[removed.project_id] || 1) - 1),
      }));
    }
    setComments((prev) => prev.filter((c) => c.id !== commentId));
  };

  // Blocage / deblocage d'un compte (admin uniquement)
  const handleToggleBanUser = async (userId: string, nextBanned: boolean) => {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error("Base de données indisponible.");
    const { data, error } = await supabase
      .from("profiles")
      .update({ banned: nextBanned, banned_reason: nextBanned ? "Moderation commentaires" : null })
      .eq("id", userId)
      .select("id");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error("Modification refusée (compte admin ou droits insuffisants).");
    setAdminProfiles((prev) => prev.map((p) => (p.id === userId ? { ...p, banned: nextBanned } : p)));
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

  const handleResolveStorageCleanup = async (itemId: string) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase
        .from("storage_cleanup_queue")
        .update({ status: "resolved" })
        .eq("id", itemId);
    }
    setStorageCleanupQueue((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, status: "resolved" } : i))
    );
  };

  const handleResolvePrivacyRequest = async (requestId: string) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase
        .from("privacy_requests")
        .update({ status: "resolved" })
        .eq("id", requestId);
    }
    setPrivacyRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: "resolved" } : r))
    );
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
    if (!user) throw new Error("Connecte-toi pour envoyer ta création.");
    if (user.isBanned) throw new Error(BANNED_MESSAGE);
    const supabase = getSupabaseClient();
    let coverUrl: string | null = payload.cover_url || null;
    let audioUrl: string | null = null;
    const baseSlug = slugify(payload.title);
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const creatorSlug = slugify(payload.creator_name);

    if (supabase && user) {
      const uploadToBucket = async (file: File, folder: string) => {
        const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
        const path = `${user.id}/${folder}/${Date.now()}-${Math.random()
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
          video_url: payload.video_url || null,
          project_url: payload.project_url || "",
          featured: false,
          status: "pending",
        })
        .select()
        .single();

      if (error) throw new Error(error.message);
      if (data) {
        setAdminProjects((prev) => [data as Project, ...prev]);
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
      video_url: payload.video_url || null,
      project_url: payload.project_url || "",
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

    patchProjectInLists(projectId, (p) => ({ ...p, ...updates }));
    if (!demoMode) {
      void fetchGalleryMetadata();
      void fetchTopRankedIds();
      void fetchGalleryPage(0);
    }
  };

  const handleUpdateProject = async (
    projectId: string,
    updates: Partial<Project>
  ) => {
    const supabase = getSupabaseClient();
    const payload: Partial<Project> = { ...updates };
    if (!user?.isAdmin) {
      delete payload.status;
      delete payload.featured;
    }
    if (supabase) {
      const { data, error } = await supabase
        .from("projects")
        .update(payload)
        .eq("id", projectId)
        .select("*")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (data) Object.assign(payload, data as Partial<Project>);
    }
    if (!user?.isAdmin) {
      payload.status = "pending" as Project["status"];
      payload.featured = false;
    }
    patchProjectInLists(projectId, (p) => ({ ...p, ...payload }));
    if (!demoMode) {
      if (!user?.isAdmin) {
        setGalleryProjects((prev) => prev.filter((p) => p.id !== projectId));
        setWeeklyProjects((prev) => prev.filter((p) => p.id !== projectId));
      }
      void fetchGalleryMetadata();
      void fetchTopRankedIds();
    }
    showToast(
      user?.isAdmin
        ? "Création mise à jour."
        : "Modification enregistrée ! Ta création repasse en attente de validation avant de réapparaître dans la galerie."
    );
  };

  const handleDeleteProject = async (projectId: string) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("projects")
        .delete()
        .eq("id", projectId)
        .select("id");
      if (error) throw new Error(error.message);
      if (!data || data.length === 0)
        throw new Error("Suppression refusée : tu ne peux supprimer que tes propres créations.");
    }
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setComments((prev) => prev.filter((c) => c.project_id !== projectId));
    setReports((prev) => prev.filter((r) => r.project_id !== projectId));
    if (selectedProjectId === projectId) setSelectedProjectId(null);
    showToast("Création supprimée définitivement.");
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
      options: {
        emailRedirectTo: window.location.origin + "/",
        data: { display_name: displayName },
      },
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
      email: "",
      name: name || (asAdmin ? "Admin (démo)" : "STRALYKO"),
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
    setMobileMenuOpen(false);
    setAccountModalOpen(false);
    if (activeTab === "admin") setActiveTab("explore");
  };

  const handleDeleteAccount = async (): Promise<string | null> => {
    const supabase = getSupabaseClient();
    if (!supabase || !user) return "Suppression indisponible pour le moment.";
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return "Session expirée. Reconnecte-toi puis réessaie.";
    let pendingManualCleanup = false;
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body?.ok) {
        return body?.error || "La suppression a échoué. Réessaie dans un instant.";
      }
      pendingManualCleanup = Boolean(body?.storageCleanup?.pendingManualCleanup);
    } catch {
      return "Connexion impossible. Vérifie ta connexion internet et réessaie.";
    }
    const deletedId = user.id;
    await supabase.auth.signOut().catch(() => undefined);
    setProjects((prev) => prev.filter((pr) => pr.creator_id !== deletedId));
    setGalleryProjects((prev) => prev.filter((pr) => pr.creator_id !== deletedId));
    setWeeklyProjects((prev) => prev.filter((pr) => pr.creator_id !== deletedId));
    setAdminProjects((prev) => prev.filter((pr) => pr.creator_id !== deletedId));
    setUser(null);
    setAccountModalOpen(false);
    setMobileMenuOpen(false);
    setActiveTab("explore");
    setDeletedBannerNote(
      pendingManualCleanup
        ? "Ton compte et tes créations sont supprimés. Un ou plusieurs fichiers médias n'ont pas pu être purgés immédiatement : tu peux demander leur nettoyage manuel sous 72 h sur la page Confidentialité."
        : null
    );
    setShowDeletedBanner(true);
    window.setTimeout(() => setShowDeletedBanner(false), pendingManualCleanup ? 14000 : 8000);
    return null;
  };

  const selectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab === "submit") window.scrollTo(0,0);
    setMobileMenuOpen(false);
  };

  const adminBadgeCount = pendingCount + openReportsCount + openPrivacyCount + openStorageCleanupCount;

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-[#F8F7FC] text-[#14112E] transition-colors duration-300 dark:bg-[#080716] dark:text-slate-100">
      {linkError && (
        <div role="alert" className="fixed inset-x-4 top-20 z-50 mx-auto max-w-md rounded-xl bg-amber-100 p-4 text-sm text-slate-950 shadow-lg">
          Lien invalide ou expiré. Demande un nouveau lien depuis ton compte.
          <button type="button" className="ml-3 font-semibold underline" onClick={() => setLinkError(false)}>Fermer</button>
        </div>
      )}
      {showConfirmedBanner && (
        <div role="status" aria-live="polite" className="fixed left-1/2 top-20 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/40 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-xl dark:border-emerald-400/30 dark:bg-[#0d1226]/95">
            <span className="mt-0.5 text-lg" aria-hidden>✅</span>
            <div className="flex-1 text-sm">
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">Compte confirmé !</p>
              <p className="text-slate-600 dark:text-slate-300">Bienvenue sur SONGEVIA, tu es bien connecté.</p>
            </div>
            <button type="button" onClick={() => setShowConfirmedBanner(false)} aria-label="Fermer" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      {showDeletedBanner && (
        <div role="status" aria-live="polite" className="fixed left-1/2 top-20 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
          <div className="flex items-start gap-3 rounded-2xl border border-violet-400/40 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-xl dark:border-violet-400/30 dark:bg-[#0d1226]/95">
            <span className="mt-0.5 text-lg" aria-hidden>👋</span>
            <p className="flex-1 text-sm font-semibold text-slate-700 dark:text-slate-200">{deletedBannerNote ?? 'Ton compte a bien été supprimé.'}</p>
            <button type="button" onClick={() => setShowDeletedBanner(false)} aria-label="Fermer" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      {/* Sticky Glass Header — 100% responsive mobile (375px) + desktop */}
      <header className="sticky top-0 z-40 border-b border-indigo-950/10 bg-[#F8F7FC]/95 dark:border-indigo-400/15 dark:bg-[#080716]/95 md:bg-[#F8F7FC]/80 md:backdrop-blur-xl md:dark:bg-[#080716]/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => selectTab("explore")}
            aria-label="SONGEVIA — Retour à l'accueil"
            className="flex min-w-0 shrink-0 items-center gap-2 text-left transition hover:opacity-95"
          >
            <img
              src="/brand/songevia-horizontal-dark.svg"
              alt="SONGEVIA"
              className="block h-9 w-auto dark:hidden sm:h-11"
            />
            <img
              src="/brand/songevia-horizontal.svg"
              alt="SONGEVIA"
              className="hidden h-9 w-auto dark:block sm:h-11"
            />
          </button>

          {/* Desktop Center Nav (md+) */}
          <nav className="hidden items-center gap-1 rounded-full border border-indigo-950/10 bg-white/80 p-1 shadow-sm dark:border-indigo-400/15 dark:bg-[#13112B]/80 md:flex">
            <button
              type="button"
              onClick={() => selectTab("explore")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                activeTab === "explore"
                  ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm shadow-violet-600/25"
                  : "text-indigo-950/70 hover:text-[#14112E] dark:text-indigo-200/80 dark:hover:text-white"
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>Galerie</span>
            </button>

            <button
              type="button"
              onClick={() => selectTab("submit")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                activeTab === "submit"
                  ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm shadow-violet-600/25"
                  : "text-indigo-950/70 hover:text-[#14112E] dark:text-indigo-200/80 dark:hover:text-white"
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              <span>Proposer</span>
            </button>

            {user?.isAdmin && (
              <button
                type="button"
                onClick={() => selectTab("admin")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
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

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Changer de thème clair ou sombre"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-indigo-950/10 bg-white/90 text-indigo-950 transition hover:border-violet-400/50 hover:bg-violet-50 dark:border-indigo-400/20 dark:bg-[#13112B]/80 dark:text-indigo-100 dark:hover:border-violet-400/45 dark:hover:bg-[#1B173D]"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Desktop Account Button */}
            <div className="hidden items-center gap-2 md:flex">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountModalOpen(true)}
                    title="Mon compte"
                    className="flex max-w-[140px] items-center gap-2 rounded-full px-2 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                  >
                    {photo.jpeg && <span className="inline-block h-7 w-7 shrink-0"><Photo jpeg={photo.jpeg} name={user.name} /></span>}
                    <span className="truncate">{user.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title="Se déconnecter"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sortir</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-indigo-950/10 bg-[#14112E] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-violet-700 dark:border-indigo-300/25 dark:bg-white dark:text-[#14112E] dark:hover:bg-indigo-100"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Compte</span>
                </button>
              )}
            </div>

            {/* Mobile Hamburger Button (< md) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={mobileMenuOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu (< md) */}
        {mobileMenuOpen && (
          <div className="border-t border-indigo-950/10 bg-[#F8F7FC] px-4 py-3 dark:border-indigo-400/15 dark:bg-[#0D0B1F] md:hidden">
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => selectTab("explore")}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                  activeTab === "explore"
                    ? "bg-violet-600/15 text-violet-600 dark:text-violet-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                }`}
              >
                <Compass className="h-4 w-4" />
                <span>Galerie</span>
              </button>

              <button
                type="button"
                onClick={() => selectTab("submit")}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                  activeTab === "submit"
                    ? "bg-violet-600/15 text-violet-600 dark:text-violet-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                }`}
              >
                <PlusCircle className="h-4 w-4" />
                <span>Proposer une création</span>
              </button>

              {user?.isAdmin && (
                <button
                  type="button"
                  onClick={() => selectTab("admin")}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                    activeTab === "admin"
                      ? "bg-violet-600 text-white"
                      : "text-violet-600 hover:bg-violet-500/10 dark:text-violet-300"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Espace Admin</span>
                  </span>
                  {adminBadgeCount > 0 && (
                    <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-950">
                      {adminBadgeCount}
                    </span>
                  )}
                </button>
              )}

              <div className="mt-1.5 border-t border-slate-200/80 pt-2 dark:border-white/10">
                {user ? (
                  <div className="flex items-center justify-between gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setAccountModalOpen(true);
                      }}
                      className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
                    >
                      {photo.jpeg && <span className="inline-block h-7 w-7 shrink-0"><Photo jpeg={photo.jpeg} name={user.name} /></span>}
                      <span className="truncate">Mon compte : {user.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/15 dark:text-slate-200"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Déconnexion</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-slate-950"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Connexion / Créer un compte</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md rounded-2xl border border-violet-500/30 bg-slate-900/95 px-4 py-3 text-center text-xs font-semibold text-white shadow-2xl backdrop-blur-md">
          {toastMessage}
        </div>
      )}

      {/* Subtle Demo Mode Banner (only when Supabase is NOT configured) */}
      {demoMode && showDemoBanner && (
        <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-200">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <p className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Mode démo locale</strong> — Supabase n&apos;est pas
                encore branché : les créations de démonstration sont affichées
                localement.
              </span>
            </p>
            <button
              type="button"
              onClick={() => setShowDemoBanner(false)}
              aria-label="Fermer l'information"
              className="shrink-0 rounded-full p-1 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Hero Banner */}
      {activeTab === "explore" && (
        <section className="relative isolate z-0 overflow-hidden border-b border-indigo-950/10 dark:border-indigo-400/15">
          <div aria-hidden="true" className="aurora-css pointer-events-none absolute inset-0 md:hidden" />
          <div className="pointer-events-none absolute inset-0 hidden md:block">
            <AuroraCanvas theme={theme} />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 py-4 text-center sm:px-6 sm:py-12">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/60 bg-white/80 px-3 py-1 text-xs font-semibold text-indigo-950 dark:border-violet-400/25 dark:bg-[#13102a]/80 dark:text-slate-100">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Créations avec IA · 8 catégories
            </div>
            <h1 className="mx-auto mt-3 font-display text-[clamp(1.45rem,6.8vw,3.5rem)] font-extrabold leading-[1.07] tracking-tight text-slate-950 dark:text-white">
              L’idée est humaine.
              <span className="block bg-gradient-to-r from-violet-700 via-indigo-700 to-blue-700 bg-clip-text text-transparent dark:from-violet-300 dark:via-indigo-300 dark:to-sky-300">
                L’IA lui donne vie.
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-5 text-slate-700 dark:text-slate-200 sm:text-base sm:leading-6">
              Découvrez des jeux, des livres et des musiques créés avec l’IA.{" "}
              {launchLeft ? null : remaining > 0
                ? "Les 100 premiers créateurs publiés reçoivent le badge « Créateur fondateur »."
                : "Chaque fiche présente les outils utilisés et le rôle du créateur."}
            </p>
            {launchLeft !== null && launchLeft > 0 && (
              <aside aria-label="Offre de lancement" className="mx-auto mt-4 max-w-2xl rounded-2xl border border-amber-300/50 bg-gradient-to-br from-indigo-950 to-violet-950 px-4 py-4 text-white shadow-lg">
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                  <h2 className="font-display text-lg font-bold sm:text-xl">30 jours à la une gratuitement</h2>
                  <span role="status" className="rounded-full bg-amber-200 px-3 py-1 text-xs font-bold text-indigo-950">
                    {launchLeft} {launchLeft === 1 ? "place restante" : "places restantes"} sur 10
                  </span>
                </div>
                <div className="mx-auto my-3 flex max-w-xs gap-1" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => <span key={i} className={i < launchLeft ? "h-1 flex-1 rounded bg-amber-300" : "h-1 flex-1 rounded bg-white/20"} />)}
                </div>
                <p className="mx-auto max-w-lg text-sm leading-5 text-indigo-50">
                  Les 10 prochains créateurs recevront le badge « Créateur fondateur » et leur première création sera mise en avant ici pendant 30 jours dès sa validation.
                </p>
              </aside>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => selectTab("submit")}
                className="inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/35 transition duration-200 hover:scale-[1.02] hover:shadow-violet-500/45 hover:brightness-110 active:scale-[0.98]"
              >
                <PlusCircle className="h-4 w-4 text-amber-300" />
                {launchLeft ? "Je partage ma création" : "Proposer ma création"}
              </button>
              <a
                href="#galerie"
                className="inline-flex items-center gap-2 rounded-full border border-indigo-950/15 bg-white/85 px-6 py-3 text-sm font-semibold text-[#14112E] shadow-sm transition hover:border-violet-400/50 hover:bg-white md:backdrop-blur-md dark:border-indigo-400/25 dark:bg-[#13112B]/75 dark:text-indigo-50 dark:hover:border-violet-400/50 dark:hover:bg-[#1B173D]/90"
              >
                {totalApprovedCount === 0
                  ? "Explorer la galerie"
                  : `Explorer la galerie (${totalApprovedCount})`}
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
                  <div className="mb-4 flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-500">
                      <Star className="h-4 w-4 fill-current" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        {debutIds.length ? "Premières créations et sélection" : "Sélection de la semaine"}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {debutIds.length ? "Les premières créations de la communauté et les coups de cœur de Songevia." : "Les créations mises en avant pour inspirer la communauté"}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {weeklySelection.map((project) => (
                      <ProjectCard
                        key={`featured-${project.id}`}
                        debut={debutIds.includes(project.id)}
                        project={project}
                      founder={!!project.creator_id && founders.includes(project.creator_id)}
                        commentCount={commentCountFor(project.id)}
                        votedKeys={votedKeys}
                        onCastVote={handleCastVote}
                        onSelect={(p) => setSelectedProjectId(p.id)}
                        rank={rankFor(project)}
                        totalVotes={getTotalScore(project)}
                      />
                    ))}
                  </div>
                </section>
              )}

            {/* Filter & Search Bar */}
            <div className="mb-8 space-y-4">
              <label className="flex items-center gap-3 text-sm font-semibold md:hidden">
                Catégorie
                <select
                  className="min-w-0 flex-1 rounded-xl border border-violet-300 bg-white px-3 py-3 dark:border-violet-400/40 dark:bg-[#171432] dark:text-white"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as CategoryId | "all")}
                >
                  <option value="all">Toutes les catégories</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}{categoryCounts[cat.id] ? ' (' + categoryCounts[cat.id] + ')' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <div className="hidden flex-wrap items-center gap-2 md:flex">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition sm:py-2 sm:text-sm ${
                    selectedCategory === "all"
                      ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-md shadow-violet-600/25"
                      : "border border-indigo-950/10 bg-white/90 text-indigo-950/80 hover:border-violet-400/45 hover:bg-violet-50/70 dark:border-indigo-400/15 dark:bg-[#13112B]/80 dark:text-indigo-200 dark:hover:border-violet-400/40 dark:hover:bg-[#1B173D]"
                  }`}
                >
                  <span>Toutes</span>
                  {totalApprovedCount > 0 && <span className="opacity-75">{totalApprovedCount}</span>}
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
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:py-2 sm:text-sm ${
                        active
                          ? "text-white shadow-md"
                          : "border-indigo-950/10 bg-white/90 text-indigo-950/85 hover:border-violet-400/45 hover:bg-violet-50/70 dark:border-indigo-400/15 dark:bg-[#13112B]/80 dark:text-indigo-100 dark:hover:border-violet-400/40 dark:hover:bg-[#1B173D]"
                      }`}
                    >
                      {!active && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                      )}
                      <span>{cat.label}</span>
                      {count > 0 && <span className="text-[11px] opacity-70">{count}</span>}
                    </button>
                  );
                })}
              </div>

              {/* Search + Sort */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-indigo-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher une création, un créateur..."
                    className="w-full rounded-full border border-indigo-950/10 bg-white/95 py-2 pl-10 pr-4 text-sm text-[#14112E] placeholder:text-slate-400 shadow-sm transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-indigo-400/15 dark:bg-[#13112B]/85 dark:text-white dark:placeholder:text-indigo-200/45 dark:focus:border-violet-400"
                  />
                </div>

                <div className="flex flex-wrap gap-1 rounded-2xl border border-indigo-950/10 bg-white/90 p-1 shadow-sm dark:border-indigo-400/15 dark:bg-[#13112B]/80 sm:rounded-full">
                  {(
                    [
                      { id: "ranking", label: "Classement" },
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
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        sortMode === s.id
                          ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm shadow-violet-600/25"
                          : "text-indigo-950/75 hover:text-[#14112E] dark:text-indigo-200/80 dark:hover:text-white"
                      }`}
                    >
                      {s.id === "ranking" && (
                        <Trophy className={`h-3.5 w-3.5 ${sortMode === s.id ? "text-amber-300" : "text-amber-500 dark:text-amber-400"}`} />
                      )}
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Project Grid */}
            {loadingData && visibleProjects.length === 0 ? (
              <div
                aria-busy="true"
                aria-label="Chargement des créations"
                className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 dark:border-white/10 dark:bg-slate-900/75"
                  >
                    <div className="aspect-video w-full animate-pulse bg-slate-200/80 dark:bg-white/10" />
                    <div className="space-y-3 p-4">
                      <div className="h-5 w-2/3 animate-pulse rounded-lg bg-slate-200/80 dark:bg-white/10" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-full animate-pulse rounded bg-slate-200/70 dark:bg-white/[0.07]" />
                        <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-200/70 dark:bg-white/[0.07]" />
                      </div>
                      <div className="flex gap-1.5 pt-1">
                        <div className="h-5 w-14 animate-pulse rounded-full bg-slate-200/70 dark:bg-white/[0.07]" />
                        <div className="h-5 w-16 animate-pulse rounded-full bg-slate-200/70 dark:bg-white/[0.07]" />
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-200/60 pt-3 dark:border-white/10">
                        <div className="h-7 w-28 animate-pulse rounded-full bg-slate-200/80 dark:bg-white/10" />
                        <div className="h-4 w-16 animate-pulse rounded bg-slate-200/70 dark:bg-white/[0.07]" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleProjects.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 p-8 text-center dark:border-white/15 sm:p-12">
                <p className="font-display text-lg font-bold text-slate-800 dark:text-white">
                  {totalApprovedCount === 0
                    ? "Aucune création publiée pour le moment — proposez la première !"
                    : "Aucune création trouvée pour ce filtre"}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Partage ton idée avec la communauté et reçois de vrais retours
                  humains.
                </p>
                <button
                  type="button"
                  onClick={() => selectTab("submit")}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-500"
                >
                  <PlusCircle className="h-4 w-4" />
                  Proposer une création
                </button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {(demoMode ? visibleProjects.slice(0, galleryLimit) : visibleProjects).map(
                  (project, idx) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      founder={!!project.creator_id && founders.includes(project.creator_id)}
                      commentCount={commentCountFor(project.id)}
                      votedKeys={votedKeys}
                      onCastVote={handleCastVote}
                      onSelect={(p) => setSelectedProjectId(p.id)}
                      rank={rankFor(project, idx)}
                      totalVotes={getTotalScore(project)}
                    />
                  )
                )}
              </div>
            )}
            {!loadingData &&
              (demoMode
                ? visibleProjects.length > galleryLimit
                : galleryProjects.length < galleryTotal) && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    disabled={loadingMoreGallery}
                    onClick={() => {
                      if (demoMode) {
                        setGalleryLimit((n) => n + GALLERY_PAGE_SIZE);
                      } else {
                        void fetchGalleryPage(galleryProjects.length);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300/80 bg-white/80 px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-white disabled:opacity-60 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                  >
                    {loadingMoreGallery
                      ? "Chargement..."
                      : `Voir plus de créations (${
                          demoMode
                            ? visibleProjects.length - galleryLimit
                            : galleryTotal - galleryProjects.length
                        })`}
                  </button>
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
            projects={demoMode ? projects : adminProjects}
            reports={reports}
            onModerate={handleModerate}
            onResolveReport={handleResolveReport}
            onUpdateProject={handleUpdateProject}
            onDeleteProject={handleDeleteProject}
            comments={comments}
            profiles={adminProfiles}
            onDeleteComment={handleDeleteComment}
            onToggleBanUser={handleToggleBanUser}
            privacyRequests={privacyRequests}
            onResolvePrivacyRequest={handleResolvePrivacyRequest}
            storageCleanupQueue={storageCleanupQueue}
            onResolveStorageCleanup={handleResolveStorageCleanup}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-indigo-950/10 bg-white/50 py-12 text-xs text-slate-500 dark:border-indigo-400/15 dark:bg-[#0B091D]/70 dark:text-indigo-200/70">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
            <div className="flex flex-col items-center sm:items-start">
              <img
                src="/brand/songevia-horizontal-dark.svg"
                alt="SONGEVIA"
                className="mb-2.5 block h-9 w-auto dark:hidden"
              />
              <img
                src="/brand/songevia-horizontal.svg"
                alt="SONGEVIA"
                className="mb-2.5 hidden h-9 w-auto dark:block"
              />
              <p className="font-display text-sm font-semibold text-[#14112E] dark:text-white">
                L&apos;idée est humaine. L&apos;IA lui donne vie.
              </p>
              <p className="mt-1 text-slate-600 dark:text-indigo-200/75">
                Vous l&apos;avez imaginé. L&apos;IA vous a aidé à le créer. SONGEVIA vous permet de le partager.
              </p>
            </div>
            <Link
              href="/a-propos"
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-950/12 bg-white px-4 py-2 text-xs font-semibold text-[#14112E] shadow-sm transition hover:border-violet-400/60 hover:text-violet-600 dark:border-indigo-400/20 dark:bg-[#13112B]/90 dark:text-indigo-100 dark:hover:border-violet-400/50 dark:hover:text-sky-300"
            >
              Comment publier &amp; FAQ
            </Link>
          </div>

          <nav
            aria-label="Catégories de SONGEVIA"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-slate-200/60 pt-5 dark:border-white/10 sm:justify-start"
          >
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/categorie/${cat.id}`}
                className="transition hover:text-violet-600 dark:hover:text-violet-300"
              >
                {cat.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-200/60 pt-5 text-[11px] dark:border-white/10 sm:justify-between">
            <span>© {new Date().getFullYear()} STRALYKO — SONGEVIA</span>
            <nav aria-label="Informations légales" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
              <Link
                href="/mentions-legales"
                className="transition hover:text-violet-600 dark:hover:text-violet-300"
              >
                Mentions légales
              </Link>
              <Link
                href="/cgu"
                className="transition hover:text-violet-600 dark:hover:text-violet-300"
              >
                CGU &amp; Charte
              </Link>
              <Link
                href="/confidentialite"
                className="transition hover:text-violet-600 dark:hover:text-violet-300"
              >
                Confidentialité &amp; Cookies
              </Link>
            </nav>
          </div>
        </div>
      </footer>

      {/* Project Detail Modal */}
      {selectedProject && (
        <ProjectModal
          project={selectedProject}
          comments={commentsByProject[selectedProject.id] || []}
          totalComments={commentCountFor(selectedProject.id)}
          hasMoreComments={Boolean(commentsHasMore[selectedProject.id])}
          onLoadMoreComments={() =>
            loadProjectComments(
              selectedProject.id,
              (commentsByProject[selectedProject.id] || []).length
            )
          }
          votedKeys={votedKeys}
          defaultAuthorName={user?.name || ""}
          onClose={() => setSelectedProjectId(null)}
          onCastVote={handleCastVote}
          onAddComment={handleAddComment}
          onSubmitReport={handleSubmitReport}
          canManage={Boolean(
            user &&
              (user.isAdmin ||
                (selectedProject.creator_id &&
                  selectedProject.creator_id === user.id))
          )}
          canModerateComments={Boolean(
            user &&
              (user.isAdmin ||
                (selectedProject.creator_id &&
                  selectedProject.creator_id === user.id))
          )}
          onDeleteComment={handleDeleteComment}
          onEdit={() => setEditingProjectId(selectedProject.id)}
          onDelete={handleDeleteProject}
        />
      )}

      {editingProjectId &&
        (() => {
          const ep = allKnownProjects.find((p) => p.id === editingProjectId);
          return ep ? (
            <EditProjectModal
              project={ep}
              isAdmin={Boolean(user?.isAdmin)}
              onClose={() => setEditingProjectId(null)}
              onSave={handleUpdateProject}
            />
          ) : null;
        })()}

      {/* Auth Modal */}
      {authModalOpen && (
        <AuthModal
          demoMode={demoMode}
          key={recoveryUserId ?? "login"}
          recoveryUserId={recoveryUserId}
          onClose={() => { setAuthModalOpen(false); setRecoveryUserId(null); }}
          onSupabaseSignIn={handleSupabaseSignIn}
          onSupabaseSignUp={handleSupabaseSignUp}
          onDemoLogin={handleDemoLogin}
        />
      )}

      {accountModalOpen && user && (
        <AccountModal
          key={user.id} userId={user.id} {...photo}
          name={user.name}
          demoMode={demoMode}
          onClose={() => setAccountModalOpen(false)}
          onSignOut={handleSignOut}
          onDeleteAccount={handleDeleteAccount}
        />
      )}
    </div>
  );
}
