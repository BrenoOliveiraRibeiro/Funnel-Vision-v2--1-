import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Msg = { role: "user" | "assistant"; content: string };

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export function useChatHistory() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);

  // Load conversation list
  const fetchConversations = useCallback(async () => {
    const { data } = await supabase
      .from("conversations")
      .select("*")
      .order("updated_at", { ascending: false });
    if (data) setConversations(data);
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Load messages for a conversation
  const loadConversation = useCallback(async (id: string) => {
    setActiveId(id);
    setLoading(true);
    const { data } = await supabase
      .from("chat_messages")
      .select("role, content")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });
    if (data) setMessages(data as Msg[]);
    setLoading(false);
  }, []);

  // Create new conversation
  const newConversation = useCallback(() => {
    setActiveId(null);
    setMessages([]);
  }, []);

  // Save a message (creates conversation if needed)
  const saveMessage = useCallback(
    async (msg: Msg): Promise<string> => {
      let convId = activeId;

      if (!convId) {
        // Create conversation with first user message as title
        const title =
          msg.role === "user"
            ? msg.content.slice(0, 80) + (msg.content.length > 80 ? "..." : "")
            : "Nova conversa";

        const { data } = await supabase
          .from("conversations")
          .insert({ title })
          .select("id")
          .single();

        if (data) {
          convId = data.id;
          setActiveId(convId);
        }
      } else {
        // Update the updated_at timestamp
        await supabase
          .from("conversations")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", convId);
      }

      if (convId) {
        await supabase.from("chat_messages").insert({
          conversation_id: convId,
          role: msg.role,
          content: msg.content,
        });
      }

      fetchConversations();
      return convId || "";
    },
    [activeId, fetchConversations]
  );

  // Delete a conversation
  const deleteConversation = useCallback(
    async (id: string) => {
      await supabase.from("conversations").delete().eq("id", id);
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
      fetchConversations();
    },
    [activeId, fetchConversations]
  );

  return {
    conversations,
    activeId,
    messages,
    setMessages,
    loading,
    loadConversation,
    newConversation,
    saveMessage,
    deleteConversation,
  };
}
