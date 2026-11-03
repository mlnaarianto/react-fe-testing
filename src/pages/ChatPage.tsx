import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiSend,
  FiLock,
  FiTrash2,
  FiAlertTriangle,
  FiSun,
  FiMoon,
  FiBell,
  FiMenu,
  FiX,
} from "react-icons/fi";
import api from "../lib/axios";
import echo from "../lib/echo";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";

// 🟢 BARU: foto Google (=s96-c) dinaikkan resolusinya supaya tidak buram
// saat dibuka fullscreen. URL non-Google dikembalikan apa adanya.
const hiResAvatarUrl = (url: string, size = 720) => {
  const sizePattern = /=s\d+-c(-[a-z0-9]+)?$/;
  return sizePattern.test(url) ? url.replace(sizePattern, `=s${size}-c`) : url;
};

// 🟢 BARU: viewer fullscreen (setara _ZoomableImageViewer di Flutter)
const AvatarViewer: React.FC<{
  url: string;
  title: string;
  onClose: () => void;
}> = ({ url, title, onClose }) => {
  const [src, setSrc] = useState<string>(() => hiResAvatarUrl(url, 720));
  const [error, setError] = useState(false);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const changeScale = (next: number) => {
    const clamped = Math.min(5, Math.max(1, next));
    setScale(clamped);
    if (clamped === 1) setPos({ x: 0, y: 0 });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black flex flex-col"
      onClick={onClose}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white shrink-0">
        <span className="text-base font-semibold truncate">{title}</span>
        <button
          onClick={onClose}
          aria-label="Tutup"
          className="p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <FiX size={22} />
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center overflow-hidden">
        {error ? (
          <p className="text-white/70 text-sm">Gagal memuat gambar</p>
        ) : (
          <img
            src={src}
            alt={title}
            draggable={false}
            onClick={(e) => e.stopPropagation()}
            onError={() => {
              if (src !== url) setSrc(url);
              else setError(true);
            }}
            onDoubleClick={() => changeScale(scale > 1 ? 1 : 2.8)}
            onWheel={(e) => changeScale(scale + (e.deltaY < 0 ? 0.4 : -0.4))}
            onPointerDown={(e) => {
              if (scale <= 1) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
            }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              setPos({
                x: e.clientX - drag.current.x,
                y: e.clientY - drag.current.y,
              });
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            style={{
              transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`,
              cursor: scale > 1 ? "grab" : "zoom-in",
              touchAction: "none",
            }}
            className="max-w-full max-h-full object-contain select-none transition-transform duration-150"
          />
        )}
      </div>
    </div>,
    document.body
  );
};

export const ChatPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading, logout } = useAuth();

  const chatId = searchParams.get("room") || "";
  const receiverName = searchParams.get("name") || "Perental";

  const receiverIdParamRaw = searchParams.get("receiver_id");
  const receiverIdParam =
    receiverIdParamRaw && receiverIdParamRaw.trim() !== ""
      ? receiverIdParamRaw
      : null;

  const avatarFromUrl = searchParams.get("avatar") || "";
  const [fetchedAvatar, setFetchedAvatar] = useState<string>("");

  const receiverAvatarUrl = avatarFromUrl || fetchedAvatar;

  const [loadedAvatarUrl, setLoadedAvatarUrl] = useState<string>("");
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string>("");
  const [avatarViewerOpen, setAvatarViewerOpen] = useState(false);

  const avatarFailed = failedAvatarUrl === receiverAvatarUrl;
  const avatarReady =
    !!receiverAvatarUrl &&
    !avatarFailed &&
    loadedAvatarUrl === receiverAvatarUrl;

  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState<string>("");
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(true);

  const [selectedMessageToDelete, setSelectedMessageToDelete] = useState<any | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUserId = user?.id ? String(user.id) : "";
  const currentUserName = user?.name || "Penyewa";

  const [realChatId, setRealChatId] = useState<string | null>(null);

  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const stored = localStorage.getItem("theme");
    if (stored === "dark") return true;
    if (stored === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [dark]);

  useEffect(() => {
    if (avatarFromUrl || !user?.id || !receiverIdParam) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await api.get("/api/support-agent");
        const agent = res.data?.data;
        if (
          !cancelled &&
          agent?.avatar_url &&
          String(agent.id) === receiverIdParam
        ) {
          setFetchedAvatar(agent.avatar_url);
        }
      } catch {
        /* tetap pakai inisial */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [avatarFromUrl, user?.id, receiverIdParam]);

  const [hasNewNotifications, setHasNewNotifications] = useState(false);

  const checkNotificationStatus = async () => {
    try {
      const response = await api.get("/api/notifications");
      const notifications = response.data.data || [];
      const hasUnread = notifications.some((n: any) => n.is_read === false);
      setHasNewNotifications(hasUnread);
    } catch (_) {}
  };

  useEffect(() => {
    checkNotificationStatus();
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    const channelName = `notifications.${user.id}`;
    echo.private(channelName).listen(".notification.created", () => {
      setHasNewNotifications(true);
    });
    return () => {
      echo.leave(channelName);
    };
  }, [user?.id]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const normalizeMessage = (raw: any) => {
    const senderId = raw?.sender_id != null ? String(raw.sender_id) : "";
    const senderName =
      senderId === currentUserId ? currentUserName : receiverName;

    return {
      id: raw?.id,
      text: raw?.text ?? "",
      sender_id: senderId,
      sender_name: senderName,
      created_at: raw?.created_at,
    };
  };

  useEffect(() => {
    if (!authLoading && user && chatId && !receiverIdParam) {
      console.error(`ChatPage dibuka tanpa receiver_id yang valid (room=${chatId}).`);
    }
  }, [authLoading, user, chatId, receiverIdParam]);

  useEffect(() => {
    if (!chatId || authLoading || !user) return;

    const initChat = async () => {
      try {
        const resMessages = await api.get(`/api/chats/${chatId}/messages`);
        const fetchedMessages = resMessages.data.data || [];

        setMessages(fetchedMessages.map((msg: any) => normalizeMessage(msg)));
        setIsLoadingMessages(false);
        setTimeout(scrollToBottom, 100);

        const resResolve = await api.get(`/api/chats/${chatId}/resolve`);
        if (resResolve.data && resResolve.data.chat_id) {
          setRealChatId(String(resResolve.data.chat_id));
        } else {
          setRealChatId(chatId);
        }
      } catch (error) {
        console.error("Gagal menginisialisasi chat:", error);
        setIsLoadingMessages(false);
      }
    };

    initChat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId, authLoading, user?.id]);

  useEffect(() => {
    if (!realChatId) return;

    const channelName = `chat.${realChatId}`;
    const channel = echo.private(channelName);

    channel.listen(".message.sent", (e: any) => {
      const normalized = normalizeMessage(e.message);
      setMessages((prev) => {
        const alreadyExists = prev.some((m) => m.id === normalized.id);
        if (alreadyExists) return prev;
        return [...prev, normalized];
      });
      setTimeout(scrollToBottom, 100);
    });

    channel.listen(".message.deleted", (e: any) => {
      const deletedId = e.message_id;
      setMessages((prev) => prev.filter((m) => m.id !== deletedId));
    });

    return () => {
      echo.leave(channelName);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [realChatId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !chatId) return;

    if (!receiverIdParam) {
      alert("Tidak bisa mengirim pesan: penerima tidak teridentifikasi.");
      return;
    }

    const messageText = inputText.trim();
    setInputText("");

    try {
      const response = await api.post("/api/messages", {
        chat_id: realChatId || chatId,
        receiver_id: receiverIdParam,
        text: messageText,
      });

      const sentMessage = response.data.data;

      if (sentMessage?.id) {
        const normalized = normalizeMessage(sentMessage);
        setMessages((prev) => {
          const alreadyExists = prev.some((m) => m.id === normalized.id);
          if (alreadyExists) return prev;
          return [...prev, normalized];
        });
        setTimeout(scrollToBottom, 100);
      }

      if (!realChatId && sentMessage?.chat_id) {
        setRealChatId(String(sentMessage.chat_id));
      }
    } catch (err: any) {
      console.error("Gagal mengirim pesan:", err.response?.data || err.message);
      alert("Pesan gagal terkirim. Periksa koneksi Anda.");
    }
  };

  const handleDeleteMessage = async (msgToDelete: any) => {
    if (!msgToDelete || !msgToDelete.id) return;
    const messageId = msgToDelete.id;

    setMessages((prev) => prev.filter((m) => m.id !== messageId));
    setSelectedMessageToDelete(null);

    try {
      await api.delete(`/api/messages/${messageId}`);
    } catch (err: any) {
      console.error("Gagal menghapus pesan:", err.response?.data || err.message);
      alert("Gagal menghapus pesan. Silakan coba lagi.");
      try {
        const resMessages = await api.get(`/api/chats/${chatId}/messages`);
        if (resMessages.data?.data) {
          setMessages(resMessages.data.data.map((msg: any) => normalizeMessage(msg)));
        }
      } catch (rollbackErr) {
        console.error("Gagal memuat ulang pesan:", rollbackErr);
      }
    }
  };

  const getInitials = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return "?";
    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 1).toUpperCase();
    return (parts[0].substring(0, 1) + parts[1].substring(0, 1)).toUpperCase();
  };

  const formatTime = (rawTime: any) => {
    if (!rawTime) return "";
    const date = new Date(rawTime);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  };

  const formatDateSeparator = (rawTime: any) => {
    if (!rawTime) return "";
    const date = new Date(rawTime);
    if (isNaN(date.getTime())) return "";
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();

    if (isToday) return "Hari ini";
    if (isYesterday) return "Kemarin";
    return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#2563EB] mb-4"></div>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Memuat sesi...</p>
      </div>
    );
  }

  if (!user) {
    window.location.href = "/login";
    return null;
  }

  if (chatId && !receiverIdParam) {
    return (
      <AppLayout user={user} logout={logout}>
        <div className="max-w-lg mx-auto mt-10 bg-white dark:bg-slate-900 p-8 rounded-3xl border border-red-200 dark:border-red-900/50 shadow-sm text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center">
            <FiAlertTriangle size={32} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Chat tidak bisa dibuka</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">Data penerima pesan tidak ditemukan.</p>
          <button
            onClick={() => navigate(-1)}
            className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold transition-colors"
          >
            Kembali
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout user={user} logout={logout}>
      {(toggleSidebar) => (
        <div className="flex flex-col h-full w-full bg-slate-50 dark:bg-slate-950">

          {/* ==================== NAVBAR KHUSUS CHAT ==================== */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">

              {/* Tombol Toggle Sidebar */}
              <button
                onClick={toggleSidebar}
                aria-label="Toggle Sidebar"
                className="p-2 -ml-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer shrink-0"
                title="Tutup/Buka Sidebar"
              >
                <FiMenu size={20} />
              </button>

              {/* Tombol Kembali */}
              <button
                onClick={() => navigate(-1)}
                aria-label="Kembali"
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer shrink-0"
              >
                <FiArrowLeft size={20} />
              </button>

              {/* Avatar */}
              <div className="relative shrink-0 ml-1">
                <button
                  type="button"
                  disabled={!avatarReady}
                  onClick={() => setAvatarViewerOpen(true)}
                  aria-label={avatarReady ? `Lihat foto ${receiverName}` : undefined}
                  title={avatarReady ? "Lihat foto" : undefined}
                  className={`relative w-10 h-10 rounded-full bg-[#2563EB]/10 text-[#2563EB] dark:text-blue-400 flex items-center justify-center overflow-hidden font-bold text-sm ${
                    avatarReady ? "cursor-zoom-in" : "cursor-default"
                  }`}
                >
                  {!avatarReady && getInitials(receiverName)}

                  {receiverAvatarUrl && !avatarFailed && (
                    <img
                      src={receiverAvatarUrl}
                      alt={receiverName}
                      onLoad={() => setLoadedAvatarUrl(receiverAvatarUrl)}
                      onError={() => setFailedAvatarUrl(receiverAvatarUrl)}
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
                        avatarReady ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  )}
                </button>
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 pointer-events-none" />
              </div>

              <div className="min-w-0 ml-1">
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight truncate">{receiverName}</h3>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 leading-tight font-medium">Aktif sekarang</p>
              </div>
            </div>

            {/* Tombol Toggle Tema & Notifikasi */}
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                onClick={() => setDark(!dark)}
                className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all cursor-pointer"
                title="Ganti Tema"
              >
                {dark ? <FiSun className="h-5 w-5" /> : <FiMoon className="h-5 w-5" />}
              </button>

              <Link
                to="/notifications"
                onClick={() => setHasNewNotifications(false)}
                className="relative p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all flex items-center justify-center cursor-pointer"
                title="Notifikasi"
              >
                <FiBell className="h-5 w-5" />
                {hasNewNotifications && (
                  <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 border-2 border-white dark:border-slate-900"></span>
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* ==================== AREA PESAN ==================== */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2">
            {isLoadingMessages ? (
              <div className="flex h-full items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2563EB]" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-4">
                <div className="w-20 h-20 bg-slate-100 dark:bg-slate-900 rounded-full flex items-center justify-center text-slate-300 dark:text-slate-600 mb-4">
                  <FiLock size={32} />
                </div>
                <h3 className="text-slate-800 dark:text-slate-200 font-bold mb-1">Pesan aman dan terenkripsi</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm max-w-sm">
                  Mulai percakapan terkait penyewaan kendaraan dengan {receiverName}.
                </p>
              </div>
            ) : (
              messages.map((msg, index) => {
                const isMe = String(msg.sender_id) === String(currentUserId);

                let showDateSeparator = false;
                if (msg.created_at) {
                  if (index === 0) {
                    showDateSeparator = true;
                  } else {
                    const prevMsg = messages[index - 1];
                    if (prevMsg.created_at && msg.created_at) {
                      const prevDate = new Date(prevMsg.created_at);
                      const currDate = new Date(msg.created_at);
                      showDateSeparator = prevDate.toDateString() !== currDate.toDateString();
                    }
                  }
                }

                return (
                  <React.Fragment key={msg.id || index}>
                    {showDateSeparator && msg.created_at && (
                      <div className="flex justify-center my-4">
                        <span className="px-3 py-1 bg-slate-200/50 dark:bg-slate-800/80 rounded-full text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {formatDateSeparator(msg.created_at)} {formatTime(msg.created_at)}
                        </span>
                      </div>
                    )}

                    <div className={`flex items-end gap-2 group ${isMe ? "justify-end" : "justify-start"}`}>

                      {isMe && (
                        <button
                          onClick={() => setSelectedMessageToDelete(msg)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-slate-400 hover:text-red-500 rounded-full mb-1"
                          title="Hapus pesan"
                        >
                          <FiTrash2 size={16} />
                        </button>
                      )}

                      <div
                        onClick={isMe ? () => setSelectedMessageToDelete(msg) : undefined}
                        className={`max-w-[85%] sm:max-w-[70%] rounded-3xl px-4 py-2.5 ${
                          isMe
                            ? "bg-[#2563EB] text-white rounded-br-sm cursor-pointer shadow-md shadow-blue-500/10"
                            : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-bl-sm shadow-sm"
                        }`}
                      >
                        <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">{msg.text}</p>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* ==================== INPUT AREA ==================== */}
          <div className="p-3 sm:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
            <form
              onSubmit={handleSendMessage}
              className="flex items-center gap-3 max-w-4xl mx-auto"
            >
              <div className="relative flex-1 flex items-center bg-slate-100 dark:bg-slate-800 border-none rounded-full px-5 py-3">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Ketik pesan..."
                  className="flex-1 bg-transparent border-none text-[15px] focus:outline-none text-slate-900 dark:text-white placeholder-slate-500"
                />
              </div>

              <button
                type="submit"
                disabled={!inputText.trim()}
                aria-label="Kirim pesan"
                className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 bg-[#2563EB] hover:bg-blue-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white rounded-full transition-all flex items-center justify-center shadow-md shadow-blue-500/20 disabled:shadow-none"
              >
                <FiSend size={20} className={inputText.trim() ? "translate-x-0.5 -translate-y-0.5" : ""} />
              </button>
            </form>
          </div>

          {/* 🟢 MODAL KONFIRMASI HAPUS (Dikembalikan) */}
          {selectedMessageToDelete && (
            <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm">
              <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 sm:p-8 shadow-2xl relative border border-slate-200 dark:border-slate-800 text-center">
                <div className="w-14 h-14 bg-red-50 dark:bg-red-900/30 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FiTrash2 size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Hapus Pesan</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                  Apakah Anda yakin ingin menghapus pesan ini?
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleDeleteMessage(selectedMessageToDelete)}
                    className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold shadow-md shadow-red-500/20 transition-colors"
                  >
                    Ya, Hapus Pesan
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMessageToDelete(null)}
                    className="w-full py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 🟢 BARU: viewer fullscreen avatar */}
          {avatarViewerOpen && avatarReady && (
            <AvatarViewer
              url={receiverAvatarUrl}
              title={receiverName}
              onClose={() => setAvatarViewerOpen(false)}
            />
          )}
        </div>
      )}
    </AppLayout>
  );
};

export default ChatPage;