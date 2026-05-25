import { useState, useEffect, useRef } from 'react';
import api from '../api/axiosClient';
import toast from 'react-hot-toast';
import { Send, FileText, CheckCircle, ExternalLink, MessageSquare, Plus, X } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const Chat = () => {
  const { user } = useAuthStore();
  const [targetUserPhone, setTargetUserPhone] = useState('');
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [myChats, setMyChats] = useState([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchMyChats();
  }, []);

  const fetchMyChats = async () => {
    try {
      const { data } = await api.get('/chat/conversations');
      setMyChats(data);
    } catch (e) { }
  };

  const startConversation = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/chat/conversation', { phone: targetUserPhone });
      setActiveConv(data);
      setShowNewChat(false);
      setTargetUserPhone('');
      fetchMessages(data.id);
      fetchMyChats(); // Refresh sidebar
      toast.success('Joined secure channel');
    } catch (error) {
      toast.error('Could not start conversation');
    }
  };

  const fetchMessages = async (convId) => {
    try {
      const { data } = await api.get(`/chat/messages/${convId}`);
      setMessages(data);
    } catch (error) {}
  };

  // Polling for demo purposes
  useEffect(() => {
    let interval;
    if (activeConv) {
      interval = setInterval(() => fetchMessages(activeConv.id), 3000);
    }
    return () => clearInterval(interval);
  }, [activeConv]);

  const previousMessagesLength = useRef(0);

  useEffect(() => {
    if (messages.length > previousMessagesLength.current && previousMessagesLength.current !== 0) {
      const newMsg = messages[messages.length - 1];
      if (newMsg.sender?.id !== user?.id) {
         if (newMsg.messageType === 'TEXT') toast.success(`New message from ${newMsg.sender?.name}`);
         if (newMsg.messageType === 'INVOICE') toast(`New Invoice Received!`, { icon: '🧾' });
         if (newMsg.messageType === 'PAYMENT_LINK') toast(`Payment Link Available!`, { icon: '💳' });
         if (newMsg.messageType === 'PAYMENT_CONFIRMATION') toast.success(`Payment verified and received!`);
      }
    }
    previousMessagesLength.current = messages.length;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await api.post('/chat/message', {
        conversationId: activeConv.id,
        messageType: 'TEXT',
        content: text,
        invoiceId: null
      });
      setText('');
      fetchMessages(activeConv.id);
    } catch (error) {
      toast.error('Message failed');
    }
  };

  const otherParticipantName = messages.find(m => m.sender?.id !== user?.id)?.sender?.name || activeConv?.targetUserName;

  return (
    <div className="h-[calc(100vh-8rem)] flex shadow-sm rounded-2xl overflow-hidden border border-slate-200">
      
      {/* Sidebar fake contact list */}
      <div className="w-80 bg-white border-r border-slate-200 flex flex-col relative">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">Messages</h3>
          <button onClick={() => setShowNewChat(!showNewChat)} className="bg-slate-200 hover:bg-slate-300 p-2 rounded-full transition-colors">
            {showNewChat ? <X size={16} className="text-slate-700" /> : <Plus size={16} className="text-slate-700" />}
          </button>
        </div>

        {showNewChat && (
          <div className="p-4 bg-white border-b border-slate-100 absolute w-full top-16 z-20 shadow-md">
            <h4 className="text-sm font-bold text-slate-700 mb-2">New Secure Chat</h4>
            <form onSubmit={startConversation} className="flex gap-2">
              <input 
                required
                value={targetUserPhone}
                onChange={e=>setTargetUserPhone(e.target.value)}
                placeholder="Target Phone No." 
                className="w-full text-xs font-mono px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-primary bg-slate-50"
              />
              <button type="submit" className="bg-primary text-white p-2 rounded-lg flex-shrink-0"><Send size={16}/></button>
            </form>
          </div>
        )}
        
        <div className="flex-1 overflow-y-auto">
          {myChats.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-sm mt-10">No recent chats. Click + to start!</div>
          ) : (
            myChats.map(chat => (
              <div 
                key={chat.id} 
                onClick={() => { setActiveConv(chat); fetchMessages(chat.id); }}
                className={`p-4 border-b border-slate-50 hover:bg-slate-50 cursor-pointer flex gap-3 transition-colors ${activeConv?.id === chat.id ? 'bg-indigo-50/50' : ''}`}
              >
                <div className="w-12 h-12 bg-gradient-to-tr from-indigo-100 to-indigo-50 text-indigo-600 rounded-full flex justify-center items-center font-bold text-lg flex-shrink-0">
                  {chat.targetUserName ? chat.targetUserName.charAt(0).toUpperCase() : '#'}
                </div>
                <div className="overflow-hidden">
                  <h4 className="font-bold text-slate-800 truncate">{chat.targetUserName || 'Unknown'}</h4>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{chat.targetUserPhone || 'No phone data'}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 bg-[#EEF2F5] flex flex-col relative">
        {activeConv ? (
          <>
            <div className="h-16 bg-white border-b border-slate-200 flex items-center px-6 shadow-sm z-10 transition-all">
              <div className="font-bold text-slate-800 flex items-center gap-2">
                <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-full flex justify-center items-center font-bold">
                  {otherParticipantName ? otherParticipantName.charAt(0).toUpperCase() : '#'}
                </div>
                {otherParticipantName ? otherParticipantName : 'Secure Channel'}
              </div>
              <div className="ml-auto text-xs font-mono text-slate-400">
                 {otherParticipantName ? '' : `ID: ${activeConv.id}`}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.map((msg, i) => {
                const isMe = msg.sender?.id === user?.id;

                if (msg.messageType === 'INVOICE') {
                  return (
                    <div key={i} className="flex justify-center my-6">
                      <div className="bg-white border-t-4 border-amber-400 shadow-md rounded-xl p-4 max-w-sm w-full">
                        <div className="flex items-center gap-2 text-amber-600 font-bold mb-2">
                          <FileText size={20} /> System Invoice
                        </div>
                        <p className="text-slate-800 font-medium">
                          {isMe ? `You generated an invoice.` : `${msg.sender?.name} sent you an invoice.`}
                        </p>
                        {msg.invoice && <p className="text-lg font-black mt-2">₹{msg.invoice.amount}</p>}
                      </div>
                    </div>
                  );
                }

                if (msg.messageType === 'PAYMENT_LINK') {
                   const url = msg.content.includes('https') ? 'https' + msg.content.split('https')[1] : null;
                   
                   return (
                    <div key={i} className={`flex ${isMe ? 'justify-end' : 'justify-start'} my-6`}>
                      {isMe ? (
                         <div className="bg-slate-100 text-slate-700 shadow-sm rounded-xl p-4 max-w-sm border border-slate-200">
                           <p className="font-semibold text-sm">Payment link sent to buyer:</p>
                           <a href={url} target="_blank" className="text-xs text-primary hover:underline break-all block mt-1">{url}</a>
                         </div>
                      ) : (
                         <div className="bg-gradient-to-r from-primary to-indigo-600 text-white shadow-lg shadow-indigo-200 rounded-xl p-4 max-w-sm w-full">
                           <p className="font-semibold mb-3">Pay your invoice securely via Razorpay</p>
                           <a href={url} target="_blank" className="bg-white text-primary px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition shadow-sm">
                             Pay Securely <ExternalLink size={16} />
                           </a>
                         </div>
                      )}
                    </div>
                   );
                }

                if (msg.messageType === 'PAYMENT_CONFIRMATION') {
                   return (
                    <div key={i} className="flex justify-center my-6 text-center">
                      <div className="bg-emerald-50 border-emerald-500 border shadow-sm rounded-xl px-6 py-4 flex flex-col items-center gap-2 w-full max-w-sm">
                        <CheckCircle className="text-emerald-500" size={36} />
                        <div>
                          <p className="text-emerald-700 font-bold text-lg">Payment Verified</p>
                          <p className="text-sm text-emerald-600">
                             {isMe ? "You successfully paid the invoice!" : `Payment successfully received!`}
                          </p>
                        </div>
                      </div>
                    </div>
                   );
                }

                // Normal Text Message
                return (
                  <div key={i} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-md rounded-2xl px-5 py-3 shadow-sm ${isMe ? 'bg-primary text-white rounded-br-none' : 'bg-white text-slate-800 rounded-bl-none border border-slate-100'}`}>
                      {!isMe && <p className="text-xs text-indigo-500 mb-1 tracking-wide font-bold">{msg.sender?.name}</p>}
                      <p className="leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="h-20 bg-white border-t border-slate-200 px-6 flex items-center">
              <form onSubmit={handleSend} className="w-full flex gap-3">
                <input
                  type="text"
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-full px-6 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
                <button type="submit" className="bg-primary hover:bg-primary-hover text-white h-12 w-12 rounded-full flex items-center justify-center shadow-md transition-transform active:scale-95">
                  <Send size={20} className="ml-1" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <MessageSquare size={64} className="mb-4 opacity-20" />
            <h2 className="text-xl font-bold text-slate-500">No Chat Selected</h2>
            <p>Paste a User UUID on the left to initialize a secure channel</p>
          </div>
        )}
      </div>
    </div>
  );
};
