import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Bot, User, Sparkles, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import Sidebar from "@/components/dashboard/Sidebar";
import ChatSidebar from "@/components/assistant/ChatSidebar";
import { Button } from "@/components/ui/button";
import { useChatHistory } from "@/hooks/useChatHistory";
import type { Msg } from "@/hooks/useChatHistory";

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/dashboard-chat`;

const SUGGESTIONS = [
  "Qual foi a performance do funil G4 Pelo Brasil Vitória ontem?",
  "Como está o ROAS das campanhas de vendas nos últimos 7 dias?",
  "Me dá um resumo do funil de Imersão em Leilão de Imóveis este mês",
  "Liste todas as campanhas ativas",
];

async function sendChat(messages: Msg[]): Promise<string> {
  const resp = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ messages }),
  });

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: "Erro de rede" }));
    throw new Error(err.error || `Erro ${resp.status}`);
  }

  const data = await resp.json();
  return data.response || "Sem resposta do assistente.";
}

const Assistant = () => {
  const {
    conversations,
    activeId,
    messages,
    setMessages,
    loading: historyLoading,
    loadConversation,
    newConversation,
    saveMessage,
    deleteConversation,
  } = useChatHistory();

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 160) + "px";
    }
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMsg: Msg = { role: "user", content: text.trim() };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setIsLoading(true);

    try {
      await saveMessage(userMsg);
      const response = await sendChat(updatedMessages);
      const assistantMsg: Msg = { role: "assistant", content: response };
      setMessages((prev) => [...prev, assistantMsg]);
      await saveMessage(assistantMsg);
    } catch (e: any) {
      const errorMsg: Msg = { role: "assistant", content: `⚠️ ${e.message}` };
      setMessages((prev) => [...prev, errorMsg]);
      await saveMessage(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 flex h-screen">
        {/* Chat History Sidebar */}
        <ChatSidebar
          conversations={conversations}
          activeId={activeId}
          onSelect={loadConversation}
          onNew={newConversation}
          onDelete={deleteConversation}
        />

        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="border-b border-border px-6 py-4 flex items-center gap-3 shrink-0">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-display text-foreground">Assistente GTM</h1>
              <p className="text-xs text-muted-foreground">IA com acesso em tempo real aos dados de Meta Ads + CRM (Funil Comercial & Marketing)</p>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
            {historyLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-6">
                <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Bot className="h-8 w-8 text-primary" />
                </div>
                <div className="text-center max-w-md">
                  <h2 className="text-lg font-semibold text-foreground mb-1">Olá! Sou o Assistente GTM</h2>
                  <p className="text-sm text-muted-foreground">
                    Pergunte sobre qualquer funil, campanha ou métrica. Eu consulto os dados reais do Meta Ads para responder.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="text-left text-sm rounded-xl border border-border bg-card px-4 py-3 text-foreground hover:border-primary/50 hover:bg-primary/5 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
                  {m.role === "assistant" && (
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-5 py-4 text-sm ${
                      m.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border text-card-foreground shadow-lg shadow-black/10"
                    }`}
                  >
                    {m.role === "assistant" ? (
                      <div className="assistant-markdown">
                        <ReactMarkdown>{m.content}</ReactMarkdown>
                      </div>
                    ) : (
                      m.content
                    )}
                  </div>
                  {m.role === "user" && (
                    <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center shrink-0 mt-0.5">
                      <User className="h-4 w-4 text-secondary-foreground" />
                    </div>
                  )}
                </div>
              ))
            )}
            {isLoading && (
              <div className="flex gap-3">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4 text-primary animate-pulse" />
                </div>
                <div className="bg-card border border-border rounded-2xl px-4 py-3 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">Consultando dados reais (Meta Ads + Funil Comercial + Funil Marketing)...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-border px-6 py-4 shrink-0">
            <div className="flex gap-3 max-w-3xl mx-auto items-end">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  autoResize();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                placeholder="Pergunte sobre seus funis e campanhas... (Enter envia, Shift+Enter nova linha)"
                disabled={isLoading}
                rows={1}
                className="flex-1 rounded-xl border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 resize-none min-h-[44px] max-h-[160px] overflow-y-auto"
              />
              <Button
                type="button"
                onClick={() => send(input)}
                disabled={isLoading || !input.trim()}
                size="icon"
                className="h-11 w-11 rounded-xl shrink-0"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Assistant;
