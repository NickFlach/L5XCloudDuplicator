import { useState, useRef, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bot, User, Send } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function AIChat() {
  const [sessionId] = useState(() => `session_${Date.now()}`);
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: messages = [] } = useQuery({
    queryKey: ['/api/chat', sessionId],
    queryFn: async () => {
      const response = await fetch(`/api/chat/${sessionId}`);
      if (!response.ok) throw new Error('Failed to fetch chat history');
      return response.json();
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await fetch(`/api/chat/${sessionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, role: 'user' }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/chat', sessionId] });
      setMessage("");
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (message.trim()) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Add welcome message if no messages exist
  const allMessages = messages.length === 0 ? [{
    id: 'welcome',
    role: 'assistant',
    content: `Hi! I'm here to help you with L5X file duplication. You can ask me about:

• L5X file structure and validation
• Tag naming conventions  
• I/O addressing patterns
• Troubleshooting export issues

What would you like to know?`,
    timestamp: new Date()
  }] : messages;

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-slate-200 sticky top-8">
      <div className="px-4 py-4 border-b border-slate-200">
        <h3 className="font-semibold text-slate-900 flex items-center">
          <Bot className="text-primary mr-2 w-5 h-5" />
          AI Assistant
        </h3>
        <p className="text-xs text-slate-500 mt-1">Powered by Anthropic</p>
      </div>
      
      {/* Chat Messages */}
      <div className="h-96 overflow-y-auto p-4 space-y-4">
        {allMessages.map((msg: any) => (
          <div key={msg.id} className={`flex space-x-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="text-primary w-4 h-4" />
              </div>
            )}
            <div className={`flex-1 ${msg.role === 'user' ? 'max-w-xs' : ''}`}>
              <div className={`rounded-lg p-3 ${
                msg.role === 'user' 
                  ? 'bg-primary text-primary-foreground ml-auto' 
                  : 'bg-slate-50'
              }`}>
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="text-slate-500 w-4 h-4" />
              </div>
            )}
          </div>
        ))}
        {sendMessageMutation.isPending && (
          <div className="flex space-x-3">
            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
              <Bot className="text-primary w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="bg-slate-50 rounded-lg p-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      {/* Chat Input */}
      <div className="p-4 border-t border-slate-200">
        <div className="flex space-x-2">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me anything about L5X files..."
            className="flex-1"
            disabled={sendMessageMutation.isPending}
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="bg-primary hover:bg-primary/90"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex items-center justify-between mt-2">
          <p className="text-xs text-slate-500">Press Enter to send</p>
          <div className="flex items-center space-x-1 text-xs text-slate-400">
            <div className="w-2 h-2 bg-green-400 rounded-full"></div>
            <span>AI Online</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
